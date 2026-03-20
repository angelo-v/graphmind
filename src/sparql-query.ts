import { tool } from "@opencode-ai/plugin";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile, unlink, access } from "node:fs/promises";
import { dirname, join, resolve, relative } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";

function findBinaryPath(): string {
  // Use Node's module resolution to find the Comunica package,
  // which handles npm hoisting (binary may be in a parent node_modules).
  const require = createRequire(import.meta.url);
  const comunicaPkg = require.resolve("@comunica/query-sparql-file/package.json");
  // comunicaPkg is e.g. /path/to/node_modules/@comunica/query-sparql-file/package.json
  // The binary symlink lives in the node_modules/.bin/ directory that contains @comunica/
  const nodeModulesDir = join(dirname(comunicaPkg), "..", "..");
  return join(nodeModulesDir, ".bin", "comunica-sparql-file");
}

const BINARY_PATH = findBinaryPath();

// Effect boundary: IO dependencies exposed for test interception.
// Production code uses these; tests override them to inject mocks.
export const _io = {
  execFileAsync: promisify(execFile),
  writeFile,
  unlink,
  access,
  resolveBinaryPath: () => BINARY_PATH,
};

// --- Source classification types (discriminated union) ---

type UrlSource = { readonly kind: "url"; readonly value: string };
type FilePathSource = { readonly kind: "file"; readonly value: string };
type ClassifiedSource = UrlSource | FilePathSource;

export function classifySource(source: string): ClassifiedSource {
  return URL.canParse(source)
    ? { kind: "url", value: source }
    : { kind: "file", value: source };
}

export function resolvePath(source: FilePathSource, baseDir: string): FilePathSource {
  const resolved = resolve(baseDir, source.value);
  const rel = relative(baseDir, resolved);
  if (rel.startsWith("..")) {
    throw new Error(`Path escapes project directory: ${source.value}`);
  }
  return { kind: "file", value: resolved };
}

export function convertToFileUrl(source: FilePathSource): UrlSource {
  return { kind: "url", value: pathToFileURL(source.value).href };
}

async function validateFileExists(filePath: string): Promise<void> {
  try {
    await _io.access(filePath);
  } catch {
    throw new Error(`File not found: ${filePath}`);
  }
}

async function resolveAndValidateSource(
  source: ClassifiedSource, baseDir: string,
): Promise<string> {
  if (source.kind === "url") return source.value;
  const resolved = resolvePath(source, baseDir);
  await validateFileExists(resolved.value);
  return convertToFileUrl(resolved).value;
}

export async function processSources(sources: readonly string[], baseDir: string): Promise<string[]> {
  return Promise.all(
    sources.map(s => resolveAndValidateSource(classifySource(s), baseDir))
  );
}

interface ComunicaOptions {
  sources: string[];
  queryFile: string;
  outputFormat?: string;
  baseIRI?: string;
  lenient?: boolean;
  httpTimeout?: number;
  logLevel?: string;
}

export function buildComunicaArgs(options: ComunicaOptions): string[] {
  const { sources, queryFile, outputFormat, baseIRI, lenient, httpTimeout, logLevel } = options;

  return [
    ...sources,
    "-f", queryFile,
    ...(outputFormat ? ["-t", outputFormat] : []),
    ...(baseIRI ? ["-b", baseIRI] : []),
    ...(lenient ? ["--lenient"] : []),
    ...(httpTimeout ? ["--httpTimeout", httpTimeout.toString()] : []),
    ...(logLevel ? ["-l", logLevel] : []),
  ];
}

export function stderrContainsError(stderr: string): boolean {
  return stderr.toLowerCase().includes("error");
}

export const sparqlQuery = tool({
  // Stryker disable all: tool schema descriptions and enum values are documentation, not logic
  description:
    "Execute SPARQL queries over RDF data sources using Comunica CLI. " +
    "Supports SELECT, CONSTRUCT, DESCRIBE, and ASK queries. " +
    "Can query multiple sources simultaneously including SPARQL endpoints, " +
    "Triple Pattern Fragments servers, local RDF files (Turtle, N-Triples, JSON-LD, etc.), and more. " +
    "Useful for querying knowledge graphs, Solid pods, and linked data on the web.",
  args: {
    query: tool.schema
      .string()
      .describe(
        "The SPARQL query string to execute (SELECT, CONSTRUCT, ASK, or DESCRIBE)"
      ),
    sources: tool.schema
      .array(tool.schema.string())
      .min(1)
      .describe(
        "One or more sources to query over -- URLs (e.g., SPARQL endpoints, TPF servers) or local file paths (e.g., knowledge/project.ttl)"
      ),
    outputFormat: tool.schema
      .enum([
        "application/json",
        "application/sparql-results+json",
        "application/sparql-results+xml",
        "text/csv",
        "text/tab-separated-values",
        "application/trig",
        "application/n-triples",
        "text/turtle",
        "application/n-quads",
        "application/ld+json",
      ])
      .optional()
      .describe(
        "Output format for the results (default: application/json for SELECT, text/turtle for CONSTRUCT)"
      ),
    baseIRI: tool.schema
      .string()
      .url()
      .optional()
      .describe("Base IRI for the query"),
    lenient: tool.schema
      .boolean()
      .optional()
      .describe("If true, log errors instead of throwing (default: false)"),
    httpTimeout: tool.schema
      .number()
      .optional()
      .describe("HTTP request timeout in milliseconds"),
    logLevel: tool.schema
      .enum(["error", "warn", "info", "debug"])
      .optional()
      .describe("Log level for Comunica (default: warn)"),
  },
  // Stryker restore all
  async execute(args, context) {
    const {
      query,
      sources,
      outputFormat,
      baseIRI,
      lenient,
      httpTimeout,
      logLevel,
    } = args;

    try {
      // Verify binary exists before doing any work
      const comunicaPath = _io.resolveBinaryPath();
      try {
        await _io.access(comunicaPath);
      } catch {
        throw new Error(
          `comunica-sparql-file binary not found at ${comunicaPath}. Please reinstall the Graphmind plugin.`
        );
      }

      // Process sources: classify, resolve, validate, convert
      const processedSources = await processSources(sources, context.directory);

      // Write query to a temporary file
      const queryFile = join(tmpdir(), `comunica-query-${Date.now()}.sparql`);
      await _io.writeFile(queryFile, query, "utf-8");

      try {
        const execArgs = buildComunicaArgs({
          sources: processedSources, queryFile, outputFormat, baseIRI, lenient, httpTimeout, logLevel,
        });

        const { stdout, stderr } = await _io.execFileAsync(comunicaPath, execArgs, {
          maxBuffer: 10 * 1024 * 1024,
          cwd: context.directory,
        });

        if (stderr && !lenient && stderrContainsError(stderr)) {
          throw new Error(`Comunica error: ${stderr}`);
        }

        return (
          stdout ||
          JSON.stringify({ message: "Query executed successfully, no output" })
        );
      } finally {
        // Clean up temporary query file
        await _io.unlink(queryFile).catch(() => {
          // Ignore cleanup errors
        });
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`SPARQL query failed: ${errorMessage}`, {cause: error});
    }
  },
});

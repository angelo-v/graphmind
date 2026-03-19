import { Before, After } from "@cucumber/cucumber";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { join, resolve } from "node:path";
import type { QueryLocalRdfWorld } from "./world.js";

const SPARQL_QUERY_MODULE_PATH = "../../../../../src/sparql-query.js";

const DEFAULT_MOCK_RESULT = JSON.stringify([
  {
    "?s": "http://example.org/thing",
    "?p": "http://example.org/prop",
    "?o": "http://example.org/value",
  },
]);

const realExecFileAsync = promisify(execFile);
const PROJECT_ROOT = resolve(import.meta.dirname, "../../../../..");

let originalIo: Record<string, unknown> | null = null;

async function loadIo() {
  const sparqlQueryModule = await import(SPARQL_QUERY_MODULE_PATH);
  return sparqlQueryModule._io;
}

// Enable mock mode for scenarios tagged @mock-remote.
// Must run before the general Before hook wires _io.
Before("@mock-remote", function (this: QueryLocalRdfWorld) {
  this.enableMockExecFile();
  if (!this.mockExecFile.getMockImplementation()) {
    this.configureSuccessfulExecution(DEFAULT_MOCK_RESULT);
  }
});

Before(async function (this: QueryLocalRdfWorld) {
  const io = await loadIo();

  if (!originalIo) {
    originalIo = { ...io };
  }

  // Wire _io.execFileAsync based on scenario category:
  // - @mock-remote scenarios: fully mock execFileAsync, capture calls
  // - All other scenarios: real execution with comunica-sparql-file binary swap
  io.execFileAsync = async (
    binary: string,
    args: string[],
    options: Record<string, unknown>
  ): Promise<{ stdout: string; stderr: string }> => {
    if (this.useMockExecFile) {
      // URL/remote scenario: mock to avoid network calls
      this.capturedExecFileCalls.push({ binary, args, options });
      return this.mockExecFile(binary, args, options);
    }

    // Local-file scenario: real execution with two adjustments:
    // 1. Binary swap: comunica-sparql -> comunica-sparql-file
    //    (comunica-sparql cannot dereference file:// URLs)
    // 2. Binary path: resolve against project root where node_modules lives
    //    (context.directory points to fixture dir for path resolution)
    const fileBinary = join(
      PROJECT_ROOT,
      "node_modules",
      ".bin",
      "comunica-sparql-file"
    );
    return realExecFileAsync(fileBinary, args, options) as Promise<{
      stdout: string;
      stderr: string;
    }>;
  };

  // writeFile and unlink run for real -- OS temp dir handles the .sparql files.
  // access runs for real -- actual file existence checks.
  // No mocking needed for these.
});

After(async function () {
  if (originalIo) {
    const io = await loadIo();
    Object.assign(io, originalIo);
  }
});

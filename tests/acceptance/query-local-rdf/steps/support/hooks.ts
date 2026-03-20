import { Before, After } from "@cucumber/cucumber";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { join, basename, resolve } from "node:path";
import type { QueryLocalRdfWorld } from "./world.js";

const SPARQL_QUERY_MODULE_PATH = "../../../../../src/sparql-query.js";
const PROJECT_ROOT = resolve(import.meta.dirname, "../../../../..");

type ExecFileResult = Promise<{ stdout: string; stderr: string }>;

const DEFAULT_MOCK_RESULT = JSON.stringify([
  {
    "?s": "http://example.org/thing",
    "?p": "http://example.org/prop",
    "?o": "http://example.org/value",
  },
]);

const realExecFileAsync = promisify(execFile);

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
  // - All other scenarios: real execution with the production binary
  io.execFileAsync = async (
    binary: string,
    args: string[],
    options: Record<string, unknown>
  ): ExecFileResult => {
    if (this.useMockExecFile) {
      // URL/remote scenario: mock to avoid network calls
      this.capturedExecFileCalls.push({ binary, args, options });
      return this.mockExecFile(binary, args, options);
    }

    // Local-file scenarios: resolve binary from project root.
    // The production code builds the path from context.directory, but in tests
    // context.directory points to the fixture dir. We resolve from PROJECT_ROOT
    // so the binary is found in the real node_modules/.bin/.
    const resolvedBinary = join(PROJECT_ROOT, "node_modules", ".bin", basename(binary));
    return realExecFileAsync(resolvedBinary, args, options) as ExecFileResult;
  };

  // Wire _io.resolveBinaryPath for missing-binary scenarios.
  // Uses a lazy check because configureMissingBinary() is called in Given steps,
  // which run after Before hooks. The wrapper evaluates useMissingBinary at call time.
  const originalResolveBinaryPath = originalIo!.resolveBinaryPath as () => string;
  io.resolveBinaryPath = () =>
    this.useMissingBinary ? this.missingBinaryPath : originalResolveBinaryPath();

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

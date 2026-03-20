import { Before, After } from "@cucumber/cucumber";
import type { QueryLocalRdfWorld } from "./world.js";

const SPARQL_QUERY_MODULE_PATH = "../../../../../src/sparql-query.js";

type ExecFileResult = Promise<{ stdout: string; stderr: string }>;

const DEFAULT_MOCK_RESULT = JSON.stringify([
  {
    "?s": "http://example.org/thing",
    "?p": "http://example.org/prop",
    "?o": "http://example.org/value",
  },
]);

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

  // Wire _io.execFileAsync only for @mock-remote scenarios.
  // Non-mock scenarios use the real execFileAsync unchanged -- production code
  // resolves the binary path correctly via import.meta.url in resolveBinaryPath().
  if (this.useMockExecFile) {
    io.execFileAsync = async (
      binary: string,
      args: string[],
      options: Record<string, unknown>
    ): ExecFileResult => {
      this.capturedExecFileCalls.push({ binary, args, options });
      return this.mockExecFile(binary, args, options);
    };
  }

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

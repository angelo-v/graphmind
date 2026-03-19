import { Before, After } from "@cucumber/cucumber";
import type { QueryLocalRdfWorld } from "./world.js";

const SPARQL_QUERY_MODULE_PATH = "../../../../../src/sparql-query.js";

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

Before(async function (this: QueryLocalRdfWorld) {
  const io = await loadIo();

  if (!originalIo) {
    originalIo = { ...io };
  }

  // Default mock: successful execution returning generic results.
  if (!this.mockExecFile.getMockImplementation()) {
    this.configureSuccessfulExecution(DEFAULT_MOCK_RESULT);
  }

  // Wire _io.access to simulate file existence based on registered files.
  io.access = async (filePath: string): Promise<void> => {
    this.capturedAccessCalls.push(filePath);
    if (this.existingFiles.has(filePath)) {
      return;
    }
    const error = new Error(
      `ENOENT: no such file or directory, access '${filePath}'`
    );
    (error as NodeJS.ErrnoException).code = "ENOENT";
    throw error;
  };

  // Wire _io.execFileAsync to capture calls and delegate to mock.
  io.execFileAsync = async (
    binary: string,
    args: string[],
    options: Record<string, unknown>
  ): Promise<{ stdout: string; stderr: string }> => {
    this.capturedExecFileCalls.push({ binary, args, options });
    return this.mockExecFile(binary, args, options);
  };

  // Wire _io.writeFile to capture calls and delegate to mock.
  io.writeFile = async (
    path: string,
    content: string,
    encoding?: string
  ): Promise<void> => {
    this.capturedWriteFileCalls.push({ path, content });
    return this.mockWriteFile(path, content, encoding);
  };

  // Wire _io.unlink to capture calls and delegate to mock.
  io.unlink = async (path: string): Promise<void> => {
    this.capturedUnlinkCalls.push(path);
    return this.mockUnlink(path);
  };
});

After(async function () {
  if (originalIo) {
    const io = await loadIo();
    Object.assign(io, originalIo);
  }
});

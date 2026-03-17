import { Before, After } from "@cucumber/cucumber";
import type { QueryWikidataWorld } from "./world.js";

const SPARQL_QUERY_MODULE_PATH = "../../../../../src/sparql-query.js";

const DEFAULT_MOCK_RESULT = JSON.stringify([
  {
    "?lang": "http://dbpedia.org/resource/Haskell_(programming_language)",
    "?paradigm": "http://dbpedia.org/resource/Functional_programming",
  },
]);

let originalIo: Record<string, unknown> | null = null;
let originalExecute: ((...args: unknown[]) => unknown) | null = null;

async function loadIo() {
  const sparqlQueryModule = await import(SPARQL_QUERY_MODULE_PATH);
  return sparqlQueryModule._io;
}

async function loadSparqlQuery() {
  const sparqlQueryModule = await import(SPARQL_QUERY_MODULE_PATH);
  return sparqlQueryModule.sparqlQuery;
}

Before(async function (this: QueryWikidataWorld) {
  const io = await loadIo();
  const sparqlQuery = await loadSparqlQuery();

  if (!originalIo) {
    originalIo = { ...io };
  }

  if (!originalExecute) {
    originalExecute = sparqlQuery.execute;
  }

  // Intercept sparqlQuery.execute to capture delegated args from wikidataQuery
  const world = this;
  sparqlQuery.execute = async function (
    args: Record<string, unknown>,
    context: unknown,
  ) {
    world.delegatedArgs = args;
    return originalExecute!.call(this, args, context);
  };

  if (!this.mockExecFile.getMockImplementation()) {
    this.configureSuccessfulExecution(DEFAULT_MOCK_RESULT);
  }

  io.execFileAsync = async (
    binary: string,
    args: string[],
    options: Record<string, unknown>,
  ): Promise<{ stdout: string; stderr: string }> => {
    this.capturedExecFileCalls.push({ binary, args, options });
    return this.mockExecFile(binary, args, options);
  };

  io.writeFile = async (
    path: string,
    content: string,
    encoding?: string,
  ): Promise<void> => {
    this.capturedWriteFileCalls.push({ path, content });
    return this.mockWriteFile(path, content, encoding);
  };

  io.unlink = async (path: string): Promise<void> => {
    this.capturedUnlinkCalls.push(path);
    return this.mockUnlink(path);
  };
});

After(async function () {
  if (originalExecute) {
    const sparqlQuery = await loadSparqlQuery();
    sparqlQuery.execute = originalExecute;
  }

  if (originalIo) {
    const io = await loadIo();
    Object.assign(io, originalIo);
  }
});

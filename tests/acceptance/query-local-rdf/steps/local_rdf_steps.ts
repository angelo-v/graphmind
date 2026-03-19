import { Given, When, Then, DataTable } from "@cucumber/cucumber";
import { expect } from "vitest";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { QueryLocalRdfWorld } from "./support/world.js";

// =============================================================================
// GIVEN steps -- set up query inputs, file existence, and project context
// =============================================================================

Given(
  "the Hippocampus plugin is configured in a project directory",
  function (this: QueryLocalRdfWorld) {
    expect(this.toolContext.directory).toBe(this.projectDirectory);
  }
);

Given(
  "the project directory is {string}",
  function (this: QueryLocalRdfWorld, directory: string) {
    this.setProjectDirectory(directory);
  }
);

Given(
  "a SPARQL query {string}",
  function (this: QueryLocalRdfWorld, query: string) {
    this.query = query;
  }
);

Given(
  "the source is {string}",
  function (this: QueryLocalRdfWorld, source: string) {
    this.sources = [source];
  }
);

Given(
  "the target source is {string}",
  function (this: QueryLocalRdfWorld, source: string) {
    this.sources = [source];
  }
);

Given(
  "the target sources are:",
  function (this: QueryLocalRdfWorld, dataTable: DataTable) {
    this.sources = dataTable.hashes().map((row) => row.source);
  }
);

Given(
  "no sources are provided",
  function (this: QueryLocalRdfWorld) {
    this.sources = [];
  }
);

// --- File existence simulation ---

Given(
  "a local Turtle file {string} exists in the project with content:",
  function (this: QueryLocalRdfWorld, relativePath: string, content: string) {
    const absolutePath = resolve(this.projectDirectory, relativePath);
    this.registerExistingFile(absolutePath);
    // Configure mock to return results that reflect the file content.
    // The mock simulates Comunica having read and queried the file.
    this.configureSuccessfulExecution(
      JSON.stringify([extractResultFromTurtle(content)])
    );
  }
);

Given(
  "a local file {string} exists in the project",
  function (this: QueryLocalRdfWorld, relativePath: string) {
    const absolutePath = resolve(this.projectDirectory, relativePath);
    this.registerExistingFile(absolutePath);
  }
);

Given(
  "a local Turtle file exists at {string}",
  function (this: QueryLocalRdfWorld, absolutePath: string) {
    this.registerExistingFile(absolutePath);
  }
);

Given(
  "a local file exists at {string}",
  function (this: QueryLocalRdfWorld, absolutePath: string) {
    this.registerExistingFile(absolutePath);
  }
);

Given(
  "no file exists at {string} in the project",
  function (this: QueryLocalRdfWorld, relativePath: string) {
    // Do not register -- the mock access will reject by default.
    // This step is purely documentary for scenario readability.
    const absolutePath = resolve(this.projectDirectory, relativePath);
    this.existingFiles.delete(absolutePath);
  }
);

// =============================================================================
// WHEN steps -- exercise the sparql_query driving port
// =============================================================================

When(
  "the AI executes the SPARQL query",
  async function (this: QueryLocalRdfWorld) {
    try {
      const { sparqlQuery } = await import("../../../../src/sparql-query.js");
      this.result = await sparqlQuery.execute(
        {
          query: this.query,
          sources: this.sources,
          outputFormat: this.outputFormat as Parameters<
            typeof sparqlQuery.execute
          >[0]["outputFormat"],
          baseIRI: this.baseIRI,
          lenient: this.lenient,
          httpTimeout: this.httpTimeout,
          logLevel: this.logLevel as Parameters<
            typeof sparqlQuery.execute
          >[0]["logLevel"],
        },
        this.toolContext
      );
    } catch (e) {
      this.error = e instanceof Error ? e : new Error(String(e));
    }
  }
);

// =============================================================================
// THEN steps -- verify observable outcomes
// =============================================================================

// --- Success assertions ---

Then(
  "the query results are returned containing {string}",
  function (this: QueryLocalRdfWorld, expectedContent: string) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
    expect(this.result).toContain(expectedContent);
  }
);

Then(
  "the query results are returned containing the matched data",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
    expect(this.result!.length).toBeGreaterThan(0);
  }
);

Then(
  "the tool does not reject the source",
  function (this: QueryLocalRdfWorld) {
    // The tool may produce a file-not-found error (which is a pipeline error,
    // not a schema rejection). But if it ran without error, that's also fine.
    // The key assertion: no Zod/schema validation error occurred.
    if (this.error) {
      expect(this.error.message).not.toContain("Invalid");
      expect(this.error.message).not.toContain("Expected string");
    }
  }
);

Then(
  "no file validation error occurs",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
  }
);

// --- Error assertions ---

Then(
  "the tool rejects the request because at least one source is required",
  async function (this: QueryLocalRdfWorld) {
    // The min(1) constraint is enforced by the tool schema.
    // Verify the schema rejects empty sources directly.
    const { sparqlQuery } = await import("../../../../src/sparql-query.js");
    const schema = sparqlQuery.args;
    const sourcesSchema = schema.sources;
    const result = sourcesSchema.safeParse([]);
    expect(result.success).toBe(false);
  }
);

Then(
  "the error message contains {string}",
  function (this: QueryLocalRdfWorld, expectedFragment: string) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain(expectedFragment);
  }
);

// --- Path resolution assertions ---

Then(
  "the resolved file path is {string}",
  function (this: QueryLocalRdfWorld, expectedPath: string) {
    expect(this.error).toBeUndefined();
    // The resolved path is verified by checking what was passed to the
    // file existence check (access mock) or the CLI arguments.
    // Access calls contain the resolved absolute path.
    expect(this.capturedAccessCalls).toContain(expectedPath);
  }
);

// --- File validation assertions ---

Then(
  "no file existence check is performed",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
    expect(this.capturedAccessCalls.length).toBe(0);
  }
);

Then(
  "the query engine was not invoked",
  function (this: QueryLocalRdfWorld) {
    expect(this.capturedExecFileCalls.length).toBe(0);
  }
);

// --- URL conversion assertions ---

Then(
  "the query engine receives the source as {string}",
  function (this: QueryLocalRdfWorld, expectedSource: string) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const call = this.capturedExecFileCalls[0];
    expect(call.args).toContain(expectedSource);
  }
);

Then(
  "the query engine receives a file URL for {string}",
  function (this: QueryLocalRdfWorld, relativePath: string) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const call = this.capturedExecFileCalls[0];
    const absolutePath = resolve(this.projectDirectory, relativePath);
    const expectedFileUrl = pathToFileURL(absolutePath).href;
    expect(call.args).toContain(expectedFileUrl);
  }
);

Then(
  "the query engine receives the source {string} unchanged",
  function (this: QueryLocalRdfWorld, expectedSource: string) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const call = this.capturedExecFileCalls[0];
    expect(call.args).toContain(expectedSource);
  }
);

Then(
  "the query engine receives two file URLs",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const call = this.capturedExecFileCalls[0];
    const fileUrlArgs = call.args.filter((arg: string) =>
      arg.startsWith("file://")
    );
    expect(fileUrlArgs.length).toBe(2);
  }
);

Then(
  "the query engine receives sources in the same order as provided",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const call = this.capturedExecFileCalls[0];
    // The source arguments come before the -f flag in the CLI args.
    const flagIndex = call.args.indexOf("-f");
    const sourceArgs = call.args.slice(0, flagIndex);

    // Verify order matches: file URL, original URL, file URL
    expect(sourceArgs.length).toBe(3);
    expect(sourceArgs[0]).toMatch(/^file:\/\//);
    expect(sourceArgs[1]).toBe("https://query.wikidata.org/sparql");
    expect(sourceArgs[2]).toMatch(/^file:\/\//);
  }
);

// =============================================================================
// Helper functions
// =============================================================================

/**
 * Extract a simple result object from Turtle content for mock responses.
 * This is a simplified parser for test data only.
 */
function extractResultFromTurtle(
  content: string
): Record<string, string> {
  const nameMatch = content.match(/"([^"]+)"/);
  if (nameMatch) {
    return { "?name": nameMatch[1] };
  }
  return { "?s": "http://example.org/thing" };
}

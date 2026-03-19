import { Given, When, Then, DataTable } from "@cucumber/cucumber";
import { expect } from "vitest";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { access } from "node:fs/promises";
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

// --- Real file existence verification ---

Given(
  "a local Turtle file {string} exists in the project with content:",
  async function (this: QueryLocalRdfWorld, relativePath: string, _content: string) {
    // The fixture file exists on disk -- verify it is really there.
    const absolutePath = resolve(this.projectDirectory, relativePath);
    await access(absolutePath);
  }
);

Given(
  "a local file {string} exists in the project",
  async function (this: QueryLocalRdfWorld, relativePath: string) {
    const absolutePath = resolve(this.projectDirectory, relativePath);
    await access(absolutePath);
  }
);

Given(
  "a local Turtle file exists at an absolute path {string}",
  async function (this: QueryLocalRdfWorld, fixtureRelativePath: string) {
    // "absolute path" in the scenario means the test uses the real absolute
    // path to the fixture file (not a fictional /home/maya/... path).
    const absolutePath = this.fixtureAbsolutePath(fixtureRelativePath);
    await access(absolutePath);
  }
);

Given(
  "a local file exists at an absolute path {string}",
  async function (this: QueryLocalRdfWorld, fixtureRelativePath: string) {
    const absolutePath = this.fixtureAbsolutePath(fixtureRelativePath);
    await access(absolutePath);
  }
);

Given(
  "the source is the absolute path to {string}",
  function (this: QueryLocalRdfWorld, fixtureRelativePath: string) {
    this.sources = [this.fixtureAbsolutePath(fixtureRelativePath)];
  }
);

Given(
  "no file exists at {string} in the project",
  async function (this: QueryLocalRdfWorld, relativePath: string) {
    // Verify the file genuinely does not exist on disk.
    const absolutePath = resolve(this.projectDirectory, relativePath);
    try {
      await access(absolutePath);
      throw new Error(
        `Expected file to not exist but it does: ${absolutePath}`
      );
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") {
        throw e;
      }
    }
  }
);

// =============================================================================
// WHEN steps -- exercise the sparql_query driving port
// =============================================================================

When(
  "the AI executes the SPARQL query",
  { timeout: 60_000 },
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

Then(
  "the query succeeds without file validation errors",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
  }
);

// --- Error assertions ---

Then(
  "the tool rejects the request because at least one source is required",
  async function (this: QueryLocalRdfWorld) {
    // The min(1) constraint is enforced by the tool schema.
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

// --- Query engine assertions (mock-remote scenarios only) ---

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

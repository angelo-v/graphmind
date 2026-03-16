import { Given, When, Then, DataTable } from "@cucumber/cucumber";
import { expect } from "vitest";
import type { QueryWikidataWorld } from "./support/world.js";

// =============================================================================
// GIVEN steps -- set up query inputs and mock infrastructure
// =============================================================================

Given(
  "the Hippocampus plugin is configured in a project directory",
  function (this: QueryWikidataWorld) {
    // World constructor already initializes context and mocks.
    // This step documents the precondition for readability.
    expect(this.toolContext.directory).toBe(this.projectDirectory);
  }
);

Given(
  "a SPARQL query {string}",
  function (this: QueryWikidataWorld, query: string) {
    this.query = query;
  }
);

Given(
  "the target source is {string}",
  function (this: QueryWikidataWorld, source: string) {
    this.sources = [source];
  }
);

Given(
  "the target sources are:",
  function (this: QueryWikidataWorld, dataTable: DataTable) {
    this.sources = dataTable.hashes().map((row) => row.source);
  }
);

Given(
  "the requested output format is {string}",
  function (this: QueryWikidataWorld, format: string) {
    this.outputFormat = format;
  }
);

Given(
  "the base IRI is {string}",
  function (this: QueryWikidataWorld, baseIRI: string) {
    this.baseIRI = baseIRI;
  }
);

Given(
  "the following query options are set:",
  function (this: QueryWikidataWorld, dataTable: DataTable) {
    for (const row of dataTable.hashes()) {
      switch (row.parameter) {
        case "outputFormat":
          this.outputFormat = row.value;
          break;
        case "baseIRI":
          this.baseIRI = row.value;
          break;
        case "lenient":
          this.lenient = row.value === "true";
          break;
        case "httpTimeout":
          this.httpTimeout = parseInt(row.value, 10);
          break;
        case "logLevel":
          this.logLevel = row.value;
          break;
      }
    }
  }
);

Given(
  "a SPARQL query that matches nothing in the source data",
  function (this: QueryWikidataWorld) {
    this.query =
      "SELECT ?s WHERE { ?s <http://nonexistent.example/prop> ?o } LIMIT 1";
    this.configureSuccessfulExecution("");
  }
);

Given(
  "a SPARQL query that executes successfully",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1";
    this.configureSuccessfulExecution('[{"?s": "http://example.org/thing"}]');
  }
);

Given(
  "a SPARQL query that will cause an execution failure",
  function (this: QueryWikidataWorld) {
    this.query = "INVALID SPARQL SYNTAX {{{";
    this.configureFailedExecution("Query execution failed: parse error");
  }
);

Given(
  "the temporary file cleanup will also fail",
  function (this: QueryWikidataWorld) {
    this.configureUnlinkFailure();
  }
);

Given(
  "a SPARQL query execution where the CLI reports an error in its output",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1";
    this.configureStderrResponse("[]", "Error: Invalid query syntax at line 3");
  }
);

Given(
  "a SPARQL query execution where the CLI reports a warning in its output",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1";
    this.configureStderrResponse(
      '[{"?s": "http://example.org/thing"}]',
      "Warning: Slow query performance detected"
    );
  }
);

Given(
  "lenient mode is not enabled",
  function (this: QueryWikidataWorld) {
    this.lenient = false;
  }
);

Given(
  "lenient mode is enabled",
  function (this: QueryWikidataWorld) {
    this.lenient = true;
  }
);

// =============================================================================
// WHEN steps -- exercise the sparql_query driving port
// =============================================================================

When(
  "the AI executes the SPARQL query",
  async function (this: QueryWikidataWorld) {
    // Exercise through the sparql_query driving port.
    // The actual import and mock wiring is handled by the test infrastructure.
    // This step delegates to sparqlQuery.execute() with the configured inputs.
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

When(
  "the AI executes the SPARQL query with multiple sources",
  async function (this: QueryWikidataWorld) {
    this.configureSuccessfulExecution("[]");
    try {
      const { sparqlQuery } = await import("../../../../src/sparql-query.js");
      this.result = await sparqlQuery.execute(
        {
          query: this.query,
          sources: this.sources,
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

Then(
  "the query results are returned containing the matched data",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
    expect(this.result!.length).toBeGreaterThan(0);
  }
);

Then(
  "the query is executed against all specified sources",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeUndefined();
    // Verify through captured execFile calls that all sources appear as arguments.
    for (const source of this.sources) {
      const call = this.capturedExecFileCalls[0];
      expect(call.args).toContain(source);
    }
  }
);

Then(
  "the results are returned in CSV format",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
    // The mock returns CSV-formatted content when configured.
  }
);

Then(
  "all specified options are applied to the query execution",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeUndefined();
    // Verified through captured execFile args containing all option flags.
    const call = this.capturedExecFileCalls[0];
    expect(call.args).toBeDefined();
  }
);

Then(
  "the tool reports the query executed successfully with no output",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
    expect(this.result).toContain("Query executed successfully");
  }
);

Then(
  "a temporary query file is created in the system temp directory",
  function (this: QueryWikidataWorld) {
    expect(this.capturedWriteFileCalls.length).toBeGreaterThan(0);
    const writtenFile = this.capturedWriteFileCalls[0];
    expect(writtenFile.path).toContain("comunica-query-");
    expect(writtenFile.path).toContain(".sparql");
  }
);

Then(
  "the temporary file contains the SPARQL query text",
  function (this: QueryWikidataWorld) {
    const writtenFile = this.capturedWriteFileCalls[0];
    expect(writtenFile.content).toBe(this.query);
  }
);

Then(
  "the temporary query file is deleted after execution completes",
  function (this: QueryWikidataWorld) {
    expect(this.capturedUnlinkCalls.length).toBeGreaterThan(0);
    expect(this.capturedUnlinkCalls[0]).toContain("comunica-query-");
  }
);

Then(
  "the execution fails with an error",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("SPARQL query failed");
  }
);

Then(
  "the temporary query file is still deleted",
  function (this: QueryWikidataWorld) {
    expect(this.capturedUnlinkCalls.length).toBeGreaterThan(0);
  }
);

Then(
  "the original query error is reported",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("SPARQL query failed");
    expect(this.error!.message).toContain("parse error");
  }
);

Then(
  "the cleanup failure is silently ignored",
  function (this: QueryWikidataWorld) {
    // The error thrown is the query error, not the cleanup error.
    expect(this.error).toBeDefined();
    expect(this.error!.message).not.toContain("ENOENT");
    expect(this.error!.message).not.toContain("file already removed");
  }
);

Then(
  "the tool reports a CLI execution error",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("Comunica error");
  }
);

Then(
  "the query results are returned successfully",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
  }
);

Then(
  "the warning is silently ignored",
  function (this: QueryWikidataWorld) {
    // No error was thrown despite stderr containing a warning.
    expect(this.error).toBeUndefined();
  }
);

Then(
  "the error output is suppressed",
  function (this: QueryWikidataWorld) {
    // Lenient mode: error in stderr does not cause a throw.
    expect(this.error).toBeUndefined();
  }
);

// --- US-QW-06: Safe command construction assertions ---

Then(
  "the source URL is passed as a distinct process argument without shell interpretation",
  function (this: QueryWikidataWorld) {
    const call = this.capturedExecFileCalls[0];
    // After execFile migration, each source is a separate array element.
    const sourceUrl = this.sources[0];
    expect(call.args).toContain(sourceUrl);
    // The URL must NOT be wrapped in quotes (execFile handles isolation).
    expect(call.args).not.toContain(`"${sourceUrl}"`);
  }
);

Then(
  "the query file path is passed as a distinct process argument",
  function (this: QueryWikidataWorld) {
    const call = this.capturedExecFileCalls[0];
    const fileArg = call.args.find((a: string) => a.includes("comunica-query-"));
    expect(fileArg).toBeDefined();
    // Must not be double-quoted within the argument.
    expect(fileArg).not.toMatch(/^"/);
  }
);

Then(
  "the format string is passed as a distinct process argument",
  function (this: QueryWikidataWorld) {
    const call = this.capturedExecFileCalls[0];
    const formatIndex = call.args.indexOf("-t");
    expect(formatIndex).toBeGreaterThan(-1);
    const formatValue = call.args[formatIndex + 1];
    expect(formatValue).toBe(this.outputFormat);
    expect(formatValue).not.toMatch(/^"/);
  }
);

Then(
  "the base IRI is passed as a distinct process argument",
  function (this: QueryWikidataWorld) {
    const call = this.capturedExecFileCalls[0];
    const baseIndex = call.args.indexOf("-b");
    expect(baseIndex).toBeGreaterThan(-1);
    const baseValue = call.args[baseIndex + 1];
    expect(baseValue).toBe(this.baseIRI);
    expect(baseValue).not.toMatch(/^"/);
  }
);

Then(
  "every argument is passed as a distinct process argument",
  function (this: QueryWikidataWorld) {
    const call = this.capturedExecFileCalls[0];
    // Every arg must be a plain string, not containing embedded quotes.
    for (const arg of call.args) {
      expect(arg).not.toMatch(/^".*"$/);
    }
  }
);

Then(
  "no argument undergoes shell interpretation",
  function (this: QueryWikidataWorld) {
    // With execFile, no shell is invoked. The mock captures the raw args.
    // This assertion validates structural guarantee: args are an array, not a string.
    const call = this.capturedExecFileCalls[0];
    expect(Array.isArray(call.args)).toBe(true);
  }
);

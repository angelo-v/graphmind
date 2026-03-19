import { Given, When, Then, DataTable } from "@cucumber/cucumber";
import { expect } from "vitest";

/**
 * Shared step definitions used by both query-wikidata and query-local-rdf suites.
 *
 * Any Cucumber World that uses these steps must provide:
 *   toolContext, projectDirectory, query, sources, outputFormat,
 *   baseIRI, lenient, httpTimeout, logLevel, result, error
 */

interface SharedWorld {
  toolContext: { directory: string };
  projectDirectory: string;
  query: string;
  sources: string[];
  outputFormat?: string;
  baseIRI?: string;
  lenient?: boolean;
  httpTimeout?: number;
  logLevel?: string;
  result?: string;
  error?: Error;
}

// =============================================================================
// GIVEN
// =============================================================================

Given(
  "the Hippocampus plugin is configured in a project directory",
  function (this: SharedWorld) {
    expect(this.toolContext.directory).toBe(this.projectDirectory);
  }
);

Given(
  "a SPARQL query {string}",
  function (this: SharedWorld, query: string) {
    this.query = query;
  }
);

Given(
  "the target source is {string}",
  function (this: SharedWorld, source: string) {
    this.sources = [source];
  }
);

Given(
  "the target sources are:",
  function (this: SharedWorld, dataTable: DataTable) {
    this.sources = dataTable.hashes().map((row) => row.source);
  }
);

// =============================================================================
// WHEN
// =============================================================================

When(
  "the AI executes the SPARQL query",
  { timeout: 60_000 },
  async function (this: SharedWorld) {
    try {
      const { sparqlQuery } = await import("../../../src/sparql-query.js");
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
        this.toolContext as Parameters<typeof sparqlQuery.execute>[1]
      );
    } catch (e) {
      this.error = e instanceof Error ? e : new Error(String(e));
    }
  }
);

// =============================================================================
// THEN
// =============================================================================

Then(
  "the query results are returned containing the matched data",
  function (this: SharedWorld) {
    expect(this.error).toBeUndefined();
    expect(this.result).toBeDefined();
    expect(this.result!.length).toBeGreaterThan(0);
  }
);

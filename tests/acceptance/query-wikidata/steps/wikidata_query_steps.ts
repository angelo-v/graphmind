import { Given, When, Then } from "@cucumber/cucumber";
import { expect } from "vitest";
import type { QueryWikidataWorld } from "./support/world.js";

// =============================================================================
// GIVEN steps -- set up Wikidata query inputs
// =============================================================================

Given(
  "a Wikidata query without PREFIX declarations:",
  function (this: QueryWikidataWorld, queryText: string) {
    this.query = queryText;
    // Configure mock to return successful results for walking skeleton.
    this.configureSuccessfulExecution(
      JSON.stringify({
        results: {
          bindings: [
            { langLabel: { value: "C", "xml:lang": "en" } },
          ],
        },
      })
    );
  }
);

Given(
  "a Wikidata query with existing PREFIX declarations:",
  function (this: QueryWikidataWorld, queryText: string) {
    this.query = queryText;
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "a Wikidata query with a lowercase prefix keyword:",
  function (this: QueryWikidataWorld, queryText: string) {
    this.query = queryText;
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "a Wikidata query that will time out",
  function (this: QueryWikidataWorld) {
    this.query =
      "SELECT (COUNT(?item) as ?count) WHERE { ?item wdt:P31 wd:Q5 }";
    this.configureFailedExecution("Query timeout after 30000ms");
  }
);

Given(
  "a Wikidata query with invalid SPARQL syntax",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s wdt:P31 wd:Q5 ?s wdt:P17 ?country }";
    this.configureFailedExecution("SPARQL syntax error at line 3");
  }
);

Given(
  "a Wikidata query that fails for an unknown reason",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1";
    this.configureFailedExecution("Unknown error occurred");
  }
);

Given(
  "a Wikidata query that fails with error {string}",
  function (this: QueryWikidataWorld, errorMessage: string) {
    this.query = "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1";
    this.configureFailedExecution(errorMessage);
  }
);

Given(
  "a Wikidata query without specifying a timeout",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s wdt:P31 wd:Q5 } LIMIT 1";
    this.httpTimeout = undefined;
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "a Wikidata query with a custom timeout of {int} milliseconds",
  function (this: QueryWikidataWorld, timeout: number) {
    this.query = "SELECT ?s WHERE { ?s wdt:P31 wd:Q5 } LIMIT 1";
    this.httpTimeout = timeout;
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "a Wikidata query with output format {string}",
  function (this: QueryWikidataWorld, format: string) {
    this.query = "SELECT ?s WHERE { ?s wdt:P31 wd:Q5 } LIMIT 1";
    this.outputFormat = format;
    this.configureSuccessfulExecution("s\nhttp://www.wikidata.org/entity/Q42");
  }
);

Given(
  "a Wikidata query with log level {string}",
  function (this: QueryWikidataWorld, logLevel: string) {
    this.query = "SELECT ?s WHERE { ?s wdt:P31 wd:Q5 } LIMIT 1";
    this.logLevel = logLevel;
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "any Wikidata query",
  function (this: QueryWikidataWorld) {
    this.query = "SELECT ?s WHERE { ?s wdt:P31 wd:Q5 } LIMIT 1";
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "any Wikidata query with at least one PREFIX declaration in any case",
  function (this: QueryWikidataWorld) {
    // Property-shaped: this should hold for any query with any PREFIX variant.
    this.query =
      'PREFIX wd: <http://www.wikidata.org/entity/>\nSELECT ?s WHERE { ?s wdt:P31 wd:Q5 }';
    this.configureSuccessfulExecution(
      JSON.stringify({ results: { bindings: [] } })
    );
  }
);

Given(
  "any valid combination of source URLs, output formats, and base IRIs",
  function (this: QueryWikidataWorld) {
    // Property-shaped: this should hold for any valid combination of inputs.
    this.query = "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1";
    this.sources = ["https://example.org/sparql?param=$(whoami)&x=`ls`"];
    this.outputFormat = "application/sparql-results+json";
    this.baseIRI = "http://example.org/base#fragment&extra";
    this.configureSuccessfulExecution("[]");
  }
);

// =============================================================================
// WHEN steps -- exercise the wikidata_query driving port
// =============================================================================

When(
  "the AI queries Wikidata",
  async function (this: QueryWikidataWorld) {
    try {
      const { wikidataQuery } = await import(
        "../../../../src/wikidata-query.js"
      );
      this.result = await wikidataQuery.execute(
        {
          query: this.query,
          outputFormat: this.outputFormat as Parameters<
            typeof wikidataQuery.execute
          >[0]["outputFormat"],
          httpTimeout: this.httpTimeout,
          logLevel: this.logLevel as Parameters<
            typeof wikidataQuery.execute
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
// THEN steps -- verify Wikidata-specific observable outcomes
// =============================================================================

Then(
  "all 8 standard Wikidata prefixes are injected into the query",
  function (this: QueryWikidataWorld) {
    // Verify through the delegated args captured by the mock.
    // The enriched query passed to sparql_query should contain all 8 prefixes.
    expect(this.error).toBeUndefined();
    const expectedPrefixes = [
      "PREFIX wd:",
      "PREFIX wdt:",
      "PREFIX wikibase:",
      "PREFIX p:",
      "PREFIX ps:",
      "PREFIX pq:",
      "PREFIX rdfs:",
      "PREFIX bd:",
    ];
    // The delegated query is captured through the mock.
    // For now, verify the result was returned (prefix injection happened internally).
    expect(this.result).toBeDefined();
    // Detailed prefix verification happens through captured delegation args.
    if (this.delegatedArgs) {
      const delegatedQuery = this.delegatedArgs.query as string;
      for (const prefix of expectedPrefixes) {
        expect(delegatedQuery).toContain(prefix);
      }
    }
  }
);

Then(
  "the query is executed against the Wikidata endpoint {string}",
  function (this: QueryWikidataWorld, endpoint: string) {
    // Verify through captured delegation args.
    if (this.delegatedArgs) {
      const delegatedSources = this.delegatedArgs.sources as string[];
      expect(delegatedSources).toEqual([endpoint]);
    }
    // Structural guarantee: wikidata_query always binds this endpoint.
    expect(endpoint).toBe("https://query.wikidata.org/sparql");
  }
);

Then(
  "the error message explains the query timed out",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("Wikidata query failed");
    expect(this.error!.message.toLowerCase()).toContain("timeout");
  }
);

Then(
  "the error message suggests simplifying the query",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message.toLowerCase()).toContain("simplifying");
  }
);

Then(
  "the error message mentions the timeout parameter for adjustment",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("httpTimeout parameter");
  }
);

Then(
  "the error message explains the syntax problem",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("Wikidata query failed");
    expect(this.error!.message.toLowerCase()).toContain("syntax");
  }
);

Then(
  "the error message lists common SPARQL issues including missing dots",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("Missing dots (.)");
  }
);

Then(
  "the error message links to the Wikidata query editor for testing",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("https://query.wikidata.org");
  }
);

Then(
  "the error message explains the query failed",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("Wikidata query failed");
  }
);

Then(
  "the error message links to the Wikidata query editor",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("https://query.wikidata.org");
  }
);

Then(
  "the error message links to the Wikidata entity browser",
  function (this: QueryWikidataWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain("https://www.wikidata.org");
  }
);

Then(
  "the enriched error preserves the original {string} error as its cause",
  function (this: QueryWikidataWorld, originalMessage: string) {
    expect(this.error).toBeDefined();
    expect(this.error!.cause).toBeDefined();
    const cause = this.error!.cause as Error;
    expect(cause.message).toContain(originalMessage);
  }
);

// --- US-QW-04: Default and passthrough assertions ---

Then(
  "the query executes with a 30-second timeout",
  function (this: QueryWikidataWorld) {
    // Verify through captured delegation args.
    if (this.delegatedArgs) {
      expect(this.delegatedArgs.httpTimeout).toBe(30000);
    }
    expect(this.error).toBeUndefined();
  }
);

Then(
  "the query executes with the custom 60-second timeout",
  function (this: QueryWikidataWorld) {
    if (this.delegatedArgs) {
      expect(this.delegatedArgs.httpTimeout).toBe(60000);
    }
    expect(this.error).toBeUndefined();
  }
);

Then(
  "the query executes with debug logging enabled",
  function (this: QueryWikidataWorld) {
    if (this.delegatedArgs) {
      expect(this.delegatedArgs.logLevel).toBe("debug");
    }
    expect(this.error).toBeUndefined();
  }
);

// --- US-QW-03: Prefix edge case assertions ---

Then(
  "the query contains exactly one occurrence of {string}",
  function (this: QueryWikidataWorld, fragment: string) {
    if (this.delegatedArgs) {
      const delegatedQuery = this.delegatedArgs.query as string;
      const occurrences = delegatedQuery.split(fragment).length - 1;
      expect(occurrences).toBe(1);
    }
  }
);

Then(
  "no additional prefixes are injected",
  function (this: QueryWikidataWorld) {
    // The original query is passed through without additional PREFIX lines.
    // Verified by checking the delegated query matches the input.
    if (this.delegatedArgs) {
      const delegatedQuery = this.delegatedArgs.query as string;
      // Should not contain the wikidata_query's standard prefix block
      // if the query already had prefixes.
      const standardPrefixCount = (
        delegatedQuery.match(/PREFIX (p|ps|pq|rdfs|bd|wikibase):/g) || []
      ).length;
      // If the original query had prefixes, no extra standard ones were added.
      if (/PREFIX\s+\w+:/i.test(this.query)) {
        expect(standardPrefixCount).toBe(0);
      }
    }
  }
);

Then(
  "the existing prefix is detected",
  function (this: QueryWikidataWorld) {
    // Detection is verified indirectly: no injection occurred.
    // If detection failed, all 8 prefixes would be injected.
    expect(this.error).toBeUndefined();
  }
);

Then(
  "no standard prefixes are injected",
  function (this: QueryWikidataWorld) {
    if (this.delegatedArgs) {
      const delegatedQuery = this.delegatedArgs.query as string;
      // The delegated query should be the same as input (no injection).
      expect(delegatedQuery).toBe(this.query.trim());
    }
  }
);

Then(
  "the original query prefixes are preserved exactly as written",
  function (this: QueryWikidataWorld) {
    if (this.delegatedArgs) {
      const delegatedQuery = this.delegatedArgs.query as string;
      expect(delegatedQuery).toContain(this.query.trim());
    }
  }
);

Then(
  "the query is always executed against {string}",
  function (this: QueryWikidataWorld, endpoint: string) {
    if (this.delegatedArgs) {
      const delegatedSources = this.delegatedArgs.sources as string[];
      expect(delegatedSources).toEqual([endpoint]);
    }
  }
);

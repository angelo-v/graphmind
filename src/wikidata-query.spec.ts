import { describe, it, expect, vi, beforeEach } from "vitest";
import { wikidataQuery, ensureWikidataPrefixes } from "./wikidata-query.js";
import { sparqlQuery } from "./sparql-query.js";
import type { ToolContext } from "@opencode-ai/plugin";

// Mock the sparqlQuery tool
vi.mock("./sparql-query.js", () => ({
  sparqlQuery: {
    execute: vi.fn(),
  },
}));

const DEFAULT_QUERY = "SELECT * WHERE { ?s ?p ?o } LIMIT 1";
const EMPTY_SPARQL_RESULT = JSON.stringify({ results: { bindings: [] } });

type QueryArgs = Parameters<typeof wikidataQuery.execute>[0];

function givenSuccessfulSparqlExecution(mockResult = EMPTY_SPARQL_RESULT) {
  vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);
}

function capturedSparqlArgs() {
  return vi.mocked(sparqlQuery.execute).mock.calls[0][0];
}

describe("wikidataQuery", () => {
  const mockContext: ToolContext = {
    sessionID: "test-session",
    messageID: "test-message",
    agent: "test-agent",
    directory: "/test/dir",
    worktree: "/test/worktree",
    abort: new AbortController().signal,
    metadata: vi.fn(),
    ask: vi.fn(),
  };

  function executeQuery(overrides: Partial<QueryArgs> = {}) {
    return wikidataQuery.execute(
      {
        query: DEFAULT_QUERY,
        ...overrides,
      },
      mockContext,
    );
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("basic functionality", () => {
    it("should call sparqlQuery with Wikidata endpoint", async () => {
      givenSuccessfulSparqlExecution();

      await executeQuery({
        query: "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10",
      });

      expect(sparqlQuery.execute).toHaveBeenCalledTimes(1);
      expect(capturedSparqlArgs().sources).toEqual(["https://query.wikidata.org/sparql"]);
    });

    it("should pass through the query to sparqlQuery", async () => {
      givenSuccessfulSparqlExecution();

      const query = "SELECT ?person WHERE { ?person wdt:P31 wd:Q5 } LIMIT 5";

      await executeQuery({ query });

      expect(capturedSparqlArgs().query).toContain(query);
    });

    it("should return results from sparqlQuery", async () => {
      const mockResult = JSON.stringify({
        results: {
          bindings: [{ item: { value: "http://www.wikidata.org/entity/Q42" } }],
        },
      });
      givenSuccessfulSparqlExecution(mockResult);

      const result = await executeQuery({
        query: "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 1",
      });

      expect(result).toBe(mockResult);
    });
  });

  describe("prefix handling", () => {
    it("should add Wikidata prefixes when not present", async () => {
      givenSuccessfulSparqlExecution();

      await executeQuery({
        query: "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10",
      });

      const delegatedQuery = capturedSparqlArgs().query;
      expect(delegatedQuery).toContain("PREFIX wd:");
      expect(delegatedQuery).toContain("PREFIX wdt:");
      expect(delegatedQuery).toContain("PREFIX wikibase:");
      expect(delegatedQuery).toContain("PREFIX p:");
      expect(delegatedQuery).toContain("PREFIX ps:");
      expect(delegatedQuery).toContain("PREFIX pq:");
      expect(delegatedQuery).toContain("PREFIX rdfs:");
      expect(delegatedQuery).toContain("PREFIX bd:");
    });

    it("should not add prefixes when already present", async () => {
      givenSuccessfulSparqlExecution();

      const query = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>

SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10`;

      await executeQuery({ query });

      // Should not duplicate prefixes
      const prefixCount = (capturedSparqlArgs().query.match(/PREFIX wd:/g) || []).length;
      expect(prefixCount).toBe(1);
    });

    it("should handle queries with mixed case PREFIX keyword", async () => {
      givenSuccessfulSparqlExecution();

      const query = `prefix wd: <http://www.wikidata.org/entity/>
SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10`;

      await executeQuery({ query });

      // Should detect existing prefix and not add duplicates
      expect(capturedSparqlArgs().query).toContain("prefix wd:");
    });
  });

  describe("parameter handling", () => {
    it("should use default timeout of 30000ms", async () => {
      givenSuccessfulSparqlExecution();

      await executeQuery();

      expect(capturedSparqlArgs().httpTimeout).toBe(30000);
    });

    it("should pass through custom timeout", async () => {
      givenSuccessfulSparqlExecution();

      await executeQuery({ httpTimeout: 60000 });

      expect(capturedSparqlArgs().httpTimeout).toBe(60000);
    });

    it("should pass through outputFormat", async () => {
      givenSuccessfulSparqlExecution("item\nhttp://www.wikidata.org/entity/Q42");

      await executeQuery({
        query: "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 1",
        outputFormat: "text/csv",
      });

      expect(capturedSparqlArgs().outputFormat).toBe("text/csv");
    });

    it("should pass through logLevel", async () => {
      givenSuccessfulSparqlExecution();

      await executeQuery({ logLevel: "debug" });

      expect(capturedSparqlArgs().logLevel).toBe("debug");
    });
  });

  describe("error handling", () => {
    async function executeWithError(errorMessage: string): Promise<Error> {
      vi.mocked(sparqlQuery.execute).mockRejectedValue(
        new Error(errorMessage)
      );
      try {
        await executeQuery();
        expect.fail("Should have thrown an error");
      } catch (error) {
        return error as Error;
      }
      throw new Error("unreachable");
    }

    it("should always include 'Wikidata query failed' prefix in error message", async () => {
      const error = await executeWithError("Connection refused");
      expect(error.message).toContain("Wikidata query failed:");
    });

    it("should include the original error message in the wrapped error", async () => {
      const error = await executeWithError("Connection refused");
      expect(error.message).toContain("Connection refused");
    });

    it("should provide timeout-specific tip when error contains 'timeout'", async () => {
      const error = await executeWithError("Query timeout after 30000ms");
      expect(error.message).toContain("httpTimeout parameter");
    });

    it("should not include syntax tip for timeout errors", async () => {
      const error = await executeWithError("Query timeout after 30000ms");
      expect(error.message).not.toContain("Missing dots");
    });

    it("should provide syntax-specific tip when error contains 'syntax'", async () => {
      const error = await executeWithError("SPARQL syntax error at line 3");
      expect(error.message).toContain("Missing dots");
      expect(error.message).toContain("query.wikidata.org");
    });

    it("should not include timeout tip for syntax errors", async () => {
      const error = await executeWithError("SPARQL syntax error at line 3");
      expect(error.message).not.toContain("httpTimeout parameter");
    });

    it("should provide general tip for errors that are neither timeout nor syntax", async () => {
      const error = await executeWithError("Unknown error occurred");
      expect(error.message).toContain("query.wikidata.org");
      expect(error.message).not.toContain("httpTimeout parameter");
      expect(error.message).not.toContain("Missing dots");
    });

    it("should preserve the original error as cause", async () => {
      const originalError = new Error("Connection refused");
      vi.mocked(sparqlQuery.execute).mockRejectedValue(originalError);

      try {
        await executeQuery();
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        if (error instanceof Error) {
          expect(error.cause).toBe(originalError);
        }
      }
    });

    it("should handle non-Error thrown values", async () => {
      vi.mocked(sparqlQuery.execute).mockRejectedValue("string error");

      try {
        await executeQuery();
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        if (error instanceof Error) {
          expect(error.message).toContain("string error");
        }
      }
    });
  });

  describe("real-world query patterns", () => {
    it("should handle query with label service", async () => {
      const mockResult = JSON.stringify({
        results: {
          bindings: [
            {
              countryLabel: { value: "France", "xml:lang": "en" },
            },
          ],
        },
      });
      givenSuccessfulSparqlExecution(mockResult);

      const query = `
        SELECT ?countryLabel WHERE {
          wd:Q90 wdt:P17 ?country.
          SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
        }
      `;

      const result = await executeQuery({ query });

      expect(result).toBe(mockResult);
    });

    it("should handle query with qualifiers", async () => {
      const mockResult = JSON.stringify({
        results: {
          bindings: [
            {
              population: { value: "2161000", datatype: "xsd:decimal" },
              date: { value: "2019-01-01", datatype: "xsd:dateTime" },
            },
          ],
        },
      });
      givenSuccessfulSparqlExecution(mockResult);

      const query = `
        SELECT ?population ?date WHERE {
          wd:Q90 p:P1082 ?statement.
          ?statement ps:P1082 ?population;
                     pq:P585 ?date.
        }
        ORDER BY DESC(?date)
        LIMIT 1
      `;

      const result = await executeQuery({ query });

      expect(result).toBe(mockResult);
    });

    it("should handle aggregation queries", async () => {
      const mockResult = JSON.stringify({
        results: {
          bindings: [
            {
              count: { value: "42", datatype: "xsd:integer" },
            },
          ],
        },
      });
      givenSuccessfulSparqlExecution(mockResult);

      const query = `
        SELECT (COUNT(?item) as ?count) WHERE {
          ?item wdt:P31 wd:Q5;
                wdt:P106 wd:Q36180.
        }
      `;

      const result = await executeQuery({ query });

      expect(result).toBe(mockResult);
    });
  });

  describe("ensureWikidataPrefixes", () => {
    it("should add all 8 standard Wikidata prefixes when none present", () => {
      const query = "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10";
      const result = ensureWikidataPrefixes(query);

      expect(result).toContain("PREFIX wd: <http://www.wikidata.org/entity/>");
      expect(result).toContain("PREFIX wdt: <http://www.wikidata.org/prop/direct/>");
      expect(result).toContain("PREFIX wikibase: <http://wikiba.se/ontology#>");
      expect(result).toContain("PREFIX p: <http://www.wikidata.org/prop/>");
      expect(result).toContain("PREFIX ps: <http://www.wikidata.org/prop/statement/>");
      expect(result).toContain("PREFIX pq: <http://www.wikidata.org/prop/qualifier/>");
      expect(result).toContain("PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>");
      expect(result).toContain("PREFIX bd: <http://www.bigdata.com/rdf#>");
      expect(result).toContain(query);
    });

    it("should return trimmed query unchanged when prefixes already present", () => {
      const query = `PREFIX wd: <http://www.wikidata.org/entity/>
SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10`;
      const result = ensureWikidataPrefixes(query);

      expect(result).toBe(query);
      // Should not contain duplicate standard prefixes
      const wdtCount = (result.match(/PREFIX wdt:/g) || []).length;
      expect(wdtCount).toBe(0); // original only has PREFIX wd:, not wdt:
    });

    it("should detect prefix keyword case-insensitively", () => {
      const query = `prefix wd: <http://www.wikidata.org/entity/>
SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }`;
      const result = ensureWikidataPrefixes(query);

      // Should not inject prefixes since lowercase "prefix" is detected
      expect(result).toBe(query);
      expect(result).not.toContain("PREFIX wdt:");
    });

    it("should preserve query content after prefix injection", () => {
      const queryBody = "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10";
      const result = ensureWikidataPrefixes(queryBody);

      expect(result).toContain(queryBody);
    });

    it("should trim leading/trailing whitespace from query", () => {
      const query = "  SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }  ";
      const result = ensureWikidataPrefixes(query);

      // Should contain trimmed query, not original with whitespace
      expect(result).toContain("SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }");
    });

    it("should not add prefixes when query has PREFIX with whitespace before colon", () => {
      const query = `PREFIX  custom: <http://example.org/>
SELECT ?item WHERE { ?item a custom:Thing }`;
      const result = ensureWikidataPrefixes(query);

      // Should detect the PREFIX keyword and not inject standard ones
      expect(result).toBe(query);
    });

    it("should separate injected prefixes from query body with double newline", () => {
      const query = "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }";
      const result = ensureWikidataPrefixes(query);

      // Prefixes and query should be separated by \n\n
      expect(result).toMatch(/PREFIX bd:.*\n\nSELECT/);
    });
  });

  describe("tool schema", () => {
    it("should have required query parameter", () => {
      expect(wikidataQuery.args.query).toBeDefined();
    });

    it("should have optional outputFormat parameter", () => {
      expect(wikidataQuery.args.outputFormat).toBeDefined();
    });

    it("should have optional httpTimeout parameter", () => {
      expect(wikidataQuery.args.httpTimeout).toBeDefined();
    });

    it("should have optional logLevel parameter", () => {
      expect(wikidataQuery.args.logLevel).toBeDefined();
    });

    it("should have a description", () => {
      expect(wikidataQuery.description).toBeDefined();
      expect(wikidataQuery.description.length).toBeGreaterThan(0);
    });

    it("should mention factual knowledge in description", () => {
      expect(wikidataQuery.description.toLowerCase()).toContain("factual");
    });
  });
});

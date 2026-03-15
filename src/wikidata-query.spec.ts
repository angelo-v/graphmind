import { describe, it, expect, vi, beforeEach } from "vitest";
import { wikidataQuery } from "./wikidata-query.js";
import { sparqlQuery } from "./sparql-query.js";
import type { ToolContext } from "@opencode-ai/plugin";

// Mock the sparqlQuery tool
vi.mock("./sparql-query.js", () => ({
  sparqlQuery: {
    execute: vi.fn(),
  },
}));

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

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("basic functionality", () => {
    it("should call sparqlQuery with Wikidata endpoint", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10";

      await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

      expect(sparqlQuery.execute).toHaveBeenCalledTimes(1);
      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].sources).toEqual(["https://query.wikidata.org/sparql"]);
    });

    it("should pass through the query to sparqlQuery", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = "SELECT ?person WHERE { ?person wdt:P31 wd:Q5 } LIMIT 5";

      await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].query).toContain(query);
    });

    it("should return results from sparqlQuery", async () => {
      const mockResult = JSON.stringify({
        results: {
          bindings: [{ item: { value: "http://www.wikidata.org/entity/Q42" } }],
        },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const result = await wikidataQuery.execute(
        {
          query: "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 1",
        },
        mockContext
      );

      expect(result).toBe(mockResult);
    });
  });

  describe("prefix handling", () => {
    it("should add Wikidata prefixes when not present", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10";

      await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].query).toContain("PREFIX wd:");
      expect(call[0].query).toContain("PREFIX wdt:");
      expect(call[0].query).toContain("PREFIX wikibase:");
      expect(call[0].query).toContain("PREFIX p:");
      expect(call[0].query).toContain("PREFIX ps:");
      expect(call[0].query).toContain("PREFIX pq:");
      expect(call[0].query).toContain("PREFIX rdfs:");
      expect(call[0].query).toContain("PREFIX bd:");
    });

    it("should not add prefixes when already present", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>

SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10`;

      await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      // Should not duplicate prefixes
      const prefixCount = (call[0].query.match(/PREFIX wd:/g) || []).length;
      expect(prefixCount).toBe(1);
    });

    it("should handle queries with mixed case PREFIX keyword", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = `prefix wd: <http://www.wikidata.org/entity/>
SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10`;

      await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      // Should detect existing prefix and not add duplicates
      expect(call[0].query).toContain("prefix wd:");
    });
  });

  describe("parameter handling", () => {
    it("should use default timeout of 30000ms", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      await wikidataQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].httpTimeout).toBe(30000);
    });

    it("should pass through custom timeout", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      await wikidataQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
          httpTimeout: 60000,
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].httpTimeout).toBe(60000);
    });

    it("should pass through outputFormat", async () => {
      const mockResult = "item\nhttp://www.wikidata.org/entity/Q42";
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      await wikidataQuery.execute(
        {
          query: "SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 1",
          outputFormat: "text/csv",
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].outputFormat).toBe("text/csv");
    });

    it("should pass through logLevel", async () => {
      const mockResult = JSON.stringify({
        results: { bindings: [] },
      });
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      await wikidataQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
          logLevel: "debug",
        },
        mockContext
      );

      const call = vi.mocked(sparqlQuery.execute).mock.calls[0];
      expect(call[0].logLevel).toBe("debug");
    });
  });

  describe("error handling", () => {
    it("should provide helpful error message on timeout", async () => {
      vi.mocked(sparqlQuery.execute).mockRejectedValue(
        new Error("Query timeout after 30000ms")
      );

      await expect(
        wikidataQuery.execute(
          {
            query: "SELECT * WHERE { ?s ?p ?o }",
          },
          mockContext
        )
      ).rejects.toThrow(/timeout/i);

      await expect(
        wikidataQuery.execute(
          {
            query: "SELECT * WHERE { ?s ?p ?o }",
          },
          mockContext
        )
      ).rejects.toThrow(/httpTimeout parameter/i);
    });

    it("should provide helpful error message on syntax error", async () => {
      vi.mocked(sparqlQuery.execute).mockRejectedValue(
        new Error("SPARQL syntax error at line 3")
      );

      await expect(
        wikidataQuery.execute(
          {
            query: "SELECT * WHERE { ?s ?p ?o",
          },
          mockContext
        )
      ).rejects.toThrow(/syntax/i);

      await expect(
        wikidataQuery.execute(
          {
            query: "SELECT * WHERE { ?s ?p ?o",
          },
          mockContext
        )
      ).rejects.toThrow(/query.wikidata.org/i);
    });

    it("should provide general helpful message for other errors", async () => {
      vi.mocked(sparqlQuery.execute).mockRejectedValue(
        new Error("Unknown error occurred")
      );

      await expect(
        wikidataQuery.execute(
          {
            query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
          },
          mockContext
        )
      ).rejects.toThrow(/query.wikidata.org/i);
    });

    it("should preserve the original error as cause", async () => {
      const originalError = new Error("Connection refused");
      vi.mocked(sparqlQuery.execute).mockRejectedValue(originalError);

      try {
        await wikidataQuery.execute(
          {
            query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
          },
          mockContext
        );
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        if (error instanceof Error) {
          expect(error.cause).toBe(originalError);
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
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = `
        SELECT ?countryLabel WHERE {
          wd:Q90 wdt:P17 ?country.
          SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
        }
      `;

      const result = await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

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
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = `
        SELECT ?population ?date WHERE {
          wd:Q90 p:P1082 ?statement.
          ?statement ps:P1082 ?population;
                     pq:P585 ?date.
        }
        ORDER BY DESC(?date)
        LIMIT 1
      `;

      const result = await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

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
      vi.mocked(sparqlQuery.execute).mockResolvedValue(mockResult);

      const query = `
        SELECT (COUNT(?item) as ?count) WHERE {
          ?item wdt:P31 wd:Q5;
                wdt:P106 wd:Q36180.
        }
      `;

      const result = await wikidataQuery.execute(
        {
          query,
        },
        mockContext
      );

      expect(result).toBe(mockResult);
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

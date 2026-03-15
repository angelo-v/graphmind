import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { ToolContext } from "@opencode-ai/plugin";

// Create a mock for execAsync that will be returned by promisify
// Using vi.hoisted to ensure this is available during mock initialization
const { mockExecAsync } = vi.hoisted(() => ({
  mockExecAsync: vi.fn(),
}));

// Mock modules BEFORE importing the module under test
vi.mock("node:child_process");
vi.mock("node:fs/promises");
vi.mock("node:util", () => ({
  promisify: vi.fn(() => mockExecAsync),
}));

// Now import after mocks are set up
import { sparqlQuery } from "./sparql-query";

describe("sparqlQuery", () => {
  let mockContext: ToolContext;
  let mockWriteFile: ReturnType<typeof vi.fn>;
  let mockUnlink: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    // Setup mock context
    mockContext = {
      sessionID: "test-session",
      messageID: "test-message",
      agent: "test-agent",
      directory: "/test/project",
      worktree: "/test/worktree",
      abort: new AbortController().signal,
      metadata: vi.fn(),
      ask: vi.fn(),
    };

    // Get mocked modules
    const fs = await import("node:fs/promises");

    mockWriteFile = vi.mocked(fs.writeFile);
    mockUnlink = vi.mocked(fs.unlink);

    // Setup default mocks
    mockWriteFile.mockResolvedValue(undefined);
    mockUnlink.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("SELECT queries", () => {
    it("should execute a basic SELECT query successfully", async () => {
      // Given a SELECT query
      const mockResult = JSON.stringify([
        {
          "?s": "http://example.org/subject1",
          "?p": "http://example.org/predicate1",
          "?o": "object1",
        },
        {
          "?s": "http://example.org/subject2",
          "?p": "http://example.org/predicate2",
          "?o": "object2",
        },
      ]);

      mockExecAsync.mockResolvedValue({ stdout: mockResult, stderr: "" });

      // When executing the query
      const result = await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 2",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should return the results
      expect(result).toBe(mockResult);
      expect(mockWriteFile).toHaveBeenCalled();
      expect(mockUnlink).toHaveBeenCalled();
    });

    it("should query multiple sources", async () => {
      // Given multiple sources
      const sources = [
        "https://fragments.dbpedia.org/2016-04/en",
        "https://query.wikidata.org/sparql",
      ];

      mockExecAsync.mockResolvedValue({ stdout: "[]", stderr: "" });

      // When executing the query
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources,
        },
        mockContext
      );

      // Then it should include all sources in the command
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain(sources[0]);
      expect(call).toContain(sources[1]);
    });

    it("should support custom output format", async () => {
      // Given a custom output format
      mockExecAsync.mockResolvedValue({
        stdout: "s,p,o\nsubject1,predicate1,object1",
        stderr: "",
      });

      // When executing with CSV format
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          outputFormat: "text/csv",
        },
        mockContext
      );

      // Then it should include the format flag
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("-t");
      expect(call).toContain("text/csv");
    });
  });

  describe("query file handling", () => {
    it("should write query to a temporary file", async () => {
      // Given a query
      const query = "SELECT * WHERE { ?s ?p ?o } LIMIT 10";

      mockExecAsync.mockResolvedValue({ stdout: "[]", stderr: "" });

      // When executing the query
      await sparqlQuery.execute(
        {
          query,
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should write the query to a file
      expect(mockWriteFile).toHaveBeenCalledWith(
        expect.stringContaining("comunica-query-"),
        query,
        "utf-8"
      );
    });

    it("should clean up the temporary file after execution", async () => {
      // Given a successful query execution
      mockExecAsync.mockResolvedValue({ stdout: "[]", stderr: "" });

      // When executing the query
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should delete the temporary file
      expect(mockUnlink).toHaveBeenCalledWith(
        expect.stringContaining("comunica-query-")
      );
    });

    it("should clean up the temporary file even on error", async () => {
      // Given an execution that will fail
      mockExecAsync.mockRejectedValue(new Error("Query execution failed"));

      // When executing the query
      const promise = sparqlQuery.execute(
        {
          query: "INVALID QUERY",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should throw an error
      await expect(promise).rejects.toThrow("SPARQL query failed");

      // But still clean up the file
      expect(mockUnlink).toHaveBeenCalled();
    });
  });

  describe("optional parameters", () => {
    beforeEach(() => {
      mockExecAsync.mockResolvedValue({ stdout: "[]", stderr: "" });
    });

    it("should include baseIRI when provided", async () => {
      // When executing with baseIRI
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          baseIRI: "http://example.org/",
        },
        mockContext
      );

      // Then it should include the baseIRI flag
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("-b");
      expect(call).toContain("http://example.org/");
    });

    it("should include lenient flag when true", async () => {
      // When executing with lenient mode
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          lenient: true,
        },
        mockContext
      );

      // Then it should include the lenient flag
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("--lenient");
    });

    it("should include httpTimeout when provided", async () => {
      // When executing with httpTimeout
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          httpTimeout: 30000,
        },
        mockContext
      );

      // Then it should include the httpTimeout flag
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("--httpTimeout");
      expect(call).toContain("30000");
    });

    it("should include logLevel when provided", async () => {
      // When executing with logLevel
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          logLevel: "debug",
        },
        mockContext
      );

      // Then it should include the logLevel flag
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("-l");
      expect(call).toContain("debug");
    });

    it("should include all optional parameters when provided", async () => {
      // When executing with all optional parameters
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          outputFormat: "application/sparql-results+json",
          baseIRI: "http://example.org/",
          lenient: true,
          httpTimeout: 30000,
          logLevel: "info",
        },
        mockContext
      );

      // Then all flags should be present
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("-t");
      expect(call).toContain("application/sparql-results+json");
      expect(call).toContain("-b");
      expect(call).toContain("http://example.org/");
      expect(call).toContain("--lenient");
      expect(call).toContain("--httpTimeout");
      expect(call).toContain("30000");
      expect(call).toContain("-l");
      expect(call).toContain("info");
    });
  });

  describe("error handling", () => {
    it("should throw error when query execution fails", async () => {
      // Given an execution that will fail
      mockExecAsync.mockRejectedValue(new Error("Command failed"));

      // When executing the query
      const promise = sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should throw a descriptive error
      await expect(promise).rejects.toThrow(
        "SPARQL query failed: Command failed"
      );
    });

    it("should throw error when stderr contains errors in non-lenient mode", async () => {
      // Given stderr with error message
      mockExecAsync.mockResolvedValue({
        stdout: "",
        stderr: "Error: Invalid query syntax",
      });

      // When executing the query without lenient mode
      const promise = sparqlQuery.execute(
        {
          query: "INVALID QUERY",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should throw an error
      await expect(promise).rejects.toThrow(
        "Comunica error: Error: Invalid query syntax"
      );
    });

    it("should not throw error for stderr warnings in non-lenient mode", async () => {
      // Given stderr with warning message (not error)
      mockExecAsync.mockResolvedValue({
        stdout: "[]",
        stderr: "Warning: Slow query performance",
      });

      // When executing the query without lenient mode
      const result = await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should succeed
      expect(result).toBe("[]");
    });

    it("should handle errors in lenient mode", async () => {
      // Given stderr with error message but lenient mode enabled
      mockExecAsync.mockResolvedValue({
        stdout: "[]",
        stderr: "Error: Some connection issue",
      });

      // When executing the query with lenient mode
      const result = await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
          lenient: true,
        },
        mockContext
      );

      // Then it should not throw
      expect(result).toBe("[]");
    });
  });

  describe("command construction", () => {
    beforeEach(() => {
      mockExecAsync.mockResolvedValue({ stdout: "[]", stderr: "" });
    });

    it("should construct proper CLI command with query file", async () => {
      // When executing a query
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should construct the proper command
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain("comunica-sparql");
      expect(call).toContain("-f");
      expect(call).toContain("https://fragments.dbpedia.org/2016-04/en");
    });

    it("should properly quote URLs with special characters", async () => {
      // Given a source with query parameters
      const source = "https://example.org/sparql?param=value&other=123";

      // When executing the query
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: [source],
        },
        mockContext
      );

      // Then it should quote the URL
      const call = mockExecAsync.mock.calls[0][0];
      expect(call).toContain(`"${source}"`);
    });

    it("should use correct working directory", async () => {
      // When executing a query
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should use the context directory
      const options = mockExecAsync.mock.calls[0][1];
      expect(options.cwd).toBe(mockContext.directory);
    });

    it("should set appropriate buffer size for large results", async () => {
      // When executing a query
      await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should set a large buffer
      const options = mockExecAsync.mock.calls[0][1];
      expect(options.maxBuffer).toBe(10 * 1024 * 1024); // 10MB
    });
  });

  describe("output handling", () => {
    it("should return stdout when available", async () => {
      // Given a successful query with output
      const expectedOutput = JSON.stringify([{ "?s": "test" }]);
      mockExecAsync.mockResolvedValue({ stdout: expectedOutput, stderr: "" });

      // When executing the query
      const result = await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should return the output
      expect(result).toBe(expectedOutput);
    });

    it("should return message when no output is produced", async () => {
      // Given a query with no output
      mockExecAsync.mockResolvedValue({ stdout: "", stderr: "" });

      // When executing the query
      const result = await sparqlQuery.execute(
        {
          query: "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
          sources: ["https://fragments.dbpedia.org/2016-04/en"],
        },
        mockContext
      );

      // Then it should return a message
      expect(result).toContain("Query executed successfully");
    });
  });

  describe("tool definition", () => {
    it("should have proper description", () => {
      expect(sparqlQuery.description).toContain("SPARQL");
      expect(sparqlQuery.description).toContain("Comunica");
      expect(sparqlQuery.description).toContain("SELECT");
      expect(sparqlQuery.description).toContain("CONSTRUCT");
    });

    it("should have required args defined", () => {
      expect(sparqlQuery.args.query).toBeDefined();
      expect(sparqlQuery.args.sources).toBeDefined();
    });

    it("should have optional args defined", () => {
      expect(sparqlQuery.args.outputFormat).toBeDefined();
      expect(sparqlQuery.args.baseIRI).toBeDefined();
      expect(sparqlQuery.args.lenient).toBeDefined();
      expect(sparqlQuery.args.httpTimeout).toBeDefined();
      expect(sparqlQuery.args.logLevel).toBeDefined();
    });

    it("should have execute function", () => {
      expect(typeof sparqlQuery.execute).toBe("function");
    });
  });
});

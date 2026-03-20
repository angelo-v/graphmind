import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { ToolContext } from "@opencode-ai/plugin";
import * as fc from "fast-check";
import { sparqlQuery, _io, buildComunicaArgs, stderrContainsError, classifySource, resolvePath, convertToFileUrl, processSources } from "./sparql-query";

const mockExecFileAsync = vi.fn();
const mockWriteFile = vi.fn();
const mockUnlink = vi.fn();

const DEFAULT_QUERY = "SELECT * WHERE { ?s ?p ?o } LIMIT 10";
const DEFAULT_SOURCE = "https://fragments.dbpedia.org/2016-04/en";

type QueryArgs = Parameters<typeof sparqlQuery.execute>[0];

function capturedArgs(): string[] {
  return mockExecFileAsync.mock.calls[0][1];
}

function capturedBinary(): string {
  return mockExecFileAsync.mock.calls[0][0];
}

describe("sparqlQuery", () => {
  let mockContext: ToolContext;
  let originalIo: typeof _io;

  function executeQuery(overrides: Partial<QueryArgs> = {}) {
    return sparqlQuery.execute(
      {
        query: DEFAULT_QUERY,
        sources: [DEFAULT_SOURCE],
        ...overrides,
      },
      mockContext,
    );
  }

  function givenSuccessfulExecution(stdout = "[]", stderr = "") {
    mockExecFileAsync.mockResolvedValue({ stdout, stderr });
  }

  beforeEach(() => {
    originalIo = { ..._io };
    _io.execFileAsync = mockExecFileAsync as typeof _io.execFileAsync;
    _io.writeFile = mockWriteFile as typeof _io.writeFile;
    _io.unlink = mockUnlink as typeof _io.unlink;

    mockWriteFile.mockResolvedValue(undefined);
    mockUnlink.mockResolvedValue(undefined);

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
  });

  afterEach(() => {
    Object.assign(_io, originalIo);
    vi.clearAllMocks();
  });

  describe("SELECT queries", () => {
    it("should execute a basic SELECT query successfully", async () => {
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

      givenSuccessfulExecution(mockResult);

      const result = await executeQuery({
        query: "SELECT * WHERE { ?s ?p ?o } LIMIT 2",
      });

      expect(result).toBe(mockResult);
      expect(mockWriteFile).toHaveBeenCalled();
      expect(mockUnlink).toHaveBeenCalled();
    });

    it("should query multiple sources", async () => {
      const sources = [
        "https://fragments.dbpedia.org/2016-04/en",
        "https://query.wikidata.org/sparql",
      ];

      givenSuccessfulExecution();

      await executeQuery({ sources });

      expect(capturedArgs()).toContain(sources[0]);
      expect(capturedArgs()).toContain(sources[1]);
    });

    it("should support custom output format", async () => {
      givenSuccessfulExecution("s,p,o\nsubject1,predicate1,object1");

      await executeQuery({ outputFormat: "text/csv" });

      expect(capturedArgs()).toContain("-t");
      expect(capturedArgs()).toContain("text/csv");
    });
  });

  describe("query file handling", () => {
    it("should write query to a temporary file", async () => {
      givenSuccessfulExecution();

      await executeQuery();

      expect(mockWriteFile).toHaveBeenCalledWith(
        expect.stringContaining("comunica-query-"),
        DEFAULT_QUERY,
        "utf-8"
      );
    });

    it("should clean up the temporary file after execution", async () => {
      givenSuccessfulExecution();

      await executeQuery();

      expect(mockUnlink).toHaveBeenCalledWith(
        expect.stringContaining("comunica-query-")
      );
    });

    it("should clean up the temporary file even on error", async () => {
      mockExecFileAsync.mockRejectedValue(new Error("Query execution failed"));

      const promise = executeQuery({ query: "INVALID QUERY" });

      await expect(promise).rejects.toThrow("SPARQL query failed");
      expect(mockUnlink).toHaveBeenCalled();
    });
  });

  describe("optional parameters", () => {
    beforeEach(() => {
      givenSuccessfulExecution();
    });

    it("should include baseIRI when provided", async () => {
      await executeQuery({ baseIRI: "http://example.org/" });

      expect(capturedArgs()).toContain("-b");
      expect(capturedArgs()).toContain("http://example.org/");
    });

    it("should include lenient flag when true", async () => {
      await executeQuery({ lenient: true });

      expect(capturedArgs()).toContain("--lenient");
    });

    it("should include httpTimeout when provided", async () => {
      await executeQuery({ httpTimeout: 30000 });

      expect(capturedArgs()).toContain("--httpTimeout");
      expect(capturedArgs()).toContain("30000");
    });

    it("should include logLevel when provided", async () => {
      await executeQuery({ logLevel: "debug" });

      expect(capturedArgs()).toContain("-l");
      expect(capturedArgs()).toContain("debug");
    });

    it("should include all optional parameters when provided", async () => {
      await executeQuery({
        outputFormat: "application/sparql-results+json",
        baseIRI: "http://example.org/",
        lenient: true,
        httpTimeout: 30000,
        logLevel: "info",
      });

      const args = capturedArgs();
      expect(args).toContain("-t");
      expect(args).toContain("application/sparql-results+json");
      expect(args).toContain("-b");
      expect(args).toContain("http://example.org/");
      expect(args).toContain("--lenient");
      expect(args).toContain("--httpTimeout");
      expect(args).toContain("30000");
      expect(args).toContain("-l");
      expect(args).toContain("info");
    });
  });

  describe("binary existence check", () => {
    it("should throw a clear error when the binary does not exist", async () => {
      const fakePath = "/nonexistent/path/to/comunica-sparql-file";
      _io.resolveBinaryPath = () => fakePath;
      _io.access = vi.fn().mockRejectedValue(new Error("ENOENT")) as typeof _io.access;

      try {
        await executeQuery();
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        const message = (error as Error).message;
        expect(message).toContain("comunica-sparql-file binary not found");
        expect(message).toContain(fakePath);
        expect(message).toContain("reinstall the Graphmind plugin");
      }
    });

    it("should not write a temp file when the binary is missing", async () => {
      _io.resolveBinaryPath = () => "/nonexistent/binary";
      _io.access = vi.fn().mockRejectedValue(new Error("ENOENT")) as typeof _io.access;

      await executeQuery().catch(() => {});

      expect(mockWriteFile).not.toHaveBeenCalled();
    });
  });

  describe("error handling", () => {
    it("should throw error when query execution fails", async () => {
      mockExecFileAsync.mockRejectedValue(new Error("Command failed"));

      const promise = executeQuery();

      await expect(promise).rejects.toThrow(
        "SPARQL query failed: Command failed"
      );
    });

    it("should throw error when stderr contains errors in non-lenient mode", async () => {
      givenSuccessfulExecution("", "Error: Invalid query syntax");

      const promise = executeQuery({ query: "INVALID QUERY" });

      await expect(promise).rejects.toThrow(
        "Comunica error: Error: Invalid query syntax"
      );
    });

    it("should not throw error for stderr warnings in non-lenient mode", async () => {
      givenSuccessfulExecution("[]", "Warning: Slow query performance");

      const result = await executeQuery();

      expect(result).toBe("[]");
    });

    it("should handle errors in lenient mode", async () => {
      givenSuccessfulExecution("[]", "Error: Some connection issue");

      const result = await executeQuery({ lenient: true });

      expect(result).toBe("[]");
    });
  });

  describe("output handling", () => {
    it("should return stdout when available", async () => {
      const expectedOutput = JSON.stringify([{ "?s": "test" }]);
      givenSuccessfulExecution(expectedOutput);

      const result = await executeQuery({
        query: "SELECT * WHERE { ?s ?p ?o } LIMIT 1",
      });

      expect(result).toBe(expectedOutput);
    });

    it("should return message when no output is produced", async () => {
      givenSuccessfulExecution("");

      const result = await executeQuery();

      expect(result).toContain("Query executed successfully");
    });
  });

  describe("command construction", () => {
    beforeEach(() => {
      givenSuccessfulExecution();
    });

    it("should resolve binary path independently of project directory", async () => {
      await executeQuery();

      const binary = capturedBinary();
      expect(binary).not.toContain("/test/project");
      expect(binary).toContain("comunica-sparql-file");
    });

    it("should write query file with .sparql extension in temp dir", async () => {
      await executeQuery();

      const writtenPath = mockWriteFile.mock.calls[0][0] as string;
      expect(writtenPath).toMatch(/\.sparql$/);
      expect(writtenPath).toContain("comunica-query-");
    });

    it("should pass query file path via -f flag to execFile", async () => {
      await executeQuery();

      const args = capturedArgs();
      const fIndex = args.indexOf("-f");
      expect(fIndex).toBeGreaterThan(-1);
      expect(args[fIndex + 1]).toMatch(/comunica-query-.*\.sparql$/);
    });

    it("should write query content as utf-8", async () => {
      const query = "SELECT ?x WHERE { ?x a ?type }";
      await executeQuery({ query });

      expect(mockWriteFile).toHaveBeenCalledWith(
        expect.any(String),
        query,
        "utf-8"
      );
    });
  });

  describe("error wrapping", () => {
    it("should preserve original error as cause", async () => {
      const originalError = new Error("Connection refused");
      mockExecFileAsync.mockRejectedValue(originalError);

      try {
        await executeQuery();
        expect.fail("Should have thrown");
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
        if (error instanceof Error) {
          expect(error.cause).toBe(originalError);
        }
      }
    });

    it("should handle non-Error throws", async () => {
      mockExecFileAsync.mockRejectedValue("string error");

      const promise = executeQuery();

      await expect(promise).rejects.toThrow("SPARQL query failed: string error");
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

describe("buildComunicaArgs", () => {
  const DEFAULT_SOURCE = "https://example.org/sparql";
  const DEFAULT_QUERY_FILE = "/tmp/query.sparql";

  type ComunicaOptions = Parameters<typeof buildComunicaArgs>[0];

  function buildArgs(overrides: Partial<ComunicaOptions> = {}): string[] {
    return buildComunicaArgs({
      sources: [DEFAULT_SOURCE],
      queryFile: DEFAULT_QUERY_FILE,
      ...overrides,
    });
  }

  it("should return sources and query file with -f flag for minimal options", () => {
    expect(buildArgs()).toEqual([DEFAULT_SOURCE, "-f", DEFAULT_QUERY_FILE]);
  });

  it("should include -t flag with output format when provided", () => {
    const result = buildArgs({ outputFormat: "text/csv" });

    expect(result).toContain("-t");
    expect(result).toContain("text/csv");
  });

  it("should not include -t flag when outputFormat is undefined", () => {
    expect(buildArgs()).not.toContain("-t");
  });

  it("should include -b flag with base IRI when provided", () => {
    const result = buildArgs({ baseIRI: "http://example.org/" });

    expect(result).toContain("-b");
    expect(result).toContain("http://example.org/");
  });

  it("should not include -b flag when baseIRI is undefined", () => {
    expect(buildArgs()).not.toContain("-b");
  });

  it("should include --lenient flag when lenient is true", () => {
    expect(buildArgs({ lenient: true })).toContain("--lenient");
  });

  it("should not include --lenient flag when lenient is false", () => {
    expect(buildArgs({ lenient: false })).not.toContain("--lenient");
  });

  it("should include --httpTimeout flag with value when provided", () => {
    const result = buildArgs({ httpTimeout: 60000 });

    expect(result).toContain("--httpTimeout");
    expect(result).toContain("60000");
  });

  it("should not include --httpTimeout flag when undefined", () => {
    expect(buildArgs()).not.toContain("--httpTimeout");
  });

  it("should include -l flag with log level when provided", () => {
    const result = buildArgs({ logLevel: "debug" });

    expect(result).toContain("-l");
    expect(result).toContain("debug");
  });

  it("should not include -l flag when logLevel is undefined", () => {
    expect(buildArgs()).not.toContain("-l");
  });

  it("should include multiple sources", () => {
    const result = buildArgs({ sources: ["https://source1.org", "https://source2.org"] });

    expect(result[0]).toBe("https://source1.org");
    expect(result[1]).toBe("https://source2.org");
    expect(result[2]).toBe("-f");
  });

  it("should include all options when fully specified", () => {
    const result = buildArgs({
      outputFormat: "application/json",
      baseIRI: "http://base.org/",
      lenient: true,
      httpTimeout: 5000,
      logLevel: "warn",
    });

    expect(result).toEqual([
      DEFAULT_SOURCE,
      "-f", DEFAULT_QUERY_FILE,
      "-t", "application/json",
      "-b", "http://base.org/",
      "--lenient",
      "--httpTimeout", "5000",
      "-l", "warn",
    ]);
  });
});

describe("stderrContainsError", () => {
  it("should return true when stderr contains 'error' (lowercase)", () => {
    expect(stderrContainsError("some error occurred")).toBe(true);
  });

  it("should return true when stderr contains 'Error' (mixed case)", () => {
    expect(stderrContainsError("Error: something went wrong")).toBe(true);
  });

  it("should return true when stderr contains 'ERROR' (uppercase)", () => {
    expect(stderrContainsError("FATAL ERROR")).toBe(true);
  });

  it("should return false when stderr contains only warnings", () => {
    expect(stderrContainsError("Warning: slow query")).toBe(false);
  });

  it("should return false for empty string", () => {
    expect(stderrContainsError("")).toBe(false);
  });

  it("should return false when stderr has no error-related content", () => {
    expect(stderrContainsError("Processing query...")).toBe(false);
  });
});

describe("classifySource", () => {
  it("should classify an https URL as a url source", () => {
    const result = classifySource("https://query.wikidata.org/sparql");
    expect(result).toEqual({ kind: "url", value: "https://query.wikidata.org/sparql" });
  });

  it("should classify an http URL as a url source", () => {
    const result = classifySource("http://example.org/data.ttl");
    expect(result).toEqual({ kind: "url", value: "http://example.org/data.ttl" });
  });

  it("should classify a relative file path as a file source", () => {
    const result = classifySource("knowledge/people.ttl");
    expect(result).toEqual({ kind: "file", value: "knowledge/people.ttl" });
  });

  it("should classify an absolute file path as a file source", () => {
    const result = classifySource("/home/maya/datasets/people.ttl");
    expect(result).toEqual({ kind: "file", value: "/home/maya/datasets/people.ttl" });
  });

  it("should classify a dot-relative path as a file source", () => {
    const result = classifySource("./data/people.ttl");
    expect(result).toEqual({ kind: "file", value: "./data/people.ttl" });
  });

  it("should classify a file:// URL as a url source", () => {
    const result = classifySource("file:///home/maya/data.ttl");
    expect(result).toEqual({ kind: "url", value: "file:///home/maya/data.ttl" });
  });
});

describe("resolvePath", () => {
  it("should resolve a relative path against the base directory", () => {
    const source = { kind: "file" as const, value: "knowledge/people.ttl" };
    const result = resolvePath(source, "/home/maya/project");
    expect(result).toEqual({ kind: "file", value: "/home/maya/project/knowledge/people.ttl" });
  });

  it("should throw for absolute path outside baseDir", () => {
    const source = { kind: "file" as const, value: "/home/maya/datasets/people.ttl" };
    expect(() => resolvePath(source, "/home/maya/project")).toThrow(
      "Path escapes project directory: /home/maya/datasets/people.ttl"
    );
  });

  it("should allow an absolute path within baseDir", () => {
    const source = { kind: "file" as const, value: "/home/maya/project/data/people.ttl" };
    const result = resolvePath(source, "/home/maya/project");
    expect(result).toEqual({ kind: "file", value: "/home/maya/project/data/people.ttl" });
  });

  it("should resolve a dot-relative path against the base directory", () => {
    const source = { kind: "file" as const, value: "./data/people.ttl" };
    const result = resolvePath(source, "/home/maya/project");
    expect(result).toEqual({ kind: "file", value: "/home/maya/project/data/people.ttl" });
  });

  it("should throw when path escapes baseDir via parent traversal", () => {
    const source = { kind: "file" as const, value: "../../etc/passwd" };
    expect(() => resolvePath(source, "/home/maya/project")).toThrow(
      "Path escapes project directory: ../../etc/passwd"
    );
  });

  it("should throw for path with multiple .. segments that escapes", () => {
    const source = { kind: "file" as const, value: "../../../outside.ttl" };
    expect(() => resolvePath(source, "/home/maya/project")).toThrow(
      "Path escapes project directory: ../../../outside.ttl"
    );
  });

  it("should allow .. that stays within baseDir", () => {
    const source = { kind: "file" as const, value: "subdir/../file.ttl" };
    const result = resolvePath(source, "/home/maya/project");
    expect(result).toEqual({ kind: "file", value: "/home/maya/project/file.ttl" });
  });
});

describe("convertToFileUrl", () => {
  it("should convert an absolute path to a file:// URL", () => {
    const source = { kind: "file" as const, value: "/home/maya/knowledge/people.ttl" };
    const result = convertToFileUrl(source);
    expect(result).toEqual({ kind: "url", value: "file:///home/maya/knowledge/people.ttl" });
  });

  it("should properly encode special characters in file paths", () => {
    const source = { kind: "file" as const, value: "/home/maya/my data/file name.ttl" };
    const result = convertToFileUrl(source);
    expect(result.value).toContain("file:///home/maya/my%20data/file%20name.ttl");
    expect(result.kind).toBe("url");
  });
});

describe("processSources order preservation", () => {
  let originalAccess: typeof _io.access;

  beforeEach(() => {
    originalAccess = _io.access;
    _io.access = vi.fn().mockResolvedValue(undefined) as typeof _io.access;
  });

  afterEach(() => {
    _io.access = originalAccess;
  });

  const urlSource = fc.constantFrom(
    "https://example.org/sparql",
    "https://query.wikidata.org/sparql",
    "https://fragments.dbpedia.org/2016-04/en",
    "http://dbpedia.org/sparql",
  );

  const fileSource = fc.constantFrom(
    "data/file.ttl",
    "knowledge/people.ttl",
    "graphs/graph.nt",
    "ontologies/ontology.jsonld",
  );

  const mixedSources = fc.array(fc.oneof(urlSource, fileSource), { minLength: 1, maxLength: 10 });

  it("should reject a path that escapes the project directory", async () => {
    const promise = processSources(["../../etc/passwd"], "/home/maya/project");
    await expect(promise).rejects.toThrow(
      "Path escapes project directory: ../../etc/passwd"
    );
  });

  it("preserves source order regardless of source type mix", async () => {
    await fc.assert(
      fc.asyncProperty(mixedSources, async (sources) => {
        const result = await processSources(sources, "/base");

        expect(result).toHaveLength(sources.length);

        for (let i = 0; i < sources.length; i++) {
          const input = sources[i];
          const output = result[i];
          if (input.startsWith("http://") || input.startsWith("https://")) {
            expect(output).toBe(input);
          } else {
            expect(output).toMatch(/^file:\/\//);
            expect(output).toContain(input);
          }
        }
      }),
      { numRuns: 100 },
    );
  });
});

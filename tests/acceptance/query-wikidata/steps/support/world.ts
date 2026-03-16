import { World, setWorldConstructor } from "@cucumber/cucumber";
import type { ToolContext } from "@opencode-ai/plugin";
import { vi } from "vitest";

/**
 * Acceptance test world -- shared state for all step definitions.
 *
 * Mocking strategy:
 * - execFile (child_process) is mocked to simulate CLI responses
 * - fs (writeFile/unlink) is mocked to track temp file lifecycle
 * - All internal logic (prefix injection, arg construction, error handling) runs for real
 *
 * Driving ports:
 * - sparqlQuery.execute(args, context) -- for core SPARQL scenarios
 * - wikidataQuery.execute(args, context) -- for Wikidata convenience scenarios
 */

export interface MockExecFileResult {
  stdout: string;
  stderr: string;
}

export interface CapturedExecFileCall {
  binary: string;
  args: string[];
  options: Record<string, unknown>;
}

export class QueryWikidataWorld extends World {
  // --- Plugin context ---
  toolContext!: ToolContext;
  projectDirectory = "/test/project";

  // --- Query inputs ---
  query = "";
  sources: string[] = [];
  outputFormat?: string;
  baseIRI?: string;
  lenient?: boolean;
  httpTimeout?: number;
  logLevel?: string;

  // --- Execution results ---
  result?: string;
  error?: Error;

  // --- Mock infrastructure ---
  mockExecFile!: ReturnType<typeof vi.fn>;
  mockWriteFile!: ReturnType<typeof vi.fn>;
  mockUnlink!: ReturnType<typeof vi.fn>;
  capturedExecFileCalls: CapturedExecFileCall[] = [];
  capturedWriteFileCalls: Array<{ path: string; content: string }> = [];
  capturedUnlinkCalls: string[] = [];
  unlinkShouldFail = false;

  // --- Delegate tracking (for wikidata_query -> sparql_query) ---
  delegatedArgs?: Record<string, unknown>;

  constructor(options: ConstructorParameters<typeof World>[0]) {
    super(options);
    this.initializeContext();
    this.initializeMocks();
  }

  private initializeContext(): void {
    this.toolContext = {
      sessionID: "acceptance-test-session",
      messageID: "acceptance-test-message",
      agent: "acceptance-test-agent",
      directory: this.projectDirectory,
      worktree: "/test/worktree",
      abort: new AbortController().signal,
      metadata: vi.fn(),
      ask: vi.fn(),
    };
  }

  private initializeMocks(): void {
    this.mockExecFile = vi.fn();
    this.mockWriteFile = vi.fn().mockResolvedValue(undefined);
    this.mockUnlink = vi.fn().mockResolvedValue(undefined);
  }

  // --- Mock configuration helpers ---

  configureSuccessfulExecution(stdout: string, stderr = ""): void {
    this.mockExecFile.mockResolvedValue({ stdout, stderr });
  }

  configureFailedExecution(errorMessage: string): void {
    this.mockExecFile.mockRejectedValue(new Error(errorMessage));
  }

  configureStderrResponse(stdout: string, stderr: string): void {
    this.mockExecFile.mockResolvedValue({ stdout, stderr });
  }

  configureUnlinkFailure(): void {
    this.unlinkShouldFail = true;
    this.mockUnlink.mockRejectedValue(new Error("ENOENT: file already removed"));
  }
}

setWorldConstructor(QueryWikidataWorld);

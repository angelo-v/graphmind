import { World, setWorldConstructor } from "@cucumber/cucumber";
import type { ToolContext } from "@opencode-ai/plugin";
import { vi } from "vitest";

/**
 * Acceptance test world for query-local-rdf scenarios.
 *
 * Mocking strategy:
 * - _io.access (fs.access) is mocked to simulate file existence/absence
 * - _io.execFileAsync (child_process) is mocked to simulate CLI responses
 * - _io.writeFile / _io.unlink are mocked for temp file lifecycle
 * - All internal logic (classification, resolution, conversion) runs for real
 *
 * Driving port:
 * - sparqlQuery.execute(args, context) -- for all local RDF scenarios
 */

export interface CapturedExecFileCall {
  binary: string;
  args: string[];
  options: Record<string, unknown>;
}

export class QueryLocalRdfWorld extends World {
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
  mockAccess!: ReturnType<typeof vi.fn>;
  capturedExecFileCalls: CapturedExecFileCall[] = [];
  capturedWriteFileCalls: Array<{ path: string; content: string }> = [];
  capturedUnlinkCalls: string[] = [];
  capturedAccessCalls: string[] = [];

  // --- File existence simulation ---
  // Paths that should be treated as existing files.
  existingFiles: Set<string> = new Set();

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
    this.mockAccess = vi.fn();
  }

  // --- Mock configuration helpers ---

  configureSuccessfulExecution(stdout: string, stderr = ""): void {
    this.mockExecFile.mockResolvedValue({ stdout, stderr });
  }

  configureFailedExecution(errorMessage: string): void {
    this.mockExecFile.mockRejectedValue(new Error(errorMessage));
  }

  /**
   * Register a file path as existing. The mock access function will
   * resolve for registered paths and reject for unregistered ones.
   */
  registerExistingFile(absolutePath: string): void {
    this.existingFiles.add(absolutePath);
  }

  setProjectDirectory(directory: string): void {
    this.projectDirectory = directory;
    this.toolContext.directory = directory;
  }
}

setWorldConstructor(QueryLocalRdfWorld);

import { World, setWorldConstructor } from "@cucumber/cucumber";
import type { ToolContext } from "@opencode-ai/plugin";
import { vi } from "vitest";
import { resolve, join } from "node:path";

/**
 * Acceptance test world for query-local-rdf scenarios.
 *
 * Test strategy:
 * - Local-file scenarios: real execution with real fixture files and real Comunica
 * - Missing-file scenarios: real fs.access on genuinely absent files
 * - URL/remote scenarios: mock execFileAsync only (avoid network calls)
 * - writeFile/unlink (temp query file): always real (OS temp dir)
 *
 * The binary swap from comunica-sparql to comunica-sparql-file is needed
 * because @comunica/query-sparql cannot dereference file:// URLs.
 * The production code uses comunica-sparql; tests use comunica-sparql-file
 * for local file scenarios to enable real SPARQL execution over RDF files.
 *
 * Driving port:
 * - sparqlQuery.execute(args, context) -- for all local RDF scenarios
 */

export interface CapturedExecFileCall {
  binary: string;
  args: string[];
  options: Record<string, unknown>;
}

const PROJECT_ROOT = resolve(import.meta.dirname, "../../../../..");
const FIXTURE_DIR = resolve(
  import.meta.dirname,
  "../../fixtures"
);

export class QueryLocalRdfWorld extends World {
  // --- Plugin context ---
  toolContext!: ToolContext;
  projectDirectory = FIXTURE_DIR;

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

  // --- Mock infrastructure (URL/remote scenarios only) ---
  mockExecFile!: ReturnType<typeof vi.fn>;
  capturedExecFileCalls: CapturedExecFileCall[] = [];

  // --- Mode flags ---
  useMockExecFile = false;
  useProductionBinary = false;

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
      worktree: PROJECT_ROOT,
      abort: new AbortController().signal,
      metadata: vi.fn(),
      ask: vi.fn(),
    };
  }

  private initializeMocks(): void {
    this.mockExecFile = vi.fn();
  }

  // --- Configuration helpers ---

  configureSuccessfulExecution(stdout: string, stderr = ""): void {
    this.mockExecFile.mockResolvedValue({ stdout, stderr });
  }

  configureFailedExecution(errorMessage: string): void {
    this.mockExecFile.mockRejectedValue(new Error(errorMessage));
  }

  setProjectDirectory(directory: string): void {
    this.projectDirectory = directory;
    this.toolContext.directory = directory;
  }

  enableMockExecFile(): void {
    this.useMockExecFile = true;
  }

  /** Absolute path to the fixture directory */
  get fixtureDir(): string {
    return FIXTURE_DIR;
  }

  /** Absolute path to the project root (where node_modules lives) */
  get projectRoot(): string {
    return PROJECT_ROOT;
  }

  /**
   * Resolve a fixture-relative path to an absolute path within the fixture directory.
   */
  fixtureAbsolutePath(relativePath: string): string {
    return resolve(FIXTURE_DIR, relativePath);
  }
}

setWorldConstructor(QueryLocalRdfWorld);

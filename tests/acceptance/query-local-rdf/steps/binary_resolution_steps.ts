import { Given, When, Then } from "@cucumber/cucumber";
import { expect } from "vitest";
import type { QueryLocalRdfWorld } from "./support/world.js";

// =============================================================================
// Step definitions for bug-binary-resolution.feature
//
// These steps verify the binary resolution fix (US-BR-01, US-BR-02, US-BR-03).
// They exercise the sparqlQuery.execute() and wikidataQuery.execute() driving
// ports and assert observable outcomes: query results, error messages, and
// the binary path captured during execution.
// =============================================================================

// =============================================================================
// GIVEN steps
// =============================================================================

Given(
  "the project directory is set to {string}",
  function (this: QueryLocalRdfWorld, directory: string) {
    this.setProjectDirectory(directory);
  }
);

Given(
  "the Comunica binary is not installed",
  function (this: QueryLocalRdfWorld) {
    this.configureMissingBinary();
  }
);

Given(
  "a SPARQL query with invalid syntax {string}",
  function (this: QueryLocalRdfWorld, query: string) {
    this.query = query;
    this.enableMockExecFile();
    this.configureFailedExecution("SPARQL syntax error: unexpected token");
  }
);

// =============================================================================
// WHEN steps
// =============================================================================

When(
  "the AI queries Wikidata with the missing binary",
  { timeout: 60_000 },
  async function (this: QueryLocalRdfWorld) {
    try {
      const { wikidataQuery } = await import(
        "../../../../src/wikidata-query.js"
      );
      this.result = await wikidataQuery.execute(
        {
          query: this.query,
        },
        this.toolContext
      );
    } catch (e) {
      this.error = e instanceof Error ? e : new Error(String(e));
    }
  }
);

// =============================================================================
// THEN steps
// =============================================================================

Then(
  "the binary path used for execution does not contain the project directory",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const binaryPath = this.capturedExecFileCalls[0].binary;
    expect(binaryPath).not.toContain(this.projectDirectory);
  }
);

Then(
  "the binary path used for execution does not contain {string}",
  function (this: QueryLocalRdfWorld, disallowedFragment: string) {
    expect(this.error).toBeUndefined();
    expect(this.capturedExecFileCalls.length).toBeGreaterThan(0);
    const binaryPath = this.capturedExecFileCalls[0].binary;
    expect(binaryPath).not.toContain(disallowedFragment);
  }
);

Then(
  "the error message does not reference a missing binary",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeDefined();
    // A syntax error should not mention missing binary or ENOENT
    expect(this.error!.message).not.toContain("ENOENT");
    expect(this.error!.message).not.toContain("not found");
  }
);

Then(
  "the error message does not contain {string}",
  function (this: QueryLocalRdfWorld, disallowedFragment: string) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).not.toContain(disallowedFragment);
  }
);

Then(
  "the error message contains the expected binary path",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).toContain(this.missingBinaryPath);
  }
);

Then(
  "the error message does not contain the project directory path",
  function (this: QueryLocalRdfWorld) {
    expect(this.error).toBeDefined();
    expect(this.error!.message).not.toContain(this.projectDirectory);
  }
);

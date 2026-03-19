# Evolution: fix-local-rdf-tests

**Date**: 2026-03-19
**Feature**: Fix local RDF file querying

## Summary

Fixed the local RDF file querying bug. The production code was using the `comunica-sparql` binary, which cannot handle `file://` URLs. Changed to `comunica-sparql-file`. Also removed the binary swap workaround from test infrastructure.

## Business Context

The Hippocampus plugin provides RDF/Linked Data querying capabilities. Local file querying was broken because the wrong Comunica binary was being used in production code. The `comunica-sparql` binary does not support `file://` URLs; the correct binary is `comunica-sparql-file`.

## Steps Completed

### 01-01: Restore binary swap in test hooks (temporary workaround)

Restored the `comunica-sparql` to `comunica-sparql-file` binary swap in test hooks, which had been accidentally removed during L1-L4 refactoring (commit 981207e). This unblocked the 10 previously-failing walking-skeleton scenarios. The `@production-config` tag was added to the bug scenario so it would bypass the swap and remain RED, proving the production code still had the defect.

- 10 previously-failing walking-skeleton scenarios restored to green
- 12 previously-passing scenarios remained green
- 1 bug scenario remained RED (confirming production defect)

### 01-02: Fix production binary (root cause fix)

Fixed the root cause in production code (`src/sparql-query.ts`) to use `comunica-sparql-file` instead of `comunica-sparql`. Removed the binary swap workaround from test infrastructure since production code now uses the correct binary.

- All 23 acceptance scenarios pass (including the previously-failing bug scenario)
- All unit tests pass
- No binary swap logic remains in test infrastructure

## Key Decisions

- **Fixed root cause in production code** rather than just working around in tests. The adversarial review correctly identified that fixing only the tests was incomplete.
- **Removed the test binary swap** since production code now uses the correct binary, eliminating unnecessary test infrastructure complexity.
- **Two-step approach**: First restore tests to green (01-01), then fix production and simplify tests (01-02). This ensured each step was independently verifiable.

## Lessons Learned

- The binary swap was accidentally removed during L1-L4 refactoring. Acceptance tests caught the regression, but only when actually executed.
- The adversarial review added significant value by flagging that step 01-01 (test-only fix) was incomplete -- the production code still used the wrong binary. This led to step 01-02 which fixed the root cause.
- Two-step delivery (workaround then root-cause fix) provided a clear progression: first prove the tests work, then prove the production code works.

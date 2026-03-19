# Fix pre-existing local-rdf acceptance test failures

## Context

10 walking-skeleton scenarios in `tests/acceptance/query-local-rdf/` fail with `spawn .../fixtures/node_modules/.bin/comunica-sparql ENOENT`. The production code builds the binary path using `context.directory`, which in tests is the fixture directory (`tests/acceptance/query-local-rdf/fixtures/`). That directory has no `node_modules`, so the binary isn't found.

Previously, the hooks swapped the binary to `comunica-sparql-file` and resolved it from the project root. That swap was removed during a refactoring (commit 981207e), breaking these 10 scenarios. They were invisible because `test:acceptance` only ran the wikidata profile.

The new `@bug @production-config` test must remain RED (no binary fix applied) to demonstrate the production bug.

## Changes

### 1. `tests/acceptance/query-local-rdf/steps/support/world.ts`
- Add `useProductionBinary = false` flag to `QueryLocalRdfWorld`

### 2. `tests/acceptance/query-local-rdf/steps/support/hooks.ts`
- Add `basename` to the `path` import
- Add `Before("@production-config", ...)` hook that sets `this.useProductionBinary = true`
- In the general `Before` hook, for non-mock scenarios:
  - If `useProductionBinary`: pass binary through unchanged (real production behavior)
  - Otherwise: resolve binary from `PROJECT_ROOT/node_modules/.bin/` and swap `comunica-sparql` → `comunica-sparql-file`

### 3. `tests/acceptance/query-local-rdf/bug-wrong-binary.feature`
- Add `@production-config` tag (alongside `@bug`) so the binary fix is NOT applied

## Verification

```bash
# All wikidata + local-rdf scenarios pass except the bug test:
npm run test:acceptance
# Expected: 52 passed, 1 failed (the @bug @production-config scenario with dereference error)
```

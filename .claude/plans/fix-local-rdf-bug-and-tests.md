# Fix: Local RDF file querying fails in production + test strategy

## Context

The `sparql_query` tool advertises local RDF file support but every local file query fails in production. Root cause: production code uses `comunica-sparql` (which refuses `file://` URLs) and `@comunica/query-sparql-file` (the binary that works) is only in `devDependencies`.

The acceptance tests mask this by swapping the binary in hooks — tests pass against a configuration that doesn't exist in production. We need to fix both the bug and the test strategy so tests can't silently correct production behavior again.

## Changes

### 1. `package.json` — Move dependency to production

Move `@comunica/query-sparql-file` from `devDependencies` to `dependencies`. Keep `@comunica/query-sparql` since `comunica-sparql-file` is a superset (handles both remote and local).

### 2. `src/sparql-query.ts:174` — Use the file-capable binary

```diff
-  "comunica-sparql"
+  "comunica-sparql-file"
```

### 3. `tests/acceptance/query-local-rdf/steps/support/hooks.ts` — Fix test strategy

**The problem**: The hook ignores the binary name from production code and substitutes its own. This means tests can't detect if production uses the wrong binary.

**The fix**: Change the hook to only adjust the **path resolution** (legitimate test concern — fixture dirs don't have `node_modules`), but preserve the **binary name** from production code:

```typescript
// Before (masks the bug):
const fileBinary = join(PROJECT_ROOT, "node_modules", ".bin", "comunica-sparql-file");
return realExecFileAsync(fileBinary, args, options);

// After (transparent — uses whatever binary production code specifies):
const binaryName = basename(binary);
const adjustedBinary = join(PROJECT_ROOT, "node_modules", ".bin", binaryName);
return realExecFileAsync(adjustedBinary, args, options);
```

This way:
- If production code says `comunica-sparql-file` → tests use it (correct)
- If someone accidentally changes it back to `comunica-sparql` → tests FAIL (bug detected)

### 4. `tests/acceptance/query-local-rdf/steps/support/world.ts` — Update comments

Remove the docblock text that frames the binary swap as intentional test strategy (lines 16-17).

## Files to modify

1. `package.json` (line 42: devDeps, line 72: deps)
2. `src/sparql-query.ts` (line 174: binary name)
3. `tests/acceptance/query-local-rdf/steps/support/hooks.ts` (lines 57-71: binary swap logic)
4. `tests/acceptance/query-local-rdf/steps/support/world.ts` (lines 10-18: docblock)

## Verification

1. Run acceptance tests: `npx cucumber-js --profile queryLocalRdf` — all scenarios should pass
2. Run wikidata tests: `npx cucumber-js --profile queryWikidata` — should be unaffected
3. Regression proof: temporarily change binary back to `comunica-sparql` in src and confirm tests now FAIL (proving the test strategy catches this class of bug)

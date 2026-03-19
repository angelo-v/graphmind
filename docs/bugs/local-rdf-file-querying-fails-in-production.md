# Bug: Local RDF file querying silently fails in production — wrong Comunica binary

**Affected version:** 0.1.0

## Description

The `sparql_query` tool advertises support for local RDF files ("local RDF files
(Turtle, N-Triples, JSON-LD, etc.)") but every local file query fails at runtime
with a dereference error. The feature works only in the test suite, where a binary
swap hides the problem.

## Steps to Reproduce

1. Install the plugin in a project (`npm install hippocampus`)
2. Query any local RDF file:
   ```
   source: knowledge/people.ttl
   query:  SELECT * WHERE { ?s ?p ?o }
   ```
3. Observe the error:
   ```
   Could not dereference 'file:///…/knowledge/people.ttl'
   ```

## Root Cause

Two coordinated mistakes:

**1. Wrong binary** — `src/sparql-query.ts:170` hard-codes `comunica-sparql`
(from `@comunica/query-sparql`). That package explicitly documents that it cannot
query local files for security reasons:

> "This actor can not query over local files for security reasons, but Comunica
> SPARQL file can."

The source processing pipeline correctly converts every local path to a `file://`
URL via `pathToFileURL()`, then hands it to a binary that cannot handle `file://`
URLs. Every step is individually correct; the composition is broken.

**2. Wrong dependency placement** — `@comunica/query-sparql-file` (the binary that
supports local files) is in `devDependencies`. It is absent from any production
install (`npm install --omit=dev` or default npm install).

## Why the Tests Pass

`tests/acceptance/query-local-rdf/steps/support/hooks.ts` swaps the binary from
`comunica-sparql` to `comunica-sparql-file` before every local-file scenario runs.
The acceptance tests validate a configuration that does not exist in production.
The comment in `hooks.ts` even acknowledges the reason:

```typescript
// Local-file scenario: real execution with two adjustments:
// 1. Binary swap: comunica-sparql -> comunica-sparql-file
//    (comunica-sparql cannot dereference file:// URLs)
```

## Proposed Fix

Two coordinated changes are required:

**`package.json`** — move the file-capable package to production dependencies:

```diff
-  "devDependencies": {
-    "@comunica/query-sparql-file": "^5.1.3",
+  "dependencies": {
+    "@comunica/query-sparql": "^5.1.3",
+    "@comunica/query-sparql-file": "^5.1.3"
+  },
+  "devDependencies": {
-  "dependencies": {
-    "@comunica/query-sparql": "^5.1.3"
   }
```

**`src/sparql-query.ts:170`** — use the file-capable binary:

```diff
-  "comunica-sparql"
+  "comunica-sparql-file"
```

**`tests/acceptance/query-local-rdf/steps/support/hooks.ts`** — remove the binary
swap, since the production binary will now be the correct one.

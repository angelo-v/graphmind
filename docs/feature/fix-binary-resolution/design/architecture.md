# Architecture Design -- fix-binary-resolution

## System Context

This is a **targeted bug fix** within an existing, small, single-module OpenCode plugin. The overall system architecture does not change. This document focuses exclusively on the binary resolution mechanism and its testability boundary.

### Affected Component

`src/sparql-query.ts` -- lines 170-175 (the `execute` function inside the `sparqlQuery` tool definition).

### Unchanged Components

- `src/wikidata-query.ts` -- delegates to `sparqlQuery.execute`, unaffected
- `src/index.ts` -- plugin registration, unaffected
- All source resolution logic (`classifySource`, `resolvePath`, `convertToFileUrl`, `processSources`) -- unaffected
- Public tool API (arguments, return values) -- unaffected
- `cwd` passed to `execFile` -- remains `context.directory`

## C4 System Context (L1)

```mermaid
C4Context
  title System Context -- Graphmind Plugin (binary resolution focus)

  Person(ai, "AI Assistant", "OpenCode-powered assistant")
  System(graphmind, "Graphmind Plugin", "OpenCode plugin providing RDF/SPARQL querying")
  System_Ext(comunica, "Comunica CLI", "comunica-sparql-file binary, bundled as npm dependency")
  System_Ext(rdf, "RDF Data Sources", "SPARQL endpoints, local RDF files, TPF servers")
  System_Ext(opencode, "OpenCode Runtime", "Plugin host, provides context.directory")

  Rel(ai, graphmind, "Invokes sparql_query / wikidata_query tool via")
  Rel(graphmind, comunica, "Executes binary from plugin install directory via")
  Rel(comunica, rdf, "Queries data from")
  Rel(opencode, graphmind, "Loads plugin and provides execution context to")
```

## C4 Container (L2)

```mermaid
C4Container
  title Container Diagram -- sparql-query.ts internal boundaries

  Person(ai, "AI Assistant")

  Container_Boundary(plugin, "Graphmind Plugin") {
    Container(tool_def, "Tool Definition", "sparqlQuery / wikidataQuery", "Schema, args, description")
    Container(execute_fn, "Execute Function", "sparqlQuery.execute()", "Orchestrates query execution")
    Container(source_pipeline, "Source Pipeline", "classifySource / resolvePath / processSources", "Resolves RDF source paths against context.directory")
    Container(binary_resolver, "Binary Resolver", "resolveBinaryPath()", "Resolves comunica-sparql-file path relative to plugin install dir")
    Container(io_boundary, "_io Effect Boundary", "execFileAsync / writeFile / unlink / access / resolveBinaryPath", "Injectable IO dependencies for testing")
  }

  System_Ext(comunica_bin, "comunica-sparql-file", "CLI binary in plugin's node_modules/.bin/")
  System_Ext(opencode_rt, "OpenCode Runtime", "Provides context.directory")

  Rel(ai, tool_def, "Invokes via")
  Rel(tool_def, execute_fn, "Delegates to")
  Rel(execute_fn, source_pipeline, "Resolves RDF sources via")
  Rel(source_pipeline, opencode_rt, "Uses context.directory from")
  Rel(execute_fn, binary_resolver, "Resolves binary path via")
  Rel(binary_resolver, comunica_bin, "Locates binary at")
  Rel(execute_fn, io_boundary, "Performs side effects through")
```

## Design Decision: Binary Resolution Mechanism

### Problem

The current code resolves the Comunica binary as:

```
join(context.directory, "node_modules", ".bin", "comunica-sparql-file")
```

`context.directory` is the **user's project directory**, not the plugin's installation directory. When the plugin is installed via npm (e.g., in `~/.config/opencode/node_modules/graphmind/`), the binary lives in the plugin's own `node_modules`, not the user's project.

### Chosen Mechanism: `import.meta.url` + `fileURLToPath` + path traversal

See **ADR-007** for full decision record.

The binary path is derived from the module's own location using `import.meta.url`:

1. `import.meta.url` gives the file URL of the current module (e.g., `file:///path/to/graphmind/dist/sparql-query.js` or `file:///path/to/graphmind/src/sparql-query.ts`)
2. `fileURLToPath(import.meta.url)` converts to an OS path
3. Path traversal from the module's directory to `node_modules/.bin/comunica-sparql-file`

The traversal depth depends on where the module file lives relative to the package root:
- From `dist/sparql-query.js`: one level up (`..`) to package root
- From `src/sparql-query.ts`: one level up (`..`) to package root

Both cases: `dirname(fileURLToPath(import.meta.url))` yields `dist/` or `src/`, then `join(.., "node_modules", ".bin", "comunica-sparql-file")` reaches the correct binary.

### Resolution Timing: Module load time (constant)

The binary path is a **constant** for the lifetime of the module -- the plugin does not move after loading. Resolving once at module load avoids redundant computation on every invocation and makes the value available as a module-level constant.

The `_io.resolveBinaryPath` function wraps this constant so tests can override it without relying on `import.meta.url` being mockable.

### Testability: Extend `_io` with `resolveBinaryPath`

See **ADR-008** for full decision record.

The existing `_io` effect boundary pattern is extended with a `resolveBinaryPath` function:

```
_io.resolveBinaryPath  ->  returns the binary path string
```

- **Production**: returns the module-load-time constant derived from `import.meta.url`
- **Tests**: overridden to return any path (e.g., `/mock/binary`)

This follows the established pattern -- `_io.execFileAsync`, `_io.writeFile`, `_io.unlink`, `_io.access` are all overridden the same way in tests today.

## Component Boundary Changes

### Before (current)

```
_io = {
  execFileAsync,    -- promisify(execFile)
  writeFile,        -- from node:fs/promises
  unlink,           -- from node:fs/promises
  access,           -- from node:fs/promises
}
```

Binary path computed inline in `execute()` using `context.directory`.

### After (proposed)

```
_io = {
  execFileAsync,        -- promisify(execFile)  [unchanged]
  writeFile,            -- from node:fs/promises [unchanged]
  unlink,               -- from node:fs/promises [unchanged]
  access,               -- from node:fs/promises [unchanged]
  resolveBinaryPath,    -- returns module-relative binary path [NEW]
}
```

Binary path computed once at module load. Consumed via `_io.resolveBinaryPath()` in `execute()`.

## Integration Patterns

No new integration patterns. The change is internal to `sparql-query.ts`. The interface between `sparqlQuery.execute()` and the Comunica binary (via `execFile`) remains identical -- only the value of the binary path argument changes.

## Quality Attribute Strategies

| Quality Attribute | Strategy |
|---|---|
| **Correctness** | Binary resolved from plugin install dir, not user project dir. Works in all 3 installation scenarios. |
| **Testability** | `_io.resolveBinaryPath` injectable -- tests control the binary path without filesystem coupling. |
| **Maintainability** | Single function, single responsibility. Module-level constant -- no per-call computation. |
| **Reliability** | `import.meta.url` is a stable ESM feature available since Node.js 12. No polyfill needed. |
| **Compatibility** | `fileURLToPath` already imported in the module (`node:url`). No new dependencies. |

## New Imports Required

`fileURLToPath` from `node:url` -- already partially imported (`pathToFileURL` is in scope). Add `fileURLToPath` to the existing import.

`dirname` from `node:path` -- `join` and `resolve` are already imported. Add `dirname` to the existing import.

## Installation Scenario Analysis

| Scenario | `import.meta.url` resolves to | Binary location |
|---|---|---|
| **Local dev** (cloned repo) | `file:///home/user/graphmind/src/sparql-query.ts` | `<repo>/node_modules/.bin/comunica-sparql-file` |
| **Global config** (`~/.config/opencode`) | `file:///home/user/.config/opencode/node_modules/graphmind/dist/sparql-query.js` | `<opencode-cache>/node_modules/.bin/comunica-sparql-file` via hoisted deps OR `<graphmind>/node_modules/.bin/comunica-sparql-file` |
| **Project `.opencode`** | `file:///home/user/project/.opencode/node_modules/graphmind/dist/sparql-query.js` | Same as global -- relative to graphmind package |

**Key insight**: In npm-installed scenarios, the Comunica binary may be hoisted to a parent `node_modules/.bin/`. The traversal `join(moduleDir, "..", "node_modules", ".bin", "comunica-sparql-file")` reaches the **package root's** `node_modules`. If npm hoists the binary to a parent `node_modules`, this path would not find it.

**Mitigation**: Use a resolution approach that walks up the directory tree. The simplest reliable approach: `createRequire(import.meta.url)` to leverage Node's own module resolution, which handles hoisting. However, this adds complexity. Given:
- Graphmind declares `@comunica/query-sparql-file` as a direct (non-peer) dependency
- npm installs direct dependencies in the package's own `node_modules` unless deduplication is possible
- The binary symlink is created in the same `node_modules/.bin/`

The simple path traversal works for the direct dependency case. If hoisting becomes an issue in practice, the resolution can be upgraded to `createRequire`. This is documented in ADR-007 as a known limitation with a clear upgrade path.

## Enforcement

No new architectural boundaries are introduced. The existing `_io` pattern is extended consistently. The software-crafter should ensure the test for `should construct comunica-sparql binary path` (line 269-274 of `sparql-query.spec.ts`) is updated to verify the binary path no longer contains `context.directory`.

## External Integrations

No new external integrations. The Comunica CLI binary is a bundled npm dependency, not an external service. No contract testing annotation needed.

## Handoff Notes for Acceptance Designer

- The 7 UAT scenarios from DISCUSS wave remain valid
- Test expectations for binary path will change (the path should NOT contain `context.directory`)
- The `_io.resolveBinaryPath` function is the new testability seam
- All 3 installation scenarios must be considered in acceptance tests

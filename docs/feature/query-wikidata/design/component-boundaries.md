# Component Boundaries -- query-wikidata

## Overview

Two tool components + one entry point. Single dependency direction. No cycles.

```
index.ts ──registers──> sparql_query
         ──registers──> wikidata_query ──delegates──> sparql_query
```

## Component: sparql_query

**File**: `src/sparql-query.ts`
**Responsibility**: Execute SPARQL queries against arbitrary RDF sources via Comunica CLI

### Boundary Contract

**Input** (via tool args, validated by Zod):
- `query`: string (required) -- SPARQL query text
- `sources`: string[] (required, min 1) -- source URLs
- `outputFormat`: enum (optional) -- result serialization format
- `baseIRI`: string/URL (optional) -- base IRI for query
- `lenient`: boolean (optional) -- suppress stderr errors
- `httpTimeout`: number (optional) -- HTTP timeout in ms
- `logLevel`: enum (optional) -- Comunica log level

**Context** (via ToolContext):
- `context.directory`: string -- project root for binary resolution

**Output**:
- Success: string (CLI stdout, or fallback message if empty)
- Error: `Error` with message "SPARQL query failed: {detail}" and `cause` property

### Internal Responsibilities (what it owns)

1. **Temp file lifecycle**: Create before execution, delete in finally block, swallow cleanup errors
2. **CLI argument construction**: Build argument array for `execFile` (sources as positional args, options as named flags)
3. **Process execution**: Spawn `comunica-sparql` via `execFile` with 10MB buffer, project cwd
4. **Stderr handling**: Check for "error" keyword (case-insensitive) in non-lenient mode
5. **Error wrapping**: Catch all errors, wrap with "SPARQL query failed" prefix, preserve cause

### What It Does NOT Own

- Query content (passed through as-is)
- Prefix management (wikidata_query's concern)
- Error enrichment with domain-specific guidance (wikidata_query's concern)
- Input validation (OpenCode plugin framework's concern via Zod schemas)

## Component: wikidata_query

**File**: `src/wikidata-query.ts`
**Responsibility**: Convenience wrapper that makes Wikidata queries "just work" without RDF ceremony

### Boundary Contract

**Input** (via tool args, validated by Zod):
- `query`: string (required) -- SPARQL query text (may omit prefixes)
- `outputFormat`: enum (optional) -- result format (subset of sparql_query formats)
- `httpTimeout`: number (optional) -- defaults to 30,000ms
- `logLevel`: enum (optional) -- Comunica log level

**Context** (via ToolContext): passed through to sparql_query

**Output**:
- Success: string (from sparql_query)
- Error: `Error` with Wikidata-specific guidance message and `cause` property

### Internal Responsibilities (what it owns)

1. **Prefix detection**: Case-insensitive regex `/PREFIX\s+\w+:/i` on trimmed query
2. **Prefix injection**: Prepend 8 standard Wikidata prefixes when none detected (all-or-nothing)
3. **Endpoint binding**: Always set sources to `["https://query.wikidata.org/sparql"]`
4. **Default timeout**: Apply 30,000ms when httpTimeout not provided
5. **Error enrichment**: Categorize errors (timeout/syntax/general) and add recovery guidance
6. **Parameter passthrough**: Forward outputFormat, httpTimeout, logLevel to sparql_query

### What It Does NOT Own

- Query execution (delegated to sparql_query)
- Temp file management (sparql_query's concern)
- CLI command construction (sparql_query's concern)
- Stderr handling (sparql_query's concern)

## Component: index (Plugin Entry)

**File**: `src/index.ts`
**Responsibility**: Register tools with OpenCode plugin API

### Boundary Contract

**Input**: `PluginInput` (client, project, directory, worktree, serverUrl, $)
**Output**: `Plugin` hooks object with `tool` map

### Internal Responsibilities

1. **Tool registration**: Map `sparql_query` and `wikidata_query` into hooks.tool object
2. **Initialization logging**: Log "RDF Toolkit plugin initialized" via client.app.log
3. **Re-export**: Export individual tools for direct use (non-plugin contexts)

### What It Does NOT Own

- Tool behavior (owned by individual tool modules)
- Plugin lifecycle beyond initialization

## Boundary Rules

1. **Dependency direction is sparql_query <-- wikidata_query**: `wikidata_query` imports and calls `sparql_query.execute()`. The reverse import is forbidden.
2. **No shared mutable state**: Each tool call is stateless. No module-level mutable variables.
3. **Context flows downward**: `ToolContext` is received from OpenCode and passed through to sparql_query. No component modifies context.
4. **Errors flow upward with enrichment**: sparql_query throws base errors. wikidata_query catches, enriches, and re-throws. Error cause chain is preserved.

## Change Impact from Hardening

| Component | Changes Required | Impact |
|-----------|-----------------|--------|
| sparql_query | `exec` --> `execFile`, remove manual quoting, build arg array | Medium -- core execution path changes |
| wikidata_query | None | None -- delegates to sparql_query, which handles the change internally |
| index | None | None -- registration layer unaffected |
| sparql-query.spec.ts | Update mocks from `exec` to `execFile`, update assertions from string to array | Medium -- test infrastructure changes |
| wikidata-query.spec.ts | None | None -- mocks sparql_query.execute, not child_process |

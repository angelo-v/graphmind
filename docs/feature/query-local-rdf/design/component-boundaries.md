# Component Boundaries -- query-local-rdf

## Overview

Same three components as query-wikidata. Same dependency direction. No new modules.

```
index.ts ──registers──> sparql_query
         ──registers──> wikidata_query ──delegates──> sparql_query
```

The enhancement modifies only `sparql_query`. This document focuses on the delta.

## Component: sparql_query (modified)

**File**: `src/sparql-query.ts`
**Responsibility**: Execute SPARQL queries against arbitrary RDF sources via Comunica CLI. Now includes source processing: classifying, resolving, validating, and converting sources before CLI invocation.

### Boundary Contract (updated)

**Input** (via tool args, validated by Zod):
- `query`: string (required) -- SPARQL query text
- `sources`: string[] (required, min 1) -- source URLs **or file paths** (schema relaxed from `.url()` to `.string()`)
- `outputFormat`: enum (optional) -- result serialization format
- `baseIRI`: string/URL (optional) -- base IRI for query
- `lenient`: boolean (optional) -- suppress stderr errors
- `httpTimeout`: number (optional) -- HTTP timeout in ms
- `logLevel`: enum (optional) -- Comunica log level

**Context** (via ToolContext):
- `context.directory`: string -- project root for **both** binary resolution **and** relative path resolution

**Output** (unchanged):
- Success: string (CLI stdout, or fallback message if empty)
- Error: `Error` with message "SPARQL query failed: {detail}" and `cause` property
- **New error**: `Error` with message containing "File not found: {resolved path}" when a file source does not exist

### Internal Responsibilities (updated)

Existing responsibilities (unchanged):
1. **Temp file lifecycle**: Create before execution, delete in finally block, swallow cleanup errors
2. **CLI argument construction**: Build argument array via `buildComunicaArgs`
3. **Process execution**: Spawn `comunica-sparql` via `execFile` with 10MB buffer, project cwd
4. **Stderr handling**: Check for "error" keyword (case-insensitive) in non-lenient mode
5. **Error wrapping**: Catch all errors, wrap with "SPARQL query failed" prefix, preserve cause

New responsibilities (source-processing pipeline):
6. **Source classification**: Determine whether each source is a URL or a file path
7. **Path resolution**: Resolve relative file paths against `context.directory`
8. **File validation**: Check that file path sources exist on disk (effect boundary)
9. **URL conversion**: Convert validated file paths to file:// URLs via `pathToFileURL`

### Pipeline Insertion Point

The source-processing pipeline executes **after** receiving `args.sources` and **before** calling `buildComunicaArgs`. The processed sources (all URLs at this point) replace the raw sources in the `buildComunicaArgs` call:

```
args received --> SOURCE PROCESSING PIPELINE --> buildComunicaArgs --> execFile
```

### Pure Functions (new)

The pipeline introduces the following pure functions. These are independently testable without mocks.

**Source Classifier**
- Input: a single source string
- Output: a tagged value indicating URL or file path
- Logic: uses `URL.canParse()` to determine if the source is a valid URL
- Pure: no side effects, deterministic

**Path Resolver**
- Input: a file path string, a base directory string
- Output: an absolute file path string
- Logic: if path is absolute, return as-is; if relative, resolve against base directory
- Pure: no side effects, deterministic

**URL Converter**
- Input: an absolute file path string
- Output: a file:// URL string
- Logic: applies `pathToFileURL()` and returns the string representation
- Pure: no side effects, deterministic (wraps a Node.js built-in)

### Effectful Functions (new)

**File Validator**
- Input: an absolute file path string
- Output: resolves if file exists, rejects with "File not found" error if not
- Effect: calls `fs.access()` on the filesystem
- Added to `_io` object for test interception, following existing pattern

### Effect Boundary Summary

```
Pure Core (no effects):
  - Source classification
  - Path resolution
  - URL conversion
  - buildComunicaArgs (existing)
  - stderrContainsError (existing)

Effect Shell (_io object):
  - _io.access        (NEW: file existence check)
  - _io.execFileAsync (existing: CLI execution)
  - _io.writeFile     (existing: temp file creation)
  - _io.unlink        (existing: temp file cleanup)
```

### What It Does NOT Own (unchanged, plus additions)

- Query content (passed through as-is)
- Prefix management (wikidata_query's concern)
- Error enrichment with domain-specific guidance (wikidata_query's concern)
- Input validation beyond schema (OpenCode plugin framework's concern via Zod)
- RDF format detection (Comunica's concern)
- File content reading (Comunica's concern via file:// URL)

## Component: wikidata_query (unchanged)

**File**: `src/wikidata-query.ts`
**Responsibility**: Convenience wrapper for Wikidata queries

### Impact from query-local-rdf

**None.** `wikidata_query` always calls `sparql_query.execute()` with `sources: ["https://query.wikidata.org/sparql"]`. This URL is classified as a URL by the source classifier, passes through the pipeline unchanged, and reaches Comunica as before.

No code changes required. No test changes required.

## Component: index (unchanged)

**File**: `src/index.ts`
**Responsibility**: Register tools with OpenCode plugin API

### Impact from query-local-rdf

**None.** Tool registration is unchanged. No new tools are added.

## Boundary Rules (updated)

1. **Dependency direction is sparql_query <-- wikidata_query**: Unchanged. The reverse import remains forbidden.
2. **No shared mutable state**: Unchanged. Each tool call is stateless.
3. **Context flows downward**: `context.directory` is now used for both binary resolution AND relative path resolution. Context is still passed through, never modified.
4. **Errors flow upward with enrichment**: Unchanged. File-not-found errors originate in sparql_query and are wrapped with "SPARQL query failed" prefix, same as CLI errors.
5. **Effects are interception points**: All filesystem and process effects go through the `_io` object. New `access` effect follows this pattern.
6. **Pure functions are stateless and deterministic**: All new classification/resolution/conversion functions take explicit inputs and return deterministic outputs.

## Change Impact Summary

| Component | Changes Required | Impact |
|-----------|-----------------|--------|
| sparql_query | Schema relaxation, source-processing pipeline (4-5 pure functions + 1 effect), new imports, updated description | Medium -- core execution path gains preprocessing |
| wikidata_query | None | None -- URL sources bypass the pipeline |
| index | None | None -- registration unchanged |
| sparql-query.spec.ts | New tests for pipeline functions, updated mock setup for `_io.access` | Medium -- significant test additions |
| wikidata-query.spec.ts | None | None -- mocks sparql_query.execute, not affected |
| index.spec.ts | None | None |

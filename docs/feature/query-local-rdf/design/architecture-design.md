# Architecture Design -- query-local-rdf

## System Overview

Graphmind is an OpenCode plugin that provides RDF/Linked Data querying for AI assistants. The query-local-rdf feature extends the existing `sparql_query` tool to accept local file paths alongside URLs in the `sources` parameter. This enables AI assistants to query local RDF files (Turtle, N-Triples, JSON-LD, RDF/XML, TriG, N-Quads) using SPARQL, grounding answers in curated local knowledge.

This is an **enhancement feature**, not greenfield. The architecture is established (see query-wikidata design). This document defines the delta: what changes, what stays, and how the source-processing pipeline integrates into the existing execute function.

## Architecture Style

**Modular monolith with functional composition** -- unchanged from query-wikidata. Single npm package, two tool modules with clear dependency direction. The OpenCode plugin API remains the architectural boundary.

**Enhancement approach**: Insert a source-processing pipeline into `sparql_query.execute()` between argument reception and CLI invocation. The pipeline is a composition of pure functions with one effect boundary (file existence check). No new modules are created; the existing `sparql-query.ts` file is extended.

**Rationale**: Solo developer, single deployment unit, single bounded context (sparql_query). The enhancement adds approximately 4-5 pure functions and one effectful function. This fits within the existing module without creating artificial boundaries.

## C4 System Context (L1)

```mermaid
C4Context
  title System Context -- Graphmind Plugin (with Local File Support)

  Person(ai, "AI Assistant", "Generates SPARQL queries to ground answers in facts")
  Person(dev, "Developer", "Asks factual questions, receives grounded answers")

  System(graphmind, "Graphmind Plugin", "Provides RDF/Linked Data querying tools for AI assistants via OpenCode plugin API")

  System_Ext(opencode, "OpenCode", "AI coding assistant platform that hosts plugins and routes tool calls")
  System_Ext(wikidata, "Wikidata SPARQL Endpoint", "Public knowledge base at query.wikidata.org/sparql")
  System_Ext(sparql_endpoints, "Other SPARQL Endpoints", "DBpedia, custom endpoints")
  System_Ext(local_rdf, "Local RDF Files", "Turtle, N-Triples, JSON-LD, RDF/XML, TriG, N-Quads files on disk")
  System_Ext(comunica_cli, "Comunica CLI", "comunica-sparql binary installed via npm, executes SPARQL queries")

  Rel(dev, opencode, "Asks factual questions via")
  Rel(opencode, ai, "Routes questions to")
  Rel(ai, graphmind, "Calls tools on")
  Rel(graphmind, comunica_cli, "Executes queries through")
  Rel(comunica_cli, wikidata, "Sends SPARQL queries to")
  Rel(comunica_cli, sparql_endpoints, "Sends SPARQL queries to")
  Rel(comunica_cli, local_rdf, "Reads RDF data from")
```

**Delta from query-wikidata L1**: Added "Local RDF Files" as an external system that Comunica CLI reads from. This reflects the new capability: Comunica can now receive `file://` URLs pointing to local files.

## C4 Container (L2)

```mermaid
C4Container
  title Container Diagram -- Graphmind Plugin (with Local File Support)

  Person(ai, "AI Assistant")

  System_Boundary(graphmind, "Graphmind Plugin") {
    Container(index, "Plugin Entry", "TypeScript", "Registers tools with OpenCode plugin API")
    Container(wikidata_query, "wikidata_query Tool", "TypeScript", "Injects Wikidata prefixes, binds endpoint, enriches errors")
    Container(sparql_query, "sparql_query Tool", "TypeScript", "Processes sources, manages temp files, constructs CLI args, executes comunica-sparql")
  }

  System_Ext(opencode, "OpenCode Plugin API", "@opencode-ai/plugin")
  System_Ext(comunica, "comunica-sparql CLI", "Child process")
  System_Ext(tmpdir, "OS Temp Directory", "Temp query files")
  System_Ext(wikidata, "Wikidata Endpoint", "query.wikidata.org/sparql")
  System_Ext(filesystem, "Local Filesystem", "RDF files on disk")

  Rel(ai, opencode, "Invokes tool via")
  Rel(opencode, index, "Loads plugin from")
  Rel(index, sparql_query, "Registers as sparql_query")
  Rel(index, wikidata_query, "Registers as wikidata_query")
  Rel(wikidata_query, sparql_query, "Delegates enriched query to")
  Rel(sparql_query, tmpdir, "Writes query file to")
  Rel(sparql_query, filesystem, "Validates file existence on")
  Rel(sparql_query, comunica, "Spawns with argument array via execFile")
  Rel(comunica, wikidata, "Queries")
  Rel(comunica, filesystem, "Reads RDF files from")
```

**Delta from query-wikidata L2**: Added "Local Filesystem" as an external system. Two new relationships: `sparql_query` validates file existence on the filesystem, and Comunica reads RDF files from the filesystem via `file://` URLs. The `sparql_query` container description now includes "Processes sources" to reflect the new pipeline.

## C4 Component (L3) -- sparql_query Source-Processing Pipeline

The source-processing pipeline within `sparql_query` has 5 distinct processing stages. This warrants an L3 diagram because the pipeline introduces 5+ internal concerns with specific data flow.

```mermaid
C4Component
  title Component Diagram -- sparql_query Source-Processing Pipeline

  Container_Boundary(sparql_query, "sparql_query Tool") {
    Component(schema, "Schema Validation", "Zod", "Validates sources as string[] with min(1)")
    Component(classify, "Source Classifier", "Pure Function", "Classifies each source as URL or file path")
    Component(resolve, "Path Resolver", "Pure Function", "Resolves relative file paths against context.directory")
    Component(validate, "File Validator", "Effectful Function", "Checks file existence on disk via fs.access")
    Component(convert, "URL Converter", "Pure Function", "Converts file paths to file:// URLs via pathToFileURL")
    Component(args, "Arg Builder", "Pure Function", "Constructs CLI argument array for execFile")
    Component(exec, "CLI Executor", "Effectful Function", "Spawns comunica-sparql via execFile")
  }

  System_Ext(opencode_fw, "OpenCode Framework", "Zod validation")
  System_Ext(filesystem, "Local Filesystem", "fs.access")
  System_Ext(comunica, "comunica-sparql CLI", "Child process")

  Rel(opencode_fw, schema, "Validates args through")
  Rel(schema, classify, "Passes validated sources to")
  Rel(classify, resolve, "Passes file path sources to")
  Rel(classify, convert, "Passes URL sources through to")
  Rel(resolve, validate, "Passes resolved paths to")
  Rel(validate, convert, "Passes validated paths to")
  Rel(convert, args, "Passes processed sources to")
  Rel(args, exec, "Passes argument array to")
  Rel(validate, filesystem, "Checks existence via")
  Rel(exec, comunica, "Spawns process via")
```

### Pipeline Data Flow

The source-processing pipeline transforms each source string through a series of stages:

```
Input: string[] (raw sources from AI)
  |
  v
[Classify] --> for each source: URL or FilePath
  |
  v
[Resolve]  --> for FilePath only: resolve against context.directory
  |
  v
[Validate] --> for FilePath only: check file exists (effect boundary)
  |
  v
[Convert]  --> for FilePath only: pathToFileURL(); URLs pass through unchanged
  |
  v
Output: string[] (processed sources for Comunica CLI)
```

Each stage is a pure function except Validate, which crosses the effect boundary to check the filesystem. The pipeline processes all sources in parallel at the validation stage.

## Component Architecture

### Dependency Direction (unchanged)

```
wikidata_query --> sparql_query --> [Node.js child_process, fs, os, url, path]
                                --> [comunica-sparql CLI binary]
```

Single direction. `sparql_query` knows nothing about `wikidata_query`. `wikidata_query` always provides URL sources, so the new pipeline classifies them as URLs and passes them through unchanged. No changes to `wikidata_query` or `index.ts`.

### What Changes in sparql_query

1. **Schema relaxation**: `z.string().url()` becomes `z.string()` in the sources array definition
2. **Source-processing pipeline**: New pure functions inserted between argument reception and `buildComunicaArgs`
3. **New effect boundary**: `fs.access` for file existence validation, added to the `_io` object
4. **New Node.js imports**: `node:url` for `pathToFileURL`, `node:fs/promises` for `access`, `node:path` for `resolve` and `isAbsolute`
5. **Tool description update**: Updated to mention local file paths alongside URLs

### What Does NOT Change

- `buildComunicaArgs` -- receives processed sources (already URLs), unchanged
- `stderrContainsError` -- unrelated to source processing, unchanged
- CLI execution via `execFile` -- unchanged
- Temp file lifecycle -- unchanged
- Error wrapping pattern -- unchanged (new file-not-found errors follow the same pattern)
- `wikidata_query` -- always provides URL sources, unaffected
- `index.ts` -- tool registration unchanged

### Effect Boundaries (Functional Paradigm)

The codebase follows a functional style with effects concentrated at edges. The source-processing pipeline adds one new effect:

**Existing effects** (in `sparql_query`):

- `writeFile` -- temp file creation
- `unlink` -- temp file cleanup
- `execFileAsync` -- CLI execution

**New effect**:

- `access` -- file existence check (from `node:fs/promises`)

**Pure logic** (no effects) -- new:

- Source classification (URL vs file path)
- Path resolution (relative to absolute)
- File path to URL conversion (`pathToFileURL`)

All new pure functions are independently testable without mocks. The `access` effect is added to the existing `_io` object for test interception, following the established pattern.

### Composition Pipeline Strategy

The source-processing pipeline follows a functional composition pattern:

1. **Types-first**: Define discriminated union types for classified sources before any logic
2. **Pure core**: Classification, resolution, and conversion are pure functions composable via map/flatMap
3. **Effect shell**: File validation is the only effectful step, isolated at one point in the pipeline
4. **Composition**: The pipeline composes as `classify -> resolve -> validate -> convert`, where each stage transforms the data shape

The crafter implements the internal composition. The architecture defines the stages, their input/output contracts, and effect boundaries. The crafter decides whether to use explicit pipeline composition, individual function calls, or any other internal structure.

## Integration Patterns

### OpenCode Plugin API Integration (unchanged)

The plugin integrates via `@opencode-ai/plugin`'s `tool()` factory. No changes to the API contract. The schema change (`z.string().url()` to `z.string()`) is a relaxation that does not affect the plugin framework.

### CLI Integration (comunica-sparql) -- updated

- **Source format**: Comunica CLI receives sources as positional arguments. URLs are passed as-is. File paths are converted to `file://` URLs before being passed. Comunica treats `file://` URLs as local file sources and determines the RDF format from the file extension.
- **All other CLI behavior unchanged**: Binary resolution, query file, optional flags, stderr handling.

**Contract test annotation**: The Comunica CLI's behavior with `file://` URLs is an integration contract. Comunica must correctly parse file:// URLs and detect RDF format from file extensions (.ttl, .nt, .jsonld, .rdf, .trig, .nq). This is covered by Comunica's own test suite but should be verified with at least one integration test using a real local RDF file.

### Filesystem Integration (new)

- **File existence check**: `fs.access(resolvedPath, fs.constants.F_OK)` or equivalent
- **Path resolution**: `path.resolve(context.directory, filePath)` for relative paths
- **URL conversion**: `pathToFileURL(resolvedPath)` from `node:url`

No other filesystem operations. The tool does not read file contents; Comunica does that via the file:// URL.

## Open Items Resolution

All 5 open items from the DISCUSS wave are resolved:

| Open Item                               | Resolution                                                           | ADR                                                             |
| --------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1. File path vs URL classification      | `URL.canParse()` -- Node.js >=18.17 built-in, no try-catch needed    | [ADR-003](../../adrs/ADR-003-source-classification-strategy.md) |
| 2. pathToFileURL vs manual construction | `pathToFileURL()` from `node:url` -- handles spaces, special chars   | [ADR-004](../../adrs/ADR-004-file-url-conversion.md)            |
| 3. fs.access vs fs.stat for validation  | `fs.access()` with `F_OK` -- checks existence only, no stat overhead | [ADR-005](../../adrs/ADR-005-file-validation-strategy.md)       |
| 4. Sequential vs parallel validation    | Parallel via `Promise.all` -- fail fast, simpler composition         | [ADR-006](../../adrs/ADR-006-parallel-source-validation.md)     |
| 5. Where to insert pipeline             | Between argument reception and `buildComunicaArgs` call              | See Component Architecture above                                |

## Quality Attribute Strategies

### Correctness (Priority 1)

- Source classification via `URL.canParse()` uses the WHATWG URL parser -- the same standard browsers and Node.js use. No regex edge cases.
- `pathToFileURL()` handles platform-specific path encoding (spaces, Unicode, Windows drive letters) correctly by standard library contract.
- `fs.access()` checks actual filesystem state, not cached metadata.
- File validation occurs before Comunica invocation, preventing cryptic downstream errors.

### Backwards Compatibility (Priority 2)

- URL sources pass through the pipeline unchanged: classified as URL, skipped by resolve/validate/convert.
- `wikidata_query` always provides `["https://query.wikidata.org/sparql"]` -- classified as URL, no behavior change.
- Schema relaxation (`z.string().url()` to `z.string()`) is strictly widening -- all previously valid inputs remain valid.

### Testability (Priority 3)

- Pure functions (classify, resolve, convert) testable without mocks or filesystem.
- File validation effect isolated in `_io.access` -- mockable via the existing `_io` pattern.
- Each pipeline stage independently testable with unit tests.
- End-to-end behavior testable by mocking `_io.access` and `_io.execFileAsync`.

### Maintainability (Priority 4)

- Pipeline stages are composable pure functions -- easy to add, remove, or reorder.
- `_io` pattern for effect interception is already established and understood.
- No new modules or files -- enhancement lives within existing `sparql-query.ts`.

## Architectural Enforcement

Existing enforcement applies (from query-wikidata design):

- **ESLint import rules**: `sparql-query.ts` never imports from `wikidata-query.ts`
- **TypeScript strict mode**: Catches type errors at compile time
- **No `exec` usage rule**: Prevents re-introduction of shell execution

No additional enforcement needed for this enhancement. The pure/effect boundary is enforced by the `_io` object pattern -- any new filesystem effects must be added to `_io` to be testable.

## Requirements Traceability

| Requirement                      | Component                     | Addressed By                                |
| -------------------------------- | ----------------------------- | ------------------------------------------- |
| FR-1 Accept local file paths     | sparql_query (schema)         | Schema relaxation: `.url()` removed         |
| FR-2 Convert to file:// URLs     | sparql_query (convert stage)  | `pathToFileURL()` for file paths            |
| FR-3 Pre-validate file existence | sparql_query (validate stage) | `fs.access()` before Comunica               |
| FR-4 Resolve relative paths      | sparql_query (resolve stage)  | `path.resolve(context.directory, ...)`      |
| FR-5 Support RDF formats         | sparql_query (passthrough)    | Comunica detects format from extension      |
| FR-6 Drop .url() validation      | sparql_query (schema)         | `z.string()` replaces `z.string().url()`    |
| NFR-1 No new tool                | index.ts                      | No changes to tool registration             |
| NFR-2 Backwards compatibility    | sparql_query (classify stage) | URLs pass through unchanged                 |
| NFR-3 Format detection           | Comunica CLI                  | Comunica handles format from file extension |

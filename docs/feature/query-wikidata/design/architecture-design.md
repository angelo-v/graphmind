# Architecture Design -- query-wikidata

## System Overview

Graphmind is an OpenCode plugin that provides RDF/Linked Data querying for AI assistants. The query-wikidata feature hardens the existing two-tool architecture (`sparql_query` + `wikidata_query`) with proper testing, safe command construction, and reliable temp file management.

This is a **hardening feature**, not greenfield. The architecture is established. This document defines the delta: what changes, what stays, and the boundaries for implementation.

## Architecture Style

**Modular monolith with functional composition** -- single npm package, two tool modules with clear dependency direction. No dependency inversion needed beyond what the OpenCode plugin framework already provides (the `tool()` factory is the port; the `execute` function is the adapter).

**Rationale**: Solo developer, single deployment unit (npm package), two cohesive modules. Any more structure would be over-engineering. The OpenCode plugin API is itself the architectural boundary -- it defines the contract between Graphmind and the host application.

## C4 System Context (L1)

```mermaid
C4Context
  title System Context -- Graphmind Plugin

  Person(ai, "AI Assistant", "Generates SPARQL queries to ground answers in facts")
  Person(dev, "Developer", "Asks factual questions, receives grounded answers")

  System(graphmind, "Graphmind Plugin", "Provides RDF/Linked Data querying tools for AI assistants via OpenCode plugin API")

  System_Ext(opencode, "OpenCode", "AI coding assistant platform that hosts plugins and routes tool calls")
  System_Ext(wikidata, "Wikidata SPARQL Endpoint", "Public knowledge base at query.wikidata.org/sparql")
  System_Ext(sparql_endpoints, "Other SPARQL Endpoints", "DBpedia, custom endpoints, local RDF files")
  System_Ext(comunica_cli, "Comunica CLI", "comunica-sparql binary installed via npm, executes SPARQL queries")

  Rel(dev, opencode, "Asks factual questions via")
  Rel(opencode, ai, "Routes questions to")
  Rel(ai, graphmind, "Calls tools on")
  Rel(graphmind, comunica_cli, "Executes queries through")
  Rel(comunica_cli, wikidata, "Sends SPARQL queries to")
  Rel(comunica_cli, sparql_endpoints, "Sends SPARQL queries to")
```

## C4 Container (L2)

```mermaid
C4Container
  title Container Diagram -- Graphmind Plugin

  Person(ai, "AI Assistant")

  System_Boundary(graphmind, "Graphmind Plugin") {
    Container(index, "Plugin Entry", "TypeScript", "Registers tools with OpenCode plugin API")
    Container(wikidata_query, "wikidata_query Tool", "TypeScript", "Injects Wikidata prefixes, binds endpoint, enriches errors")
    Container(sparql_query, "sparql_query Tool", "TypeScript", "Manages temp files, constructs CLI args, executes comunica-sparql")
  }

  System_Ext(opencode, "OpenCode Plugin API", "@opencode-ai/plugin")
  System_Ext(comunica, "comunica-sparql CLI", "Child process")
  System_Ext(tmpdir, "OS Temp Directory", "Temp query files")
  System_Ext(wikidata, "Wikidata Endpoint", "query.wikidata.org/sparql")

  Rel(ai, opencode, "Invokes tool via")
  Rel(opencode, index, "Loads plugin from")
  Rel(index, sparql_query, "Registers as sparql_query")
  Rel(index, wikidata_query, "Registers as wikidata_query")
  Rel(wikidata_query, sparql_query, "Delegates enriched query to")
  Rel(sparql_query, tmpdir, "Writes query file to")
  Rel(sparql_query, comunica, "Spawns with argument array via execFile")
  Rel(comunica, wikidata, "Queries")
```

## Component Architecture

### Dependency Direction

```
wikidata_query --> sparql_query --> [Node.js child_process, fs, os]
                                --> [comunica-sparql CLI binary]
```

Single direction. `sparql_query` knows nothing about `wikidata_query`. This is composition, not inheritance.

### Component Boundaries

**sparql_query** (core engine):

- Owns: temp file lifecycle, CLI argument construction, process execution, stderr handling, result extraction
- Boundary: receives structured args (query string, source URLs, options) + context; returns result string or throws categorized error
- Key change: `exec()` with shell string --> `execFile()` with argument array (see ADR-001)

**wikidata_query** (convenience wrapper):

- Owns: prefix detection/injection, endpoint binding, default timeout, error enrichment with Wikidata-specific guidance
- Boundary: receives simplified args (query string, optional overrides) + context; delegates to sparql_query.execute(); enriches errors on catch
- No changes to boundary; internal logic unchanged

**index.ts** (plugin entry):

- Owns: tool registration with OpenCode plugin API, initialization logging
- Boundary: receives PluginInput; returns Plugin hooks object with tool map
- No changes needed

### Effect Boundaries (Functional Paradigm)

The codebase follows a functional style. Effects (I/O) are concentrated at the edges:

- **File system effects**: `writeFile` (temp file creation), `unlink` (temp file cleanup) -- in `sparql_query`
- **Process effects**: `execFile` (CLI execution) -- in `sparql_query`
- **Network effects**: none directly; Comunica CLI handles network I/O

Pure logic (no effects):

- Prefix detection and injection -- in `wikidata_query`
- Argument array construction -- in `sparql_query` (after migration)
- Error categorization and message enrichment -- in `wikidata_query`
- Default parameter application -- in `wikidata_query`

The crafter may extract pure functions for testability during REFACTOR, but this is an implementation decision.

## Key Architectural Change: exec --> execFile

The single most significant change is migrating from `exec()` (shell string concatenation) to `execFile()` (argument array). See [ADR-001](../../adrs/ADR-001-execfile-migration.md) for full rationale.

**Before** (current):

- `exec(command, options)` where `command` is a concatenated string with manual quoting
- Shell interprets the command string, exposing metacharacter risks
- Arguments wrapped in double quotes (`"${value}"`) for safety -- fragile

**After** (target):

- `execFile(binary, args, options)` where `args` is a string array
- No shell involved; arguments passed directly to the process
- No quoting needed; each argument is a distinct array element

This change:

- Eliminates US-QW-06 entirely as a runtime concern (safe by construction)
- Simplifies the argument-building logic (no quoting, no string joining)
- Changes test mocking strategy (mock `execFile` instead of `exec`)
- Requires updating existing tests that assert on command string format

## Integration Patterns

### OpenCode Plugin API Integration

The plugin integrates via `@opencode-ai/plugin`'s `tool()` factory:

- Input validation: Zod schemas defined in `args` property (handled by framework)
- Execution: `execute(args, context)` async function
- Context: provides `context.directory` for binary resolution, `context.abort` for cancellation (not currently used)

No changes to the plugin API contract.

### CLI Integration (comunica-sparql)

- Binary resolution: `path.join(context.directory, 'node_modules', '.bin', 'comunica-sparql')`
- Input: SPARQL query via temp file (`-f` flag), sources as positional args, options as named flags
- Output: stdout (query results), stderr (warnings/errors)
- Error detection: stderr contains "error" (case-insensitive) in non-lenient mode

**Contract test annotation**: The Comunica CLI is an external dependency with an implicit contract (CLI flag format, stdout/stderr behavior). While not a remote API, CLI interface changes in major version bumps could break the integration. The crafter should consider integration tests that execute the real CLI binary against a known endpoint.

### External Integration: Wikidata SPARQL Endpoint

- Endpoint: `https://query.wikidata.org/sparql` (hardcoded)
- Protocol: HTTP(S) via Comunica CLI
- Rate limiting: Wikidata has query limits; 30s default timeout accommodates typical queries

**Contract test recommendation**: The Wikidata endpoint is an external service. Network-dependent acceptance tests serve as de facto contract tests. No consumer-driven contracts (e.g., Pact) needed -- Wikidata's SPARQL endpoint follows the W3C SPARQL Protocol standard.

## Technology Stack

See [technology-stack.md](./technology-stack.md) for detailed rationale.

## Quality Attribute Strategies

### Correctness (Priority 1)

- Safe command construction via `execFile` eliminates an entire class of bugs
- Temp file lifecycle with finally-block cleanup prevents resource leaks
- 28 acceptance scenarios covering all behavioral requirements

### Maintainability (Priority 2)

- Two modules with clear single-direction dependency
- Functional composition (wrapper delegates to core)
- No framework coupling beyond the plugin API boundary

### Testability (Priority 3)

- `execFile` is mockable via `vi.mock('node:child_process')`
- Pure functions (prefix injection, arg construction, error enrichment) testable without mocks
- wikidata_query tests mock sparql_query.execute (existing pattern preserved)

## Architectural Enforcement

For a TypeScript project of this size (3 source files), heavy enforcement tooling is unnecessary. Recommended lightweight checks:

- **ESLint import rules** (`eslint-plugin-import` or `@typescript-eslint`): Enforce that `sparql-query.ts` never imports from `wikidata-query.ts` (dependency direction)
- **TypeScript strict mode**: Already enabled -- catches null/undefined issues at compile time
- **No `exec` usage rule**: ESLint custom rule or `no-restricted-imports` to prevent re-introduction of `exec` from `node:child_process` after migration

## Requirements Traceability

| Requirement                | Component      | Addressed By                      |
| -------------------------- | -------------- | --------------------------------- |
| FR-1 SPARQL execution      | sparql_query   | CLI arg array + execFile          |
| FR-2 Temp file mgmt        | sparql_query   | writeFile + unlink in finally     |
| FR-3 Prefix injection      | wikidata_query | Regex detection + prepend         |
| FR-4 Endpoint binding      | wikidata_query | Hardcoded WIKIDATA_ENDPOINT       |
| FR-5 Default timeout       | wikidata_query | `httpTimeout \|\| 30000`          |
| FR-6 Parameter passthrough | wikidata_query | Direct delegation                 |
| FR-7 Error messages        | wikidata_query | catch + categorize + re-throw     |
| FR-8 Stderr handling       | sparql_query   | case-insensitive "error" check    |
| FR-9 Safe commands         | sparql_query   | execFile with arg array (ADR-001) |

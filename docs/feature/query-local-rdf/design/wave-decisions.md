# DESIGN Wave Decisions -- query-local-rdf

## Key Decisions

- [DD-1] **Source classification via URL.canParse() (ADR-003)**: Classifies each source as URL or file path using the WHATWG URL parser. No regex, no try-catch. Pure function, deterministic, standard-based. Node.js >=18.17 required (or try-catch fallback for 18.0-18.16).

- [DD-2] **File URL conversion via pathToFileURL() (ADR-004)**: Converts file paths to file:// URLs using Node.js built-in `pathToFileURL()` from `node:url`. Handles spaces, Unicode, special characters, and platform differences. No manual string concatenation, no third-party library.

- [DD-3] **File validation via fs.access(F_OK) (ADR-005)**: Checks file existence with the lightest possible system call. No stat metadata, no file descriptor management. Added to `_io` object for test interception. TOCTOU race accepted as inherent to pre-validation.

- [DD-4] **Parallel source validation via Promise.all (ADR-006)**: All sources processed concurrently. Functional composition (`sources.map(process)` + `Promise.all`). First error reported on failure. Non-deterministic error ordering accepted.

- [DD-5] **No new dependencies**: Zero additions to package.json. All functionality uses Node.js built-in modules: `node:url` (pathToFileURL), `node:fs/promises` (access), `node:path` (resolve, isAbsolute). Follows precedent from query-wikidata (DD-2).

- [DD-6] **No new modules or files**: Enhancement lives within existing `sparql-query.ts`. No new source files created. The source-processing pipeline adds 4-5 pure functions and 1 effectful function to the existing module. Module extraction is the crafter's prerogative during REFACTOR.

- [DD-7] **Pipeline insertion point**: Source processing inserts between argument reception and `buildComunicaArgs()` call. Raw sources from args are classified, resolved, validated, and converted to URLs. Processed sources (all URLs) replace raw sources in the `buildComunicaArgs` call.

- [DD-8] **context.directory for path resolution**: Relative file paths resolve against `context.directory` (OpenCode project root), not `process.cwd()`. No MCP consideration -- the feature uses `context.directory` directly. MCP migration deferred to a future feature.

- [DD-9] **Discriminated union for classified sources**: FP types-first design. Sources are classified into a tagged union (`UrlSource | FilePathSource`) with a discriminant field. Enables exhaustive pattern matching and prevents passing raw file paths to `buildComunicaArgs`.

- [DD-10] **_io pattern extended**: New `access` effect added to the existing `_io` object alongside `execFileAsync`, `writeFile`, and `unlink`. Same interception pattern for tests: override `_io.access` in `beforeEach`, restore in `afterEach`.

## Traces to DISCUSS

| DISCUSS Decision/Open Item | DESIGN Resolution |
|---------------------------|-------------------|
| DW-1 Enhance sparql_query, not new tool | Preserved: enhancement within `sparql-query.ts` |
| DW-2 Explicit file path in sources | Preserved: AI passes file paths directly in sources array |
| DW-3 Drop .url() Zod validation | Preserved: `z.string().url()` becomes `z.string()` |
| DW-4 Pre-validate file existence | Preserved: `fs.access(F_OK)` before Comunica (ADR-005) |
| DW-5 Resolve against context.directory | Preserved: `path.resolve(context.directory, filePath)` (DD-8) |
| DW-6 Convert to file:// internally | Preserved: `pathToFileURL()` from `node:url` (ADR-004) |
| DW-7 Support all common RDF formats | Preserved: no extension validation; Comunica handles format detection |
| DW-8 All use cases in scope | Preserved: architecture is use-case-agnostic |
| DW-9 No JTBD needed | Preserved: no change |
| DW-10 Five stories, two releases | Preserved: architecture supports both releases |
| Open Item 1: Classification strategy | Resolved: `URL.canParse()` (ADR-003) |
| Open Item 2: pathToFileURL vs manual | Resolved: `pathToFileURL()` (ADR-004) |
| Open Item 3: fs.access vs fs.stat | Resolved: `fs.access(F_OK)` (ADR-005) |
| Open Item 4: Sequential vs parallel | Resolved: Parallel via `Promise.all` (ADR-006) |
| Open Item 5: Pipeline insertion point | Resolved: Between arg reception and buildComunicaArgs (DD-7) |

## Upstream Changes (DISCUSS to DESIGN)

### Tool Description Update

The `sparql_query` tool description should be updated to mention local file paths alongside URLs. The current description says "Can query multiple sources simultaneously including SPARQL endpoints, Triple Pattern Fragments servers, RDF files, and more." This already implies file support, but the description should explicitly mention "local RDF files" and give an example of a file path in the sources parameter.

The acceptance-designer (DISTILL wave) should update the tool description text. The architecture does not prescribe the exact wording.

### Sources Parameter Description Update

The sources parameter description currently says "One or more URLs to query over." This should be updated to reflect that file paths are also accepted: "One or more sources to query over (URLs or local file paths)."

See `docs/feature/query-local-rdf/design/upstream-changes.md` for details.

## Constraints Carried Forward to DELIVER

- Enhancement within existing `sparql-query.ts` (no new modules)
- `_io` pattern for all effects (existing pattern extended)
- CLI binary at `{context.directory}/node_modules/.bin/comunica-sparql`
- Vitest as test runner
- TypeScript strict mode
- FP paradigm: pure core / effect shell
- No new dependencies
- Backwards compatibility with all URL sources

## Handoff Notes for Acceptance Designer

1. **18 scenarios from DISCUSS are the behavioral spec.** Architecture adds no new scenarios.
2. **Tool description and sources description need updating** (see upstream-changes.md). The acceptance-designer should update the tool schema descriptions to mention file paths.
3. **Test structure**: All pipeline pure functions (classify, resolve, convert) are testable without mocks. File validation tests mock `_io.access`. End-to-end tests mock both `_io.access` and `_io.execFileAsync`.
4. **wikidata_query is unaffected.** No wikidata_query tests need changes.
5. **Error message format**: File-not-found errors follow the pattern "SPARQL query failed: File not found: {resolved path}". The "File not found" substring is specified in AC-03-1.

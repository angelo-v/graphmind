# DISCUSS Decisions -- query-local-rdf

## Key Decisions

- [DW-1] Enhance sparql_query, not a new tool: The feature modifies the existing `sparql_query` tool to accept local file paths alongside URLs. No new tool (turtle_query or similar) is created. This keeps the tool surface minimal and avoids duplicating the execution pipeline.
- [DW-2] Explicit file path in sources parameter: The AI passes the file path directly in the `sources` parameter. No file discovery, glob patterns, or directory scanning. The AI knows which file to query.
- [DW-3] Drop .url() Zod validation entirely: The `sources` schema changes from `z.string().url()` to `z.string()`. Simpler than adding a custom union validator. Comunica and file validation catch invalid inputs downstream.
- [DW-4] Pre-validate file existence before Comunica: Check files exist on disk before invoking Comunica CLI. This provides clear "File not found" errors instantly instead of waiting for Comunica to fail with a cryptic error. Fast fail, clear message.
- [DW-5] Resolve relative paths against context.directory: The AI should use short paths like `knowledge/project.ttl` instead of constructing absolute paths. Resolution uses `context.directory` (project directory from OpenCode runtime), not `process.cwd()`.
- [DW-6] Convert file paths to file:// URLs internally: Comunica requires file:// URLs. The tool handles the conversion transparently. The AI never needs to know about the file:// protocol.
- [DW-7] Support all common RDF formats: Not just Turtle. Support .ttl, .nt, .jsonld, .rdf, .trig, .nq -- all formats Comunica can handle. No extension validation; Comunica determines format from extension.
- [DW-8] All use cases in scope: Project knowledge, personal knowledge base, imported datasets, memory recall. The tool makes no distinction; it queries whatever RDF file the AI points to.
- [DW-9] No JTBD analysis needed: Using DISCOVER wave's OPP-2b job story directly. Clear motivation, no competing jobs for this scope.
- [DW-10] Five stories across two releases: Walking skeleton (accept paths + resolve + validate + convert) delivers end-to-end local file query. Release 2 (mixed sources) adds federated query capability.

## Traces to DISCOVER

| DISCUSS Artifact | DISCOVER Source |
|-----------------|----------------|
| Job story | OPP-2b: Ground responses in project-specific facts |
| D2 (hide RDF complexity) | File path to file:// URL conversion (US-LR-04) |
| D3 (local file storage, no server) | Entire feature scope |
| Lean Canvas: "Local file storage (Turtle/N-Triples)" | Supported formats (.ttl, .nt, .jsonld, .rdf, .trig, .nq) |

## Constraints Carried Forward

- Must enhance existing sparql_query tool (not create a new tool)
- File paths and URLs coexist in the same sources parameter
- Relative path resolution uses context.directory (not process.cwd())
- File existence validated before Comunica invocation
- wikidata_query is unaffected (always provides URL sources)
- Backwards compatibility with all existing URL-based queries

## Open Items for DESIGN Wave

1. How should file path vs. URL classification work? Options: URL.canParse(), regex for scheme prefix, try-catch URL constructor.
2. Should pathToFileURL() from `node:url` be used, or manual `file://` string construction?
3. Should file validation use `fs.access()` or `fs.stat()`?
4. Should sources be processed sequentially or in parallel for validation?
5. Where in the existing sparql_query execute function should the source processing logic be inserted?

## Handoff Readiness

- DoR: All 5 stories PASS all 9 criteria
- Story count: 5 (within right-size threshold of <=10)
- Bounded contexts: 1 (sparql_query only)
- Estimated total effort: 2.5 days
- Walking skeleton identified: US-LR-01 + US-LR-02 + US-LR-03 + US-LR-04

# DISCUSS Decisions -- fix-binary-resolution

## Key Decisions

- [DW-1] Bug fix, not feature: This is a targeted fix for broken binary resolution. The scope is intentionally minimal -- fix the bug, guard against regressions, ship a patch release.
- [DW-2] Binary resolution relative to plugin, not context.directory: The core fix changes binary path resolution from `join(context.directory, "node_modules", ".bin", "comunica-sparql-file")` to a mechanism that resolves relative to the plugin's own installation directory.
- [DW-3] Resolution mechanism is a DESIGN decision: Whether to use `import.meta.url`, `__dirname` equivalent, `require.resolve`, or another Node.js mechanism is deferred to the DESIGN wave. The DISCUSS wave specifies the behavior (resolve from plugin install dir), not the implementation.
- [DW-4] Source resolution unchanged: `context.directory` continues to be used for resolving local RDF file paths in the `sources` parameter. Only the binary path changes.
- [DW-5] CWD in execFile unchanged: The `cwd` option passed to `execFile` may continue using `context.directory`. Comunica should run in the user's project directory for relative path resolution within SPARQL queries.
- [DW-6] Three stories, single release: US-BR-01 (core fix), US-BR-02 (error clarity), US-BR-03 (regression guard). All shipped together as a patch release (v0.1.1).
- [DW-7] No JTBD analysis: Clear bug with clear fix. User motivation is obvious -- the plugin must work when installed from npm.
- [DW-8] Lightweight discovery: Happy path focus. The journey maps the install-configure-query flow to identify exactly where the bug breaks the experience.
- [DW-9] Existing test expectations will change: The test `should construct comunica-sparql binary path under node_modules/.bin` (sparql-query.spec.ts line 269-274) expects the binary at `/test/project/node_modules/.bin/comunica-sparql-file`. After the fix, this expectation must change to reflect the plugin's install directory.
- [DW-10] ESM constraint: The project uses ESM (`"type": "module"`), so `__dirname` is not directly available. The resolution mechanism must account for this.

## Traces to DISCOVER

| DISCUSS Artifact | DISCOVER Source |
|-----------------|----------------|
| Binary resolution fix | Lean Canvas: Channels = "npm registry (OpenCode plugin installation)" -- primary channel is broken |
| Plugin must work out of the box | D6: Conditional go for experimentation -- cannot experiment if plugin does not work |
| Minimal scope | Solo maintainer constraint -- cannot afford scope creep on a bug fix |

## Constraints Carried Forward

- Must work in ESM context ("type": "module")
- Must work with Node.js >= 18.0.0
- No new npm dependencies
- Public tool API unchanged
- Single file change (sparql-query.ts lines 170-175)
- wikidata_query is unaffected (delegates to sparql_query)

## Open Items for DESIGN Wave

1. Which Node.js mechanism to use for module-relative path resolution? Options: `import.meta.url` + `fileURLToPath` + path manipulation, `require.resolve("@comunica/query-sparql-file/...")`, or `createRequire(import.meta.url)`.
2. Should the binary path be resolved once at module load time (constant) or on each invocation?
3. How to make the binary path testable (injectable via `_io` object or similar)?
4. Should the existing `_io` pattern be extended to include a `resolveBinaryPath` function for test injection?

## Handoff Readiness

- DoR: All 3 stories PASS all 9 criteria
- Story count: 3 (well within right-size threshold of <=10)
- Bounded contexts: 1 (sparql_query only)
- Estimated total effort: 2 days
- Walking skeleton: US-BR-01 + US-BR-02 + US-BR-03 (all stories form the walking skeleton)

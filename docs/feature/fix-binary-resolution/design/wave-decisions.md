# DESIGN Decisions -- fix-binary-resolution

## Key Decisions

- [DW-D1] Resolution mechanism: `import.meta.url` + `fileURLToPath` + `dirname` + path traversal. Chosen over `createRequire` (over-engineered for direct dependency case) and `process.argv` (wrong abstraction). See ADR-007.
- [DW-D2] Resolution timing: module load time (constant). The binary path does not change during the plugin's lifetime. Resolving once avoids per-invocation overhead and simplifies the mental model.
- [DW-D3] Testability via `_io.resolveBinaryPath`: Extend the existing `_io` effect boundary with a `resolveBinaryPath` function. Follows the established pattern. See ADR-008.
- [DW-D4] No new dependencies confirmed: `fileURLToPath` from `node:url` and `dirname` from `node:path` are both already partially imported. Only the import statements need updating.
- [DW-D5] Single file change confirmed: All changes are in `src/sparql-query.ts`. No changes to `wikidata-query.ts`, `index.ts`, or any other file (beyond test updates).
- [DW-D6] Path traversal depth: one level up (`..`) from the module directory to reach the package root. Works for both `src/sparql-query.ts` (dev) and `dist/sparql-query.js` (published). Known limitation: would break if output directory gains depth (e.g., `dist/esm/`).
- [DW-D7] Hoisting edge case accepted: The simple path traversal does not handle npm hoisting. Accepted risk because `@comunica/query-sparql-file` is a direct (non-peer) dependency. Upgrade path to `createRequire` is documented in ADR-007 if hoisting becomes an issue.
- [DW-D8] Paradigm: functional (unchanged, per CLAUDE.md). No OOP patterns introduced.

## Traces to DISCUSS

| DESIGN Decision | DISCUSS Source |
|---|---|
| DW-D1 (import.meta.url) | DW-3: Resolution mechanism is a DESIGN decision |
| DW-D2 (module load time) | DW-3: Deferred to DESIGN |
| DW-D3 (_io.resolveBinaryPath) | DW-3: Open item #3 and #4 about _io extension |
| DW-D4 (no new deps) | NFR-1: No new dependencies |
| DW-D5 (single file) | Constraint: Single file change (sparql-query.ts) |
| DW-D6 (path depth) | DW-2: Binary relative to plugin, not context.directory |
| DW-D7 (hoisting accepted) | DW-2: Must work in local dev AND npm install |
| DW-D8 (FP paradigm) | CLAUDE.md: functional programming paradigm |

## Constraints Carried Forward

- All DISCUSS constraints remain valid (ESM, Node >= 18, no new deps, public API unchanged)
- `cwd` in `execFile` remains `context.directory` (DW-5 from DISCUSS)
- Source resolution unchanged (DW-4 from DISCUSS)

## Open Items Resolved

All 4 open items from DISCUSS wave are resolved:

1. **Which mechanism?** -- `import.meta.url` + `fileURLToPath` + `dirname` (DW-D1)
2. **Resolve once or per-invocation?** -- Once at module load time (DW-D2)
3. **How to make testable?** -- `_io.resolveBinaryPath` (DW-D3)
4. **Extend _io pattern?** -- Yes, with `resolveBinaryPath` function (DW-D3)

## Handoff to DISTILL

Architecture is ready for acceptance-designer:
- Architecture document: `docs/feature/fix-binary-resolution/design/architecture.md`
- ADR-007: `docs/adrs/ADR-007-binary-resolution-mechanism.md`
- ADR-008: `docs/adrs/ADR-008-binary-path-testability.md`
- 7 UAT scenarios from DISCUSS remain valid
- Test expectation change: binary path must NOT contain `context.directory`
- New testability seam: `_io.resolveBinaryPath`

### Platform Architect Annotation

No new external integrations. The Comunica CLI is a bundled npm dependency, not an external service. No contract testing annotation needed.

### Development Paradigm

Functional programming (as set in CLAUDE.md). The `_io` object is a plain object with function properties (not a class). The `resolveBinaryPath` addition is a function value, consistent with this paradigm.

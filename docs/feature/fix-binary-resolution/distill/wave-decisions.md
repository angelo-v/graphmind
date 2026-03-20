# DISTILL Decisions -- fix-binary-resolution

## Key Decisions

- [DW-S1] Placement: Tests placed in `tests/acceptance/query-local-rdf/` alongside existing acceptance tests, following the established directory pattern. Not in a separate `tests/regression/` directory.
- [DW-S2] Existing bug test unaffected: `bug-wrong-binary.feature` tests a different bug (wrong binary name). `bug-binary-resolution.feature` tests binary path resolution. Both coexist.
- [DW-S3] Walking skeleton reuses existing steps: The walking skeleton scenario reuses `Given the project directory is the repository root`, `Given the Graphmind plugin is configured`, and other shared steps. Only binary-resolution-specific steps are new.
- [DW-S4] Mock strategy for path verification: Scenarios that assert binary path content use `@mock-remote` to capture the binary path via `capturedExecFileCalls` without making network calls. Missing-binary scenarios configure `_io.resolveBinaryPath` to return a non-existent path.
- [DW-S5] Hooks update needed during DELIVER: The existing hooks in `query-local-rdf/steps/support/hooks.ts` work around the binary resolution bug by resolving binary from `PROJECT_ROOT`. After the fix, the hooks should be simplified to use `_io.resolveBinaryPath` (or removed if the production code resolves correctly).
- [DW-S6] No separate wikidata test file: The Wikidata missing-binary scenario is in the same feature file because it tests the same bug (binary resolution) through the delegation path. The wikidata_query driving port is exercised via a new When step in `binary_resolution_steps.ts`.
- [DW-S7] 9 scenarios total: Lean scope appropriate for a targeted bug fix. 1 walking skeleton + 2 happy path + 4 error path + 2 boundary = 44% error coverage.

## Traces to DESIGN

| DISTILL Decision | DESIGN Source |
|---|---|
| DW-S4 (mock for path verification) | DW-D3: `_io.resolveBinaryPath` testability seam |
| DW-S5 (hooks update) | DW-D1: `import.meta.url` mechanism changes binary path |
| DW-S7 (scenario count) | Architecture: single file change, 3 stories |

## Handoff to DELIVER

The software-crafter should:

1. Start with the walking skeleton (already passing) as the outer loop anchor
2. Enable scenario 2 ("Binary resolved from plugin installation directory") -- this is the core fix
3. Implement `_io.resolveBinaryPath` using `import.meta.url` + `fileURLToPath` + `dirname` (per ADR-007)
4. Update the hooks to remove the binary path workaround (the hooks currently manually resolve from PROJECT_ROOT)
5. Enable remaining scenarios one at a time, implementing as needed
6. Update existing unit test expectations for binary path (sparql-query.spec.ts line 269-274)

## Upstream Issues

None. All prior wave artifacts are complete and consistent. The 7 UAT scenarios from DISCUSS have been consolidated into 9 acceptance scenarios that cover the same ground with better test infrastructure alignment.

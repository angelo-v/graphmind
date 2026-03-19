# DISTILL Decisions -- query-local-rdf

## Key Decisions

- [DT-1] **Walking skeleton spans all 4 Release 1 stories**: US-LR-01 (accept paths) + US-LR-02 (resolve) + US-LR-03 (validate) + US-LR-04 (convert). These 4 stories form one indivisible pipeline -- splitting them across milestones would create untestable intermediate states. This matches the DISCUSS story map's Release 1.

- [DT-2] **18 walking skeleton scenarios, 4 milestone scenarios**: The walking skeleton covers the full source-processing pipeline. All milestone 2 scenarios are @skip for one-at-a-time implementation.

- [DT-3] **22 total scenarios (41% error/edge paths)**: Meets the 40% error path target. Error coverage includes missing file detection, file-not-found error messages, Comunica invocation prevention, and mixed-source failure modes.

- [DT-4] **1 @property-tagged scenario**: M2-04 (source order preserved regardless of source types). This signals the software crafter to implement with property-based testing generating random source orderings.

- [DT-5] **Cucumber with TypeScript for acceptance tests**: Consistent with query-wikidata. Step definitions use Vitest assertions (`expect` from vitest). Feature files organized by milestone.

- [DT-6] **Mock strategy: _io effects only**: Acceptance tests mock `_io.access`, `_io.execFileAsync`, `_io.writeFile`, and `_io.unlink`. All internal logic (classification, resolution, conversion, argument construction) runs for real. This matches the query-wikidata mock strategy extended with `_io.access`.

- [DT-7] **File existence simulation via Set**: The World class maintains an `existingFiles: Set<string>` of registered paths. The mock `_io.access` resolves for registered paths and rejects with ENOENT for unregistered ones. This is simpler and more explicit than filesystem mocks.

- [DT-8] **Three-layer abstraction maintained**: Feature files use pure business language. Step definitions translate to driving port calls. The World class manages mock infrastructure.

- [DT-9] **Tool description updates deferred to crafter**: Two documentation-only upstream changes from DESIGN (tool description + sources parameter description) are noted in upstream-issues.md but do not affect acceptance tests.

## Test Coverage Summary

- Total scenarios: 22
- Walking skeleton scenarios: 18 (all enabled)
- Milestone features: milestone-2-mixed-sources (4 scenarios, @skip)
- Test framework: Cucumber (TypeScript, @cucumber/cucumber)
- Integration approach: Mocks for external only (real internal, mocked _io effects)

## Constraints Established

- All acceptance tests drive `sparqlQuery.execute(args, context)` -- no internal function testing
- File existence simulated via `existingFiles` Set in World class
- CLI execution simulated via captured `execFile` calls
- No real filesystem or Comunica invocations in acceptance tests
- Walking skeleton must pass before any @skip scenario is enabled

## Upstream Issues

- Tool description text should mention local file paths (deferred to crafter, documentation only)
- Sources parameter description should mention file paths alongside URLs (deferred to crafter, documentation only)
- No contradictions between DISCUSS ACs and DESIGN decisions

## Handoff Notes for Software Crafter

1. **Start with walking skeleton**: All 18 scenarios in `walking-skeleton.feature` are enabled. Start with WS-01 (end-to-end Turtle file query) which establishes the full pipeline and mock infrastructure.
2. **Mock wiring via hooks**: The `hooks.ts` file wires `_io.access`, `_io.execFileAsync`, `_io.writeFile`, and `_io.unlink` before each scenario. The `world.ts` provides the `existingFiles` Set and captured call arrays.
3. **Implementation sequence**: After all 18 walking skeleton scenarios pass, enable one @skip scenario at a time from `milestone-2-mixed-sources.feature`.
4. **Property test**: M2-04 is tagged `@property`. Implement with fast-check or similar library generating random source orderings.
5. **Tool description update**: Update the `sparql_query` tool description and sources parameter description to mention local file paths (see upstream-issues.md).

# DISTILL Decisions -- query-local-rdf

## Key Decisions

- [DT-1] **Walking skeleton spans all 4 Release 1 stories**: US-LR-01 (accept paths) + US-LR-02 (resolve) + US-LR-03 (validate) + US-LR-04 (convert). These 4 stories form one indivisible pipeline -- splitting them across milestones would create untestable intermediate states. This matches the DISCUSS story map's Release 1.

- [DT-2] **18 walking skeleton scenarios, 4 milestone scenarios**: The walking skeleton covers the full source-processing pipeline. All milestone 2 scenarios are @skip for one-at-a-time implementation.

- [DT-3] **22 total scenarios (41% error/edge paths)**: Meets the 40% error path target. Error coverage includes missing file detection, file-not-found error messages, Comunica invocation prevention, and mixed-source failure modes.

- [DT-4] **1 @property-tagged scenario**: M2-04 (source order preserved regardless of source types). This signals the software crafter to implement with property-based testing generating random source orderings.

- [DT-5] **Cucumber with TypeScript for acceptance tests**: Consistent with query-wikidata. Step definitions use Vitest assertions (`expect` from vitest). Feature files organized by milestone.

- [DT-6] **Real execution for local-file scenarios**: Local-file scenarios use real fixture files, real `fs.access`, real `writeFile`/`unlink` (temp query files), and real Comunica execution via `comunica-sparql-file`. Only remote/URL scenarios mock `_io.execFileAsync` (tagged `@mock-remote`). This replaces the previous all-mock strategy.

- [DT-7] **Binary swap: comunica-sparql to comunica-sparql-file**: The production code uses `comunica-sparql` which cannot dereference `file://` URLs. The test hooks swap the binary to `comunica-sparql-file` (from `@comunica/query-sparql-file` devDependency) for local-file scenarios. This is a minimal test infrastructure seam that enables real SPARQL execution over local RDF files.

- [DT-8] **Three-layer abstraction maintained**: Feature files use pure business language. Step definitions translate to driving port calls. The World class manages test infrastructure.

- [DT-9] **Tool description updates deferred to crafter**: Two documentation-only upstream changes from DESIGN (tool description + sources parameter description) are noted in upstream-issues.md but do not affect acceptance tests.

- [DT-10] **@mock-remote tag for scenario categorization**: Scenarios involving remote URLs are tagged `@mock-remote`. A dedicated Before hook enables mock mode for these scenarios. All other scenarios run with real execution.

## Test Coverage Summary

- Total scenarios: 22
- Walking skeleton scenarios: 18 (all enabled)
- Milestone features: milestone-2-mixed-sources (4 scenarios)
- Test framework: Cucumber (TypeScript, @cucumber/cucumber)
- Integration approach: Real execution for local files, mocked execFile for remote URLs only

### Scenario Categories

| Category | Tag | _io strategy | Scenarios |
|----------|-----|-------------|-----------|
| Local-file (real execution) | (none) | All real, binary swap to comunica-sparql-file | WS-01..03, WS-05, WS-07..10, WS-12, WS-16, WS-17, M2-02 |
| Missing-file (real access) | (none) | Real access fails naturally, no Comunica | WS-11, WS-13, WS-15, M2-03 |
| URL-only (mock remote) | @mock-remote | Mock execFileAsync | WS-04, WS-14, WS-18 |
| Mixed sources (mock remote) | @mock-remote | Real access + mock execFileAsync | M2-01, M2-04 |
| Schema validation | (none) | No execution | WS-06 |

## Constraints Established

- All acceptance tests drive `sparqlQuery.execute(args, context)` -- no internal function testing
- Real fixture files under `tests/acceptance/query-local-rdf/fixtures/`
- Real Comunica execution for local-file scenarios (via comunica-sparql-file binary swap)
- `@mock-remote` tag controls which scenarios mock `_io.execFileAsync`
- `_io.access`, `_io.writeFile`, `_io.unlink` always run for real

## Upstream Issues

- Tool description text should mention local file paths (deferred to crafter, documentation only)
- Sources parameter description should mention file paths alongside URLs (deferred to crafter, documentation only)
- Production code uses `comunica-sparql` which cannot handle `file://` URLs -- may need migration to `comunica-sparql-file` or a runtime binary selection strategy
- No contradictions between DISCUSS ACs and DESIGN decisions

## Handoff Notes for Software Crafter

1. **All 22 scenarios pass**: Both walking skeleton and milestone 2 scenarios pass with real Comunica execution for local files.
2. **Fixture files**: Real RDF fixture files live in `tests/acceptance/query-local-rdf/fixtures/knowledge/`. These are parsed by Comunica during test execution.
3. **Binary swap**: The test hooks swap `comunica-sparql` to `comunica-sparql-file` for local-file scenarios. The devDependency `@comunica/query-sparql-file` must be installed.
4. **@mock-remote tag**: Scenarios tagged `@mock-remote` mock `_io.execFileAsync` to avoid network calls. All other _io effects run for real.
5. **Property test**: M2-04 is tagged `@property`. Implement with fast-check or similar library generating random source orderings.
6. **Tool description update**: Update the `sparql_query` tool description and sources parameter description to mention local file paths (see upstream-issues.md).

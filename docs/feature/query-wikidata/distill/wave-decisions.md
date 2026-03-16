# DISTILL Wave Decisions -- query-wikidata

## Key Decisions

- [DT-1] **Walking skeleton spans 3 stories**: US-QW-01 (core execution) + US-QW-03 (prefix injection) + US-QW-05 (error guidance). This matches the DISCUSS story map's Release 1 and answers "can the AI get a grounded answer from Wikidata?"

- [DT-2] **5 walking skeleton scenarios, 25 focused scenarios**: The walking skeleton is deliberately minimal -- one happy path per story plus three error variants. All other scenarios are @skip for one-at-a-time implementation.

- [DT-3] **30 total scenarios (43% error/edge paths)**: Exceeds the 40% error path target. Error coverage includes timeout guidance, syntax guidance, general errors, stderr handling (3 modes), error cause preservation, and cleanup failure masking prevention.

- [DT-4] **2 @property-tagged scenarios**: M2-17 (argument isolation for any input combination) and M3-07 (prefix injection all-or-nothing for any PREFIX variant). These signal the software crafter to implement with property-based testing rather than single-example assertions.

- [DT-5] **AC-06 reframed per DD-6**: All 4 AC-06 scenarios use "passed as a distinct process argument" instead of "wrapped in quotes." See `upstream-issues.md` for full mapping. Behavioral intent preserved; verification method updated.

- [DT-6] **Cucumber with TypeScript for acceptance tests**: Chosen as specified in configuration. Step definitions use Vitest assertions (`expect` from vitest). Feature files organized by milestone, matching the story map's release slicing.

- [DT-7] **Mock strategy: execFile only**: Acceptance tests mock `execFile` (child_process) to simulate CLI responses. All internal logic (prefix injection, argument construction, error categorization, temp file handling) runs for real. `wikidata_query` tests exercise the full delegation chain through `sparql_query`.

- [DT-8] **Three-layer abstraction maintained**: Feature files use pure business language (no technical terms). Step definitions translate to driving port calls. The World class manages mock infrastructure. No Gherkin step mentions execFile, arrays, mocks, or file system operations.

## Traces to DESIGN

| DESIGN Decision | DISTILL Resolution |
|----------------|-------------------|
| DD-1 exec -> execFile (ADR-001) | Reflected in AC-06 reframing and mock strategy |
| DD-4 Test infra is main cost | Acknowledged: World class + mock wiring is substantial |
| DD-6 AC-06 reframing | Completed in upstream-issues.md and feature files |
| DD-7 Functional paradigm | Step definitions import production modules, no class instantiation |

## Handoff Notes for Software Crafter

1. **Start with walking skeleton**: Enable WS-01 through WS-05 first. All are in `walking-skeleton.feature` without @skip tags.
2. **Mock wiring needed**: The World class provides mock stubs but the actual `vi.mock` wiring for `node:child_process` and `node:fs/promises` must be configured in a Cucumber support hook (before each scenario).
3. **Implementation sequence**: After walking skeleton passes, work through `milestone-2-hardening.feature` scenarios one at a time (remove @skip, implement, commit). Then `milestone-3-polish.feature`.
4. **Property tests**: M2-17 and M3-07 are tagged `@property`. Implement these with fast-check or similar property-based testing library generating random valid inputs.
5. **The execFile migration is the main production code change**: The test infrastructure rewrite (mocking execFile instead of exec) is a larger effort than the production code change itself.

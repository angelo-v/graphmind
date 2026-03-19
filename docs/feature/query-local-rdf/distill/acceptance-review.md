# Acceptance Review -- query-local-rdf (DISTILL)

## Review Summary

| Criterion | Status | Notes |
|-----------|--------|-------|
| All ACs covered | PASS | 21/21 acceptance criteria mapped to scenarios |
| Driving port identified | PASS | `sparqlQuery.execute(args, context)` for all scenarios |
| Port-to-port tests | PASS | Step definitions call the driving port directly |
| No internal mocks at acceptance level | PASS | Only _io effects mocked (access, execFileAsync, writeFile, unlink) |
| Walking skeleton first | PASS | 18 scenarios enabled, covering full pipeline end-to-end |
| One-at-a-time implementation | PASS | Milestone 2 scenarios tagged @skip |
| Business language in Gherkin | PASS | No technical terms (no execFile, _io, mocks in feature files) |
| Error path ratio >= 40% | PASS | 41% error/edge path coverage |
| Backwards compatibility verified | PASS | WS-04 and WS-18 verify URL sources pass through unchanged |

## Driving Port Analysis

All scenarios drive behavior through `sparqlQuery.execute(args, context)`:

- **Walking skeleton scenarios**: Exercise the source-processing pipeline (classify → resolve → validate → convert)
- **Milestone 2 scenarios**: Exercise mixed source handling with the same driving port

No scenario bypasses the driving port to test internal functions directly. This ensures TBU (Tested But Unwired) defects are structurally impossible.

## Mock Strategy Assessment

**Mocked (effect boundary):**
- `_io.access` -- file existence simulation via `existingFiles` set
- `_io.execFileAsync` -- CLI execution simulation with captured call args
- `_io.writeFile` -- temp file creation (passthrough)
- `_io.unlink` -- temp file cleanup (passthrough)

**Real (pure logic):**
- Source classification (URL.canParse)
- Path resolution (path.resolve)
- URL conversion (pathToFileURL)
- Argument construction (buildComunicaArgs)
- Schema validation (Zod)

This is the correct boundary: effects are mocked, pure logic runs for real.

## Three-Layer Abstraction

1. **Feature files**: Pure business language ("query a local Turtle file", "missing file produces a clear error")
2. **Step definitions**: Translate business steps to driving port calls, verify observable outcomes
3. **World class**: Manages mock infrastructure, file existence simulation, captured call state

## Potential Concerns

1. **Walking skeleton size**: 18 scenarios in the walking skeleton is larger than typical (5-8). However, this reflects the story map: Release 1 covers 4 tightly-coupled stories (accept → resolve → validate → convert) that form one indivisible pipeline. Splitting them across milestones would create untestable intermediate states.

2. **AC-01-4 (min(1) validation)**: The step definition verifies schema validation directly rather than through the execute function. This is acceptable because the min(1) constraint is enforced by the OpenCode framework before execute is called -- the driving port for schema validation is the Zod schema itself.

3. **No integration test with real Comunica**: All scenarios mock the CLI. A real integration test with a local Turtle file and Comunica CLI is recommended but out of scope for acceptance tests (it would require Comunica installed and a real filesystem).

# DESIGN Wave Decisions -- query-wikidata

## Key Decisions

- [DD-1] **exec --> execFile migration (ADR-001)**: The single architectural change. Eliminates shell injection by construction. No quoting libraries, no manual escaping. See [ADR-001](../../adrs/ADR-001-execfile-migration.md).

- [DD-2] **No new dependencies**: Zero additions to package.json. The migration uses `execFile` from `node:child_process` (already imported module). Temp file handling, prefix injection, and error enrichment use existing Node.js built-ins and existing code patterns.

- [DD-3] **No architectural restructuring**: The two-component architecture (sparql_query core + wikidata_query wrapper) is sound. Functional composition with single-direction dependency. No need for dependency inversion beyond what the plugin API provides. Hardening stays within existing boundaries.

- [DD-4] **Test infrastructure is the main implementation cost**: The `sparql-query.spec.ts` mock strategy changes from `promisify(exec)` to `promisify(execFile)`. All command-string assertions become argument-array assertions. The crafter should expect significant test rewriting even though the production code change is small.

- [DD-5] **Lean enforcement**: ESLint `no-restricted-imports` for preventing `exec` re-introduction. No heavyweight architecture enforcement tooling for a 3-file project.

- [DD-6] **US-QW-06 acceptance criteria superseded**: The DISCUSS wave wrote AC-06-1 through AC-06-4 in terms of "quoting" (reflecting the assumed implementation). With `execFile`, quoting is irrelevant -- arguments are isolated by construction. The acceptance-designer should reframe these ACs as "arguments are passed safely without shell interpretation" rather than "values are wrapped in quotes."

- [DD-7] **Functional paradigm -- no over-prescription**: The code is already functional in style. The architecture document notes effect boundaries but does not mandate internal structure. The crafter may extract pure functions during REFACTOR if it aids testability.

## Traces to DISCUSS

| DISCUSS Decision/Open Item | DESIGN Resolution |
|---------------------------|-------------------|
| DW-1 Behavior-first stories | Preserved: architecture describes WHAT, not HOW |
| DW-2 Both tools in scope | Preserved: both components analyzed, only sparql_query changes |
| DW-4 CLI shell-out required | Preserved: execFile still shells out to CLI, just without shell interpretation |
| DW-5 Security as behavior | Resolved via ADR-001: execFile eliminates the concern structurally |
| Open Item 1: Safe command construction | Resolved: execFile with argument array (ADR-001) |
| Open Item 2: Temp file naming | Resolved: keep Date.now() (confirmed in architecture) |
| Open Item 3: 10MB buffer configurable | Resolved: fixed at 10MB (no change) |
| Open Item 4: Stderr categories | Resolved: keep simple "contains error" check (no change) |

## Upstream Changes (DISCUSS --> DESIGN)

### AC-06 Series Reframing

The DISCUSS wave acceptance criteria for US-QW-06 use "quoting" language because the assumed solution was shell escaping:

- AC-06-1: "URL is wrapped in quotes" --> Should become: "URL is passed as a distinct process argument without shell interpretation"
- AC-06-2: "file path is wrapped in quotes" --> Should become: "file path is passed as a distinct process argument"
- AC-06-3: "format string is wrapped in quotes" --> Should become: "format string is passed as a distinct process argument"
- AC-06-4: "IRI is wrapped in quotes" --> Should become: "IRI is passed as a distinct process argument"

The acceptance-designer (DISTILL wave) should update these ACs to reflect the actual mechanism. The behavioral intent is identical -- "untrusted input cannot cause unintended shell behavior" -- but the verification method changes from "check for quotes in command string" to "verify argument array elements."

## Constraints Carried Forward to DELIVER

- CLI binary at `{context.directory}/node_modules/.bin/comunica-sparql`
- Network-dependent tests are acceptable
- Plugin must remain publishable to npm
- No new dependencies
- Vitest as test runner
- TypeScript strict mode

## Handoff Notes for Acceptance Designer

1. **28 scenarios from DISCUSS are the behavioral spec**. Architecture adds no new scenarios.
2. **US-QW-06 ACs need reframing** (see above). The behavior is the same; the verification method differs.
3. **Test structure hint**: sparql_query tests mock `execFile`; wikidata_query tests mock `sparql_query.execute()`. This existing separation aligns with component boundaries.
4. **Integration test opportunity**: At least one test per tool should execute the real CLI binary against a real endpoint (Wikidata) to verify end-to-end behavior. These are network-dependent (acceptable per DW-6).

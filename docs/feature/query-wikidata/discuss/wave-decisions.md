# DISCUSS Decisions -- query-wikidata

## Key Decisions

- [DW-1] Behavior-first stories, not refactoring tasks: Stories define what the tools should DO (observable behaviors), not how to restructure code. TDD in the DELIVER wave will drive any refactoring naturally from failing acceptance tests.
- [DW-2] Both tools in one feature scope: wikidata_query wraps sparql_query -- hardening one means hardening both. Splitting them would create artificial boundaries that complicate testing.
- [DW-3] Six stories across three releases: Walking skeleton (core execution + prefix injection + error messages) delivers end-to-end value first. Hardening (temp files + safe commands) second. Polish (defaults) third.
- [DW-4] CLI shell-out is a requirement, not a compromise: Programmatic Comunica does not work in OpenCode due to missing undici dependency. The CLI approach is the correct solution, not a workaround. Stories specify CLI execution as the expected behavior.
- [DW-5] Security as behavioral requirement: Safe command construction (US-QW-06) is specified as "the tool handles untrusted input safely" -- an observable behavior the acceptance tests can verify. The DESIGN wave decides the implementation approach.
- [DW-6] Network-dependent tests are acceptable: User explicitly stated offline testing is not important. All acceptance scenarios may require network access to Wikidata/DBpedia endpoints.
- [DW-7] No JTBD analysis: Using DISCOVER wave's secondary job story directly (OPP-2, Score 12). No competing jobs to analyze for this hardening scope.

## Traces to DISCOVER

| DISCUSS Artifact | DISCOVER Source |
|-----------------|----------------|
| Job story | OPP-2: Factual grounding / anti-hallucination |
| D2 (hide RDF complexity) | US-QW-03 (prefix injection) |
| D4 (factual grounding equally important) | Feature prioritization |
| CLI constraint | Discovery answer: "CLI is CRUCIAL" |
| Network tests OK | Discovery answer: "Not important" |

## Constraints Carried Forward

- Must use CLI shell-out to comunica-sparql (not programmatic)
- Both tools (sparql_query + wikidata_query) are in scope together
- Stories are behavior-focused for TDD delivery
- All acceptance tests may depend on network access
- Plugin must remain publishable to npm (production-ready)

## Open Items for DESIGN Wave

1. How should the solution-architect approach safe command construction? (Current: double-quote string concatenation. Options: shell escaping library, array-based spawn, etc.)
2. Should temp file naming use `Date.now()` or a more robust unique ID scheme?
3. Should the 10MB buffer limit be configurable or is it a fixed constraint?
4. Should stderr handling distinguish more error categories beyond "contains 'error'"?

## Handoff Readiness

- DoR: All 6 stories PASS all 9 criteria
- Story count: 6 (within right-size threshold of <=10)
- Bounded contexts: 2 (sparql_query + wikidata_query)
- Estimated total effort: 5.5-6.5 days
- Walking skeleton identified: US-QW-01 + US-QW-03 + US-QW-05

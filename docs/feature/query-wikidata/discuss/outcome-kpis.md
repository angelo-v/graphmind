# Outcome KPIs -- query-wikidata

## Feature-Level Outcome

**North Star**: AI assistants query structured knowledge sources instead of hallucinating, producing grounded factual answers.

**Opportunity**: OPP-2 -- Factual grounding / anti-hallucination (Score: 12)

## Story-Level KPIs

### US-QW-01: Core SPARQL Execution

| Dimension | Value |
|-----------|-------|
| Who | AI assistant (on behalf of developer) |
| Does what | Successfully executes SPARQL queries and returns results |
| By how much | 100% of well-formed queries against reachable endpoints return results |
| Measured by | Acceptance test pass rate (5 scenarios) |
| Baseline | Existing implementation works but lacks test coverage |

### US-QW-02: Temp File Lifecycle

| Dimension | Value |
|-----------|-------|
| Who | System (Hippocampus plugin runtime) |
| Does what | Cleans up all temporary query files |
| By how much | 0 orphaned temp files after any execution path |
| Measured by | Acceptance tests covering success, error, and cleanup-failure paths (4 scenarios) |
| Baseline | Current implementation has cleanup but edge cases are untested |

### US-QW-03: Prefix Injection and Endpoint Binding

| Dimension | Value |
|-----------|-------|
| Who | AI assistant |
| Does what | Successfully queries Wikidata without including PREFIX declarations |
| By how much | 100% of prefix-free queries execute with correct prefixes injected |
| Measured by | Acceptance tests for injection, non-duplication, and case-insensitive detection (4 scenarios) |
| Baseline | Current implementation works but prefix detection edge cases untested |

### US-QW-04: Parameter Defaults and Passthrough

| Dimension | Value |
|-----------|-------|
| Who | AI assistant |
| Does what | Queries Wikidata with appropriate timeouts and options |
| By how much | 0 unnecessary timeout failures on standard queries; all custom parameters respected |
| Measured by | Acceptance tests for default and override paths (4 scenarios) |
| Baseline | Current implementation has defaults but passthrough untested |

### US-QW-05: Actionable Error Messages

| Dimension | Value |
|-----------|-------|
| Who | AI assistant |
| Does what | Identifies failure type and appropriate recovery action from error messages |
| By how much | 100% of categorized errors (timeout, syntax, general) include actionable guidance |
| Measured by | Acceptance tests for each error category (7 scenarios) |
| Baseline | Current implementation has error categorization but accuracy is untested |

### US-QW-06: Safe Command Construction

| Dimension | Value |
|-----------|-------|
| Who | End users installing Hippocampus |
| Does what | Plugin handles any valid URL without unintended shell behavior |
| By how much | 0 command injection vectors in CLI command construction |
| Measured by | Acceptance tests with shell metacharacters in inputs (4 scenarios) |
| Baseline | Current implementation quotes with double quotes but this is untested |

## Aggregate Metrics

| Metric | Target |
|--------|--------|
| Total acceptance scenarios | 28 |
| Test coverage (statement) | >90% for sparql-query.ts and wikidata-query.ts |
| Stories passing DoR | 6/6 |
| Production readiness | All stories pass acceptance tests before npm publish |

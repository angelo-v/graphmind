# Outcome KPIs -- fix-binary-resolution

## Feature-Level Outcome

**North Star**: Graphmind plugin works out of the box when installed from npm -- the primary distribution channel -- unblocking all adoption.

**Type**: Bug fix (P0 -- blocks all npm-installed users)

## Story-Level KPIs

### US-BR-01: Resolve Binary Relative to Plugin Installation

| Dimension | Value |
|-----------|-------|
| Who | Developer installing Graphmind from npm |
| Does what | Uses sparql_query and wikidata_query tools successfully |
| By how much | 100% of installation scenarios produce working binary resolution (baseline: only local dev works, 1 of 3 scenarios) |
| Measured by | Unit tests with stubbed binary paths covering all 3 installation scenarios |
| Baseline | Only local development works; npm global and project-level installations broken |

### US-BR-02: Clear Error When Binary Is Missing

| Dimension | Value |
|-----------|-------|
| Who | Developer with broken Graphmind installation |
| Does what | Gets a clear error that helps diagnose binary resolution failure |
| By how much | 100% of missing-binary errors produce actionable messages (baseline: generic ENOENT) |
| Measured by | Unit tests verifying error message content for missing binary |
| Baseline | Generic "spawn ... ENOENT" error with no guidance |

### US-BR-03: Binary Resolution Independent of Source Resolution

| Dimension | Value |
|-----------|-------|
| Who | Developer using Graphmind with local RDF files |
| Does what | Queries local files successfully after the binary resolution fix |
| By how much | 100% of existing source resolution tests pass unchanged |
| Measured by | Existing test suite regression (classifySource, resolvePath, convertToFileUrl, processSources) |
| Baseline | All source resolution tests currently pass |

## Aggregate Metrics

| Metric | Target |
|--------|--------|
| Total UAT scenarios | 9 |
| Stories passing DoR | 3/3 |
| Installation scenarios covered | 3 (global config, local dev, project config) |
| Regression risk | Low -- single file change (sparql-query.ts), existing tests serve as regression guard |
| Backwards compatibility | All existing URL-based and local-file queries continue to work |

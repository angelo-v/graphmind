# Outcome KPIs -- query-local-rdf

## Feature-Level Outcome

**North Star**: AI assistants query local RDF files for grounded answers instead of hallucinating, enabling project-specific knowledge, personal knowledge bases, and imported datasets to be queried via SPARQL.

**Opportunity**: OPP-2b -- Ground responses in project-specific facts (local file storage, no server required)

## Story-Level KPIs

### US-LR-01: Accept Local File Paths

| Dimension | Value |
|-----------|-------|
| Who | AI assistant (on behalf of developer) |
| Does what | Passes local file paths as sources without validation errors |
| By how much | 100% of valid file paths accepted (baseline: 0% accepted) |
| Measured by | Acceptance test pass rate (3 scenarios) |
| Baseline | Currently rejects all file paths with "Invalid url" Zod error |

### US-LR-02: Resolve Relative Paths

| Dimension | Value |
|-----------|-------|
| Who | AI assistant |
| Does what | Uses short relative paths to query local files |
| By how much | 100% of relative paths resolve correctly against project directory |
| Measured by | Acceptance tests for relative and absolute path handling (4 scenarios) |
| Baseline | No path resolution exists; all paths would need to be absolute |

### US-LR-03: Pre-Validate File Existence

| Dimension | Value |
|-----------|-------|
| Who | AI assistant |
| Does what | Gets clear, actionable error when a local file is missing |
| By how much | 100% of missing-file errors caught before Comunica with clear path in message |
| Measured by | Acceptance tests for missing and existing file scenarios (4 scenarios) |
| Baseline | No file validation exists; missing files produce cryptic Comunica errors |

### US-LR-04: Convert to file:// URLs

| Dimension | Value |
|-----------|-------|
| Who | AI assistant (on behalf of developer) |
| Does what | Queries local RDF files via SPARQL through automatic file:// URL conversion |
| By how much | 100% of valid local file paths produce working file:// URLs for Comunica |
| Measured by | Acceptance tests verifying end-to-end local file queries (4 scenarios) |
| Baseline | No file path to URL conversion exists; local files cannot be queried |

### US-LR-05: Mixed Sources

| Dimension | Value |
|-----------|-------|
| Who | AI assistant |
| Does what | Federates queries across local files and remote endpoints |
| By how much | 100% of valid mixed-source queries produce federated results |
| Measured by | Acceptance tests for mixed source scenarios (3 scenarios) |
| Baseline | Currently impossible; file paths rejected at schema level |

## Aggregate Metrics

| Metric | Target |
|--------|--------|
| Total acceptance scenarios | 18 |
| Stories passing DoR | 5/5 |
| Backwards compatibility | All existing URL-based queries continue to work unchanged |
| New capability | Local RDF files queryable via SPARQL for the first time |

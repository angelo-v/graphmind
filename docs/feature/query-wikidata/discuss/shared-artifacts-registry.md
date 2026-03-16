# Shared Artifacts Registry -- query-wikidata

## Artifacts

### SA-1: SPARQL Query String

| Field | Value |
|-------|-------|
| ID | sparql-query-string |
| Type | string |
| Source of truth | AI agent (constructs the query) |
| Consumers | wikidata_query, sparql_query, comunica-sparql CLI |
| Validation | Must be valid SPARQL (SELECT, CONSTRUCT, ASK, or DESCRIBE) |
| Lifecycle | Created by AI, enriched by wikidata_query (prefix injection), written to temp file by sparql_query, passed to CLI |

### SA-2: Wikidata Prefixes Block

| Field | Value |
|-------|-------|
| ID | wikidata-prefixes |
| Type | string block (multi-line PREFIX declarations) |
| Source of truth | wikidata_query (hardcoded constant) |
| Consumers | sparql_query (receives enriched query) |
| Validation | Only injected when no PREFIX declarations detected via `/PREFIX\s+\w+:/i` |
| Lifecycle | Conditionally prepended to query string |
| Prefixes | wd:, wdt:, wikibase:, p:, ps:, pq:, rdfs:, bd: |

### SA-3: Temporary Query File

| Field | Value |
|-------|-------|
| ID | temp-query-file |
| Type | file (.sparql) |
| Source of truth | sparql_query (creates it) |
| Consumers | comunica-sparql CLI (reads it) |
| Naming | `comunica-query-{Date.now()}.sparql` |
| Location | `os.tmpdir()` |
| Lifecycle | Created before CLI exec, deleted in finally block (even on error) |
| Risk | Cleanup failure silently ignored (`.catch(() => {})`) |

### SA-4: CLI Command String

| Field | Value |
|-------|-------|
| ID | cli-command |
| Type | string |
| Source of truth | sparql_query (builds via string concatenation) |
| Consumers | child_process.exec |
| Components | `{comunicaPath} {sources...} -f {queryFile} [-t format] [-b baseIRI] [--lenient] [--httpTimeout N] [-l level]` |
| Risk | Source URLs and file paths are quoted with double quotes; no shell escaping beyond quoting |

### SA-5: Query Results

| Field | Value |
|-------|-------|
| ID | query-results |
| Type | string (typically JSON) |
| Source of truth | comunica-sparql CLI stdout |
| Consumers | AI agent (interprets results) |
| Fallback | Empty stdout returns `{"message": "Query executed successfully, no output"}` |
| Buffer limit | 10MB (maxBuffer setting) |

### SA-6: Wikidata Endpoint URL

| Field | Value |
|-------|-------|
| ID | wikidata-endpoint |
| Type | string (URL constant) |
| Source of truth | wikidata_query (hardcoded) |
| Value | `https://query.wikidata.org/sparql` |
| Consumers | sparql_query (as source parameter) |

### SA-7: Tool Context

| Field | Value |
|-------|-------|
| ID | tool-context |
| Type | ToolContext object |
| Source of truth | OpenCode plugin runtime |
| Consumers | sparql_query (uses context.directory for CLI path and cwd) |
| Key fields | directory (project root), sessionID, messageID, agent |

## Integration Checkpoints

| Checkpoint | Artifact | Validation |
|------------|----------|------------|
| IC-1 | sparql-query-string | Non-empty string, valid SPARQL syntax |
| IC-2 | wikidata-prefixes | Injected only when PREFIX absent (regex check) |
| IC-3 | temp-query-file | File exists before CLI exec, deleted after |
| IC-4 | cli-command | All components properly quoted |
| IC-5 | query-results | Non-empty stdout or fallback message |
| IC-6 | tool-context | context.directory resolves to valid path with comunica-sparql binary |

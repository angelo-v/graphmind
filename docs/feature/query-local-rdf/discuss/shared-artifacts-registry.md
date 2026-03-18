# Shared Artifacts Registry -- query-local-rdf

## Artifacts

### SA-1: Local File Path

| Field | Value |
|-------|-------|
| ID | local-file-path |
| Type | string |
| Source of truth | AI agent (passes file path in sources parameter) |
| Consumers | sparql_query (path resolution, validation, URL conversion) |
| Validation | Non-empty string; not a valid URL (distinguishes from remote sources) |
| Lifecycle | Passed by AI in sources array, resolved to absolute path, validated, converted to file:// URL |

### SA-2: Resolved File Path

| Field | Value |
|-------|-------|
| ID | resolved-file-path |
| Type | string (absolute filesystem path) |
| Source of truth | sparql_query (resolves relative paths against context.directory) |
| Consumers | sparql_query (file validation, URL conversion) |
| Resolution | Absolute paths used as-is; relative paths resolved via `resolve(context.directory, filePath)` |
| Lifecycle | Computed from local-file-path during source processing |

### SA-3: File URL

| Field | Value |
|-------|-------|
| ID | file-url |
| Type | string (file:// URL) |
| Source of truth | sparql_query (converts resolved path) |
| Consumers | Comunica CLI (as source argument) |
| Conversion | `pathToFileURL(resolvedPath)` or equivalent `file://` + absolute path |
| Lifecycle | Created from resolved-file-path, passed to Comunica in args array |

### SA-4: SPARQL Query String

| Field | Value |
|-------|-------|
| ID | sparql-query-string |
| Type | string |
| Source of truth | AI agent (constructs the query) |
| Consumers | sparql_query, comunica-sparql CLI |
| Validation | Must be valid SPARQL (SELECT, CONSTRUCT, ASK, or DESCRIBE) |
| Lifecycle | Created by AI, written to temp file by sparql_query, passed to CLI |

### SA-5: Temporary Query File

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

### SA-6: Query Results

| Field | Value |
|-------|-------|
| ID | query-results |
| Type | string (typically JSON) |
| Source of truth | comunica-sparql CLI stdout |
| Consumers | AI agent (interprets results) |
| Fallback | Empty stdout returns `{"message": "Query executed successfully, no output"}` |
| Buffer limit | 10MB (maxBuffer setting) |

### SA-7: Tool Context

| Field | Value |
|-------|-------|
| ID | tool-context |
| Type | ToolContext object |
| Source of truth | OpenCode plugin runtime |
| Consumers | sparql_query (uses context.directory for CLI path, cwd, and relative path resolution) |
| Key fields | directory (project root), sessionID, messageID, agent |

### SA-8: Sources Array (Enhanced)

| Field | Value |
|-------|-------|
| ID | sources-array |
| Type | string[] |
| Source of truth | AI agent (provides mix of file paths and URLs) |
| Consumers | sparql_query (processes each source) |
| Validation | Previously: `z.string().url()`. Now: `z.string()` (accepts both URLs and file paths) |
| Processing | Each source classified as URL or file path; file paths undergo resolution, validation, and conversion |

## Integration Checkpoints

| Checkpoint | Artifact | Validation |
|------------|----------|------------|
| IC-1 | sources-array | At least one source provided; each source is non-empty string |
| IC-2 | local-file-path | Classified correctly as file path (not a URL) |
| IC-3 | resolved-file-path | Absolute path computed from relative path + context.directory |
| IC-4 | resolved-file-path | File exists on disk (pre-validation before Comunica) |
| IC-5 | file-url | Valid file:// URL constructed from resolved path |
| IC-6 | temp-query-file | File exists before CLI exec, deleted after |
| IC-7 | query-results | Non-empty stdout or fallback message |
| IC-8 | tool-context | context.directory resolves to valid path with comunica-sparql binary |

# Data Models -- query-wikidata

## Tool Input Schemas

### sparql_query Input

Defined via `tool.schema` (Zod) in the tool definition:

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| query | string | Yes | -- | SPARQL query text |
| sources | string[] | Yes | min(1), each url() | Source URLs to query |
| outputFormat | enum | No | See values below | Result serialization format |
| baseIRI | string | No | url() | Base IRI for query resolution |
| lenient | boolean | No | -- | Suppress stderr errors |
| httpTimeout | number | No | -- | HTTP timeout in milliseconds |
| logLevel | enum | No | "error" \| "warn" \| "info" \| "debug" | Comunica log verbosity |

**outputFormat values** (sparql_query -- full set):
- `application/json`
- `application/sparql-results+json`
- `application/sparql-results+xml`
- `text/csv`
- `text/tab-separated-values`
- `application/trig`
- `application/n-triples`
- `text/turtle`
- `application/n-quads`
- `application/ld+json`

### wikidata_query Input

| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| query | string | Yes | -- | SPARQL query (prefixes optional) |
| outputFormat | enum | No | See values below | Result format (SELECT-only subset) |
| httpTimeout | number | No | -- | HTTP timeout (default: 30000ms) |
| logLevel | enum | No | "error" \| "warn" \| "info" \| "debug" | Comunica log verbosity |

**outputFormat values** (wikidata_query -- result formats only):
- `application/json`
- `application/sparql-results+json`
- `application/sparql-results+xml`
- `text/csv`
- `text/tab-separated-values`

Note: wikidata_query excludes RDF serialization formats (trig, n-triples, turtle, n-quads, ld+json) because Wikidata SELECT queries only produce tabular results.

## Tool Output

Both tools return `string`:
- **Success**: CLI stdout content (JSON, CSV, or other format depending on outputFormat)
- **Empty result**: `{"message": "Query executed successfully, no output"}` (JSON string)

No structured output type -- the AI receives raw CLI output as a string.

## ToolContext (from @opencode-ai/plugin)

Received by execute functions, not owned by Hippocampus:

| Field | Type | Used By | Purpose |
|-------|------|---------|---------|
| directory | string | sparql_query | Resolve CLI binary path |
| sessionID | string | -- | Not used |
| messageID | string | -- | Not used |
| agent | string | -- | Not used |
| worktree | string | -- | Not used |
| abort | AbortSignal | -- | Not used (potential future enhancement) |
| metadata | function | -- | Not used |
| ask | function | -- | Not used |

## Error Types

No custom error classes. All errors are standard `Error` with structured messages and `cause` chaining.

### sparql_query Errors

| Error Pattern | Message Format | Cause | Trigger |
|---------------|---------------|-------|---------|
| CLI execution failure | `SPARQL query failed: {original message}` | Original Error | execFile rejects (binary missing, process crash, timeout) |
| Stderr error | `SPARQL query failed: Comunica error: {stderr}` | Comunica error Error | stderr contains "error" (case-insensitive), lenient=false |

### wikidata_query Errors

| Error Pattern | Message Format | Cause | Trigger |
|---------------|---------------|-------|---------|
| Timeout | `Wikidata query failed: {msg}\n\nTip: Try simplifying...httpTimeout parameter...` | Original Error | Error message contains "timeout" |
| Syntax | `Wikidata query failed: {msg}\n\nTip: Check your SPARQL syntax...Missing dots...` | Original Error | Error message contains "syntax" |
| General | `Wikidata query failed: {msg}\n\nTip: Visit query.wikidata.org...` | Original Error | All other errors |

### Error Cause Chain

```
wikidata_query Error (enriched message, guidance)
  └── cause: sparql_query Error ("SPARQL query failed: ...")
       └── cause: Original Error (from execFile or stderr check)
```

## Temp File Schema

| Attribute | Value |
|-----------|-------|
| Location | `os.tmpdir()` |
| Naming | `comunica-query-{Date.now()}.sparql` |
| Content | Raw SPARQL query text (UTF-8) |
| Lifecycle | Created before execFile, deleted in finally block |
| Cleanup failure | Silently caught (`unlink(...).catch(() => {})`) |

## CLI Argument Array (post-migration)

The argument array passed to `execFile` follows this structure:

```
[source1, source2, ..., "-f", queryFilePath, ...optionalFlags]
```

Optional flags appended conditionally:
- `-t`, formatValue (when outputFormat provided)
- `-b`, iriValue (when baseIRI provided)
- `--lenient` (when lenient=true)
- `--httpTimeout`, timeoutString (when httpTimeout provided)
- `-l`, levelValue (when logLevel provided)

## Wikidata Prefix Set

8 prefixes injected when none detected:

| Prefix | Namespace |
|--------|-----------|
| wd: | `http://www.wikidata.org/entity/` |
| wdt: | `http://www.wikidata.org/prop/direct/` |
| wikibase: | `http://wikiba.se/ontology#` |
| p: | `http://www.wikidata.org/prop/` |
| ps: | `http://www.wikidata.org/prop/statement/` |
| pq: | `http://www.wikidata.org/prop/qualifier/` |
| rdfs: | `http://www.w3.org/2000/01/rdf-schema#` |
| bd: | `http://www.bigdata.com/rdf#` |

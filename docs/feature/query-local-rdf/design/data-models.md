# Data Models -- query-local-rdf

## Types-First Design

Following the functional programming paradigm, domain types are defined before any logic. The source-processing pipeline uses algebraic data types (discriminated unions) to make invalid states unrepresentable.

## Source Classification Domain

### ClassifiedSource (Discriminated Union)

The core domain type. Every source string entering the pipeline is classified into one of two variants. The discriminant field (`type`) enables exhaustive pattern matching.

| Variant | Discriminant | Fields | Semantics |
|---------|-------------|--------|-----------|
| UrlSource | `type: "url"` | `value: string` | A valid URL (has scheme); passes through pipeline unchanged |
| FilePathSource | `type: "file-path"` | `value: string` | A file system path; must be resolved, validated, and converted |

**Classification rule**: A source is a UrlSource if `URL.canParse(source)` returns true. Everything else is a FilePathSource. This means:
- `https://query.wikidata.org/sparql` -- UrlSource
- `file:///home/maya/data.ttl` -- UrlSource (already a file:// URL, passes through)
- `knowledge/project.ttl` -- FilePathSource
- `/home/maya/datasets/data.nt` -- FilePathSource
- `./data/people.ttl` -- FilePathSource

### ResolvedSource (Pipeline Output)

After the pipeline processes a ClassifiedSource, it becomes a ResolvedSource -- a string that is always a valid URL (either the original URL or a converted file:// URL). This is the type passed to `buildComunicaArgs`.

| Field | Type | Semantics |
|-------|------|-----------|
| value | string | A URL string ready for Comunica CLI (http://, https://, or file://) |

The crafter may choose to represent this as a branded string type, a simple type alias, or an opaque wrapper. The architecture requires only that the type distinction exists conceptually to prevent passing raw file paths to `buildComunicaArgs`.

## Pipeline Stage Types

Each pipeline stage transforms one type into another:

```
string           --> ClassifiedSource    [classify]
ClassifiedSource --> ResolvedPath        [resolve]   (FilePathSource only)
ResolvedPath     --> ValidatedPath       [validate]  (effect: filesystem check)
ValidatedPath    --> string (URL)        [convert]   (pathToFileURL)
UrlSource        --> string (URL)        [passthrough]
```

### ResolvedPath

| Field | Type | Semantics |
|-------|------|-----------|
| value | string | An absolute file system path (after resolution against context.directory) |

### ValidatedPath

Same shape as ResolvedPath but represents a path that has been confirmed to exist on disk. The crafter may choose to make this a distinct type (for compile-time safety) or reuse ResolvedPath (if the validation is enforced procedurally).

## Tool Input Schema (updated)

### sparql_query Input

| Field | Type | Required | Validation | Change |
|-------|------|----------|------------|--------|
| query | string | Yes | -- | Unchanged |
| sources | string[] | Yes | min(1) | **Changed**: each element was `.url()`, now `.string()` |
| outputFormat | enum | No | See values | Unchanged |
| baseIRI | string | No | url() | Unchanged |
| lenient | boolean | No | -- | Unchanged |
| httpTimeout | number | No | -- | Unchanged |
| logLevel | enum | No | enum values | Unchanged |

**outputFormat values**: Unchanged (full set from query-wikidata).

### wikidata_query Input

Unchanged. See query-wikidata data-models.md.

## Tool Output (unchanged)

Both tools return `string`:
- **Success**: CLI stdout content
- **Empty result**: `{"message": "Query executed successfully, no output"}`

## Error Types (updated)

### New Error: File Not Found

| Error Pattern | Message Format | Cause | Trigger |
|---------------|---------------|-------|---------|
| File not found | `SPARQL query failed: File not found: {resolved absolute path}` | Error from `fs.access` rejection | File path source resolves to non-existent file |

This error is thrown **before** Comunica CLI invocation. It is wrapped by the existing `catch` block with the "SPARQL query failed" prefix, following the established error pattern.

### Existing Errors (unchanged)

| Error Pattern | Message Format | Trigger |
|---------------|---------------|---------|
| CLI execution failure | `SPARQL query failed: {original message}` | execFile rejects |
| Stderr error | `SPARQL query failed: Comunica error: {stderr}` | stderr contains "error" |
| Wikidata timeout | `Wikidata query failed: ... Tip: Try simplifying...` | timeout keyword |
| Wikidata syntax | `Wikidata query failed: ... Tip: Check your SPARQL syntax...` | syntax keyword |
| Wikidata general | `Wikidata query failed: ... Tip: Visit query.wikidata.org...` | all other |

### Error Cause Chain (updated)

For file-not-found errors:
```
sparql_query Error ("SPARQL query failed: File not found: /path/to/missing.ttl")
  +-- cause: Error from fs.access (ENOENT or similar)
```

For wikidata_query errors with file paths (should not occur -- wikidata_query always passes URLs):
```
wikidata_query Error (enriched message)
  +-- cause: sparql_query Error
       +-- cause: original error
```

## ToolContext Usage (updated)

| Field | Type | Used By | Purpose |
|-------|------|---------|---------|
| directory | string | sparql_query | Resolve CLI binary path **AND** resolve relative file paths |
| sessionID | string | -- | Not used |
| messageID | string | -- | Not used |
| agent | string | -- | Not used |
| worktree | string | -- | Not used |
| abort | AbortSignal | -- | Not used |
| metadata | function | -- | Not used |
| ask | function | -- | Not used |

**Delta**: `context.directory` now serves dual purpose -- binary resolution (existing) and relative path resolution (new).

## Effect Object (_io) Update

| Field | Type | Purpose | New? |
|-------|------|---------|------|
| execFileAsync | (file, args, opts) => Promise | CLI execution | Existing |
| writeFile | (path, data, enc) => Promise | Temp file creation | Existing |
| unlink | (path) => Promise | Temp file cleanup | Existing |
| access | (path, mode) => Promise | File existence check | **New** |

## CLI Argument Array (unchanged structure)

```
[source1, source2, ..., "-f", queryFilePath, ...optionalFlags]
```

The sources in the argument array are now always URLs (http://, https://, or file://). File paths are converted to file:// URLs before reaching `buildComunicaArgs`. The argument array structure itself does not change.

## Supported RDF File Extensions (informational)

These extensions are handled by Comunica, not by the tool. Listed for reference.

| Extension | Format | MIME Type |
|-----------|--------|-----------|
| .ttl | Turtle | text/turtle |
| .nt | N-Triples | application/n-triples |
| .jsonld | JSON-LD | application/ld+json |
| .rdf | RDF/XML | application/rdf+xml |
| .trig | TriG | application/trig |
| .nq | N-Quads | application/n-quads |

The tool does not validate or restrict file extensions. Any file path is accepted, resolved, validated for existence, and converted. Comunica determines the format from the extension and produces its own error if the format is unsupported.

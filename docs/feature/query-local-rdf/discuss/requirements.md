# Requirements -- query-local-rdf

## Feature Overview

The query-local-rdf feature enhances the existing `sparql_query` tool to accept local file paths alongside URLs in the `sources` parameter. This enables AI assistants to query local RDF files (Turtle, N-Triples, JSON-LD, RDF/XML, TriG, N-Quads) using SPARQL, grounding their answers in curated local knowledge instead of hallucinating.

No new tool is created. The existing `sparql_query` tool is modified to detect file paths, resolve relative paths, pre-validate file existence, and convert paths to file:// URLs before passing them to Comunica.

## Job Story

When I have knowledge stored in local RDF files (Turtle, N-Triples, JSON-LD, etc.), I want my AI assistant to query those files directly using SPARQL, so that it can ground its answers in my curated knowledge instead of hallucinating.

## Functional Requirements

### FR-1: Accept Local File Paths in Sources Parameter

The `sparql_query` tool accepts local file paths alongside URLs in the `sources` parameter. The Zod schema for sources changes from `z.string().url()` to `z.string()`, allowing both file paths and URLs.

**Constraints**:
- Sources parameter must still require at least one source (`min(1)`)
- Each source must be a non-empty string
- Existing URL sources continue to work unchanged

### FR-2: Convert File Paths to file:// URLs for Comunica

Before passing sources to Comunica, the tool converts file paths to file:// URLs. Comunica requires file:// URLs to read local files. URLs are passed through unchanged.

**Constraints**:
- Must produce valid file:// URLs from absolute file paths
- Conversion occurs after path resolution and file validation
- URLs (sources starting with a scheme like `http://`, `https://`, `file://`) are not converted

### FR-3: Pre-Validate File Existence

Before calling Comunica, the tool checks that each file path source exists on disk. If a file is missing, it returns a clear error message immediately without invoking Comunica.

**Constraints**:
- Only file path sources are validated (URLs are not checked)
- Error message must include the resolved file path
- Error message must contain "File not found" for the AI to recognize
- Validation occurs after path resolution (so relative paths are resolved first)

### FR-4: Resolve Relative Paths Against context.directory

Relative file paths are resolved against `context.directory` (the project directory provided by the OpenCode runtime). Absolute paths are used as-is.

**Constraints**:
- Resolution uses `context.directory` as the base, not `process.cwd()`
- Both `knowledge/project.ttl` and `./knowledge/project.ttl` resolve correctly
- Absolute paths like `/home/maya/data/file.ttl` are not modified

### FR-5: Support Common RDF File Extensions

The tool works with all common RDF file formats that Comunica can handle:

| Extension | Format |
|-----------|--------|
| .ttl | Turtle |
| .nt | N-Triples |
| .jsonld | JSON-LD |
| .rdf | RDF/XML |
| .trig | TriG |
| .nq | N-Quads |

**Constraints**:
- The tool does not restrict or validate file extensions -- it passes any file path to Comunica
- Comunica determines the RDF format from the file extension
- Unsupported formats produce Comunica errors (not tool-level errors)

### FR-6: Drop .url() Zod Validation from Sources Schema

The `sources` parameter schema changes from `z.array(z.string().url())` to `z.array(z.string())`. This removes the URL-only validation that currently prevents file paths from being accepted.

**Constraints**:
- The `min(1)` constraint on the array is preserved
- Invalid inputs (empty strings, non-existent URLs) are caught by Comunica or file validation, not by schema validation
- This is a schema relaxation, not a schema addition

## Non-Functional Requirements

### NFR-1: No New Tool Registration

This feature modifies the existing `sparql_query` tool. No new tool is registered in `index.ts`. The wikidata_query tool continues to work unchanged since it always provides a URL source.

### NFR-2: Backwards Compatibility

Existing sparql_query behavior with URL sources is unchanged. All URL-based queries (including wikidata_query delegation) continue to work exactly as before.

### NFR-3: Supported File Formats

Comunica supports Turtle (.ttl), N-Triples (.nt), JSON-LD (.jsonld), RDF/XML (.rdf), TriG (.trig), and N-Quads (.nq). Format detection is handled by Comunica based on file extension.

## Out of Scope

- Creating a new tool (turtle_query or similar)
- File content validation (checking if file contains valid RDF before Comunica)
- File format detection or override (Comunica handles this)
- Directory scanning or glob patterns for sources
- File watching or hot-reload of changed files
- Caching of local file query results

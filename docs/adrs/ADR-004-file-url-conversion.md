# ADR-004: File URL Conversion -- pathToFileURL()

## Status

Accepted

## Context

The source-processing pipeline converts validated file paths to `file://` URLs before passing them to Comunica CLI. Comunica requires `file://` URLs to read local files.

The conversion must produce valid `file://` URLs that Comunica can resolve to actual files on disk. Edge cases include:
- Paths with spaces (e.g., `/home/maya/my project/data.ttl`)
- Paths with Unicode characters
- Paths with special URL characters (`#`, `?`, `%`)
- Platform differences (forward slashes on Unix, drive letters on Windows)

Quality attributes driving this decision:
- **Correctness**: Converted URLs must be valid and resolve to the correct file
- **Maintainability**: Minimize custom encoding logic
- **Testability**: Conversion should be a pure function

## Decision

Use `pathToFileURL()` from the `node:url` built-in module. Call `.toString()` on the returned URL object to get the string representation for Comunica CLI.

`pathToFileURL()` converts a platform-specific file path to a WHATWG `file://` URL, handling all necessary percent-encoding and platform normalization.

## Alternatives Considered

### Alternative 1: Manual string concatenation

Prefix the absolute path with `file://` using string concatenation: `` `file://${absolutePath}` ``

**Evaluation**:
- Simplest possible implementation
- Zero dependencies
- Fails on paths with spaces: `file:///home/maya/my project/data.ttl` is an invalid URL (space must be `%20`)
- Fails on paths with URL-special characters: `#` in a path would be interpreted as a fragment separator
- Fails on Windows: drive letters like `C:\Users\...` require conversion to `/C:/Users/...`
- Would need custom percent-encoding logic for correctness, which defeats the simplicity argument

**Rejected because**: Manual construction produces invalid URLs for any path containing spaces, hash signs, question marks, or other URL-significant characters. Building a correct implementation requires reimplementing the logic already in `pathToFileURL()`.

### Alternative 2: Third-party library (file-url npm package)

Use the `file-url` npm package, which provides a `fileUrl(path)` function.

**Evaluation**:
- Handles edge cases correctly
- Adds an external dependency for a single function call
- The package is essentially a wrapper around the same logic as `pathToFileURL()`
- Adds supply chain risk and maintenance burden for no functional advantage

**Rejected because**: The Node.js built-in `pathToFileURL()` provides identical functionality without adding a dependency. The project follows a no-new-dependencies principle (established in query-wikidata design).

## Consequences

### Positive

- **Correct encoding**: `pathToFileURL()` handles percent-encoding of spaces, Unicode, and URL-special characters according to the WHATWG URL Standard.
- **Platform-safe**: Handles Unix paths (`/home/maya/...`) and Windows paths (`C:\Users\...`) correctly, including drive letter normalization.
- **No new dependency**: Uses a Node.js built-in module (`node:url`), already available in the project's minimum Node.js version.
- **Pure function wrapper**: The conversion is `(path: string) => string` -- no side effects, fully testable.
- **Standard-compliant**: Produces URLs that any WHATWG-compliant URL parser (including Comunica) can resolve.

### Negative

- **URL object allocation**: `pathToFileURL()` returns a `URL` object, which must be converted to a string via `.toString()`. This is a trivial allocation (one per source per query) with no performance impact.
- **Assumes absolute path input**: `pathToFileURL()` requires an absolute path. The pipeline must resolve relative paths before conversion. This is already the design (resolve stage precedes convert stage).

## Notes

- `pathToFileURL()` has been available since Node.js 10.12.0. The project requires `>=18.0.0`, so availability is not a concern.
- The function is imported from `node:url`, which is a new import for `sparql-query.ts` but not a new dependency.
- Example: `pathToFileURL("/home/maya/my project/data.ttl").toString()` produces `"file:///home/maya/my%20project/data.ttl"`.

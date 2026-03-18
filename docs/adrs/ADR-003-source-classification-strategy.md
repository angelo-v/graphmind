# ADR-003: Source Classification Strategy -- URL.canParse()

## Status

Accepted

## Context

The `sparql_query` tool's `sources` parameter accepts both URLs (e.g., `https://query.wikidata.org/sparql`) and local file paths (e.g., `knowledge/project.ttl`). The source-processing pipeline must classify each source string as either a URL or a file path to determine the correct processing path:

- URLs: pass through unchanged to Comunica
- File paths: resolve, validate, convert to file:// URL

The classification must be reliable, handle edge cases, and not misclassify valid file paths as URLs or vice versa.

Quality attributes driving this decision:
- **Correctness**: Classification must match the WHATWG URL Standard (what Comunica and browsers expect)
- **Maintainability**: Minimal custom logic; leverage platform standards
- **Backwards compatibility**: All existing URL sources must still classify as URLs

## Decision

Use `URL.canParse(source)` (Node.js built-in static method) for source classification.

A source is classified as a URL if `URL.canParse(source)` returns `true`. Everything else is classified as a file path.

`URL.canParse()` was added in Node.js 18.17.0 as a non-throwing alternative to `new URL()`. It returns a boolean indicating whether the string can be parsed as a valid URL according to the WHATWG URL Standard.

## Alternatives Considered

### Alternative 1: Regex for scheme prefix

Check if the source starts with a known scheme prefix using a regular expression such as `/^[a-z][a-z0-9+.-]*:\/\//i` or a simpler `/^https?:\/\//`.

**Evaluation**:
- Simple to understand and implement
- Fast execution (string prefix match)
- Fragile: must enumerate all valid schemes or risk false negatives
- A simple `http/https` check would miss `file://` URLs (which should pass through, not be re-converted)
- A permissive regex would match strings like `c:/Users/...` on Windows as having a scheme `c:`
- Does not validate URL structure beyond the scheme -- `https://` followed by garbage would pass

**Rejected because**: Custom URL parsing logic is a maintenance burden and a source of edge-case bugs. The WHATWG URL Standard already defines what constitutes a valid URL. Using a regex is reimplementing a standard.

### Alternative 2: Try-catch with new URL() constructor

Wrap `new URL(source)` in a try-catch block. If it succeeds, the source is a URL. If it throws `TypeError`, the source is a file path.

**Evaluation**:
- Uses the same WHATWG URL parser as `URL.canParse()`
- Available in all Node.js versions (no minimum version concern)
- Uses exceptions for control flow -- an anti-pattern in functional programming
- Creates and discards a URL object on every successful parse (minor allocation overhead)
- Less readable: the intent ("is this a valid URL?") is obscured by try-catch ceremony

**Rejected because**: `URL.canParse()` expresses the same logic without exception-based control flow, without unnecessary object allocation, and with clearer intent. The try-catch approach is the workaround for environments where `URL.canParse()` is unavailable.

### Alternative 3: Check for path separator presence

Classify based on filesystem path indicators: starts with `/`, `./`, `../`, or contains backslashes.

**Evaluation**:
- Very simple
- Fails on absolute URLs that start with `file:///` (starts with `/` after the scheme)
- Fails on relative URLs (which are valid URLs in some contexts)
- Platform-dependent (backslash logic differs Unix vs Windows)
- Does not handle edge cases like `data:` URLs or `ftp://` URLs

**Rejected because**: File paths and URLs have overlapping syntactic patterns. Only a proper URL parser can reliably distinguish them.

## Consequences

### Positive

- **Standard-based classification**: Uses the WHATWG URL parser, the same standard used by browsers, Node.js, and Comunica. No custom parsing logic to maintain.
- **Handles all URL schemes**: `http://`, `https://`, `file://`, `ftp://`, `data:`, etc. are all correctly identified as URLs. A source like `file:///home/maya/data.ttl` passes through unchanged (already a valid file:// URL).
- **No exception overhead**: `URL.canParse()` returns a boolean without throwing or allocating a URL object.
- **Clear intent**: The function name directly expresses "can this string be parsed as a URL?" -- more readable than try-catch or regex.

### Negative

- **Node.js 18.17+ required**: `URL.canParse()` was added in Node.js 18.17.0. The project currently specifies `>=18.0.0`. The crafter should consider bumping the minimum to `>=18.17.0` or providing a try-catch fallback for Node.js 18.0-18.16. Given that Node.js 18 is past end-of-life (April 2025), this is a low-risk constraint.
- **Relative URL classification**: A string like `//example.com/path` is a valid protocol-relative URL and `URL.canParse()` returns `true` for it (when a base is provided) but `false` without a base. Without a base parameter, `URL.canParse("//example.com")` returns `false`, so this edge case classifies as a file path. This is acceptable: protocol-relative URLs are not a use case for this tool.

## Notes

- `URL.canParse()` is specified in the WHATWG URL Standard and implemented in V8. It is not a Node.js-specific API.
- The classification is a pure function: `(source: string) => boolean`. No side effects, fully deterministic, trivially testable.

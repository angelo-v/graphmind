# ADR-006: Parallel Source Validation via Promise.all

## Status

Accepted

## Context

The source-processing pipeline must validate that all file path sources exist on disk before invoking Comunica. When multiple sources are provided (e.g., `["knowledge/people.ttl", "knowledge/projects.ttl", "https://wikidata.org/sparql"]`), the pipeline must process each source and report errors for any missing files.

The design question is whether to validate sources sequentially (one at a time, stop at first error) or in parallel (all at once, fail when any fails).

Quality attributes driving this decision:
- **Correctness**: All missing files should be detected; at least the first missing file must be reported
- **Testability**: The validation behavior should be deterministic in tests
- **Time-to-market**: Simpler implementation preferred

## Decision

Process all sources in parallel using `Promise.all` (or equivalent parallel composition). The entire pipeline -- classify, resolve, validate, convert -- runs for each source concurrently. If any source fails validation, the pipeline rejects with the first error encountered.

## Alternatives Considered

### Alternative 1: Sequential processing with for-of loop

Process sources one at a time in a `for...of` loop. Stop at the first validation failure.

**Evaluation**:
- Deterministic error reporting: always reports the first source (by array position) that fails
- Simple to understand: linear control flow
- Slower for multiple file sources: each `fs.access()` call waits for the previous one to complete
- The sequential overhead is negligible for small source counts (typically 1-3 sources)
- The deterministic ordering is slightly more user-friendly when multiple files are missing

**Rejected because**: The parallel approach is simpler in a functional composition style (map + Promise.all vs. explicit loop with await). The performance difference is negligible for typical source counts, but the compositional simplicity favors parallel processing. The non-deterministic error ordering for multiple missing files is acceptable: the error message identifies which specific file is missing, which is sufficient for the AI to take corrective action.

### Alternative 2: Promise.allSettled with aggregated errors

Process all sources in parallel with `Promise.allSettled`, then collect all failures and report them together in a single error message.

**Evaluation**:
- Reports all missing files at once, not just the first one
- More informative for the AI when multiple files are missing
- More complex implementation: must aggregate errors, format multi-file error messages
- Changes the error contract: a single error message with multiple file paths vs. one error per file
- The DISCUSS acceptance criteria (AC-03-3) say "the error identifies the missing file's resolved path" (singular) -- compatible with reporting one or more files
- Adds complexity without clear user benefit: the AI typically passes 1-2 file sources

**Rejected because**: The added complexity of error aggregation is not justified by the typical use case (1-2 sources). Reporting the first missing file is sufficient for the AI to identify and correct the problem. If aggregated error reporting becomes valuable later, it can be added without changing the pipeline architecture.

## Consequences

### Positive

- **Functional composition**: `Promise.all(sources.map(processSource))` is idiomatic functional programming -- a single expression that maps a transformation over a collection and combines the results.
- **Concurrent I/O**: Multiple `fs.access()` calls execute concurrently, reducing wall-clock time when multiple file sources need validation. (The actual time savings are negligible for typical source counts but the approach is architecturally sound.)
- **Simple error handling**: `Promise.all` rejects with the first rejection reason. No error aggregation logic needed.

### Negative

- **Non-deterministic error ordering**: When multiple files are missing, the error reports whichever `fs.access()` call rejects first (determined by OS scheduling), not necessarily the first source in the array. This means the error message may vary between runs for the same invalid input. This is acceptable because the error always identifies which file is missing -- the AI does not depend on error ordering.
- **All-or-nothing**: If any source fails, the entire `Promise.all` rejects. There is no partial processing. This is the correct behavior for this use case (fail fast before Comunica invocation), but it means a single missing file prevents querying any sources, even valid ones. This matches the requirement (AC-03-5: "Comunica CLI has not been invoked" when a file is missing).

## Notes

- The number of sources per query is typically 1-3. The performance characteristics of parallel vs. sequential processing are indistinguishable at this scale. The decision is driven by compositional simplicity, not performance.
- URL sources do not undergo file validation. The parallel processing applies to the full pipeline (classify + resolve + validate + convert) per source, where URL sources skip the resolve/validate/convert steps.
- The `_io.access` mock in tests resolves or rejects synchronously (via `mockResolvedValue` / `mockRejectedValue`), making the parallel behavior deterministic in tests despite being non-deterministic in production.

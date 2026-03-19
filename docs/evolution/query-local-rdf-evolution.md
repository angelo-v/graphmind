# Feature Evolution: query-local-rdf

## Overview

**Feature**: Enable SPARQL queries over local RDF files
**Date**: 2026-03-19
**Paradigm**: Functional programming (pure core / effect shell)
**Status**: Complete

## What Changed

### Source-Processing Pipeline

Introduced a classify-resolve-validate-convert pipeline for SPARQL query sources:
- `classifySource(raw)` -- discriminated union returning `UrlSource | FilePathSource`
- `resolvePath(source, baseDir)` -- resolves relative file paths against project directory with path traversal protection
- `validateFileExists(path)` -- checks file existence via `_io.access`
- `convertToFileUrl(source)` -- converts file paths to `file://` URLs via `pathToFileURL`
- `resolveAndValidateSource(source, baseDir)` -- single-pass composition: resolve → validate → convert (or passthrough for URLs)
- `processSources(sources, baseDir)` -- parallel processing via `Promise.all`
- Schema widened from `z.string().url()` to `z.string()` to accept both URLs and file paths

### Discriminated Union Types

`UrlSource` and `FilePathSource` types with a `kind` discriminant field, enabling exhaustive pattern matching throughout the pipeline without type casting.

### Effect Boundary Pattern

Extended the existing `_io` object pattern with `_io.access` for file system existence checks, maintaining testability without ESM mocking.

### Security: Path Traversal Protection

Added containment validation in `resolvePath()` using `path.relative()` to ensure resolved paths cannot escape the project directory. Paths like `../../etc/passwd` are rejected with a clear error message.

### Acceptance Test Infrastructure

- Walking Skeleton milestone: 5 steps covering basic local file querying
- Mixed Sources milestone: 2 steps covering combined URL and file path sources
- Documentation milestone: 1 step
- Real Comunica execution for local-file scenarios (binary swap to comunica-sparql-file)

## Metrics

| Metric | Value |
|--------|-------|
| Unit tests | ~100 |
| Acceptance scenarios | 22 |
| Mutation kill rate | 86% |
| Phases completed | 3 (Walking Skeleton, Mixed Sources, Documentation) |
| Quality gates passed | All (roadmap, TDD, L1-L4 refactoring, adversarial review, mutation >= 80%, integrity) |

## Files Modified

### Production
- `src/sparql-query.ts` -- source classification pipeline, discriminated unions, schema widening, path traversal protection

### Tests
- `src/sparql-query.spec.ts` -- unit tests covering pipeline stages and security
- `tests/acceptance/query-local-rdf/` -- 22 acceptance scenarios across 2 milestones

## Key Decisions

1. **Discriminated unions over type guards**: `UrlSource | FilePathSource` with `kind` field enables compile-time exhaustiveness checking, preferred over runtime `instanceof` or string inspection.
2. **pathToFileURL over string concatenation**: Node.js `url.pathToFileURL` handles platform-specific path separators and encoding correctly.
3. **Parallel validation**: `Promise.all` for source validation enables concurrent file access checks without sequential bottleneck.
4. **Schema widening**: Relaxing `z.string().url()` to `z.string()` at the input boundary, with classification logic handling validation downstream, keeps the API flexible while maintaining internal type safety.
5. **Path containment validation**: `path.relative()` check prevents directory traversal attacks while allowing legitimate paths within the project directory.
6. **Single-pass pipeline composition**: `resolveAndValidateSource()` consolidates the per-source pipeline into one function, eliminating triple iteration with kind-checks.

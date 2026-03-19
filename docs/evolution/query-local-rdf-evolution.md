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
- `resolveSource(classified)` -- resolves file paths to `file://` URLs via `pathToFileURL`
- `validateSource(resolved)` -- parallel validation of all sources via `Promise.all`
- Schema widened from `z.string().url()` to `z.string()` to accept both URLs and file paths

### Discriminated Union Types

`UrlSource` and `FilePathSource` types with a `kind` discriminant field, enabling exhaustive pattern matching throughout the pipeline without type casting.

### Effect Boundary Pattern

Extended the existing `_io` object pattern to support file system access checks during source validation, maintaining testability without ESM mocking.

### Acceptance Test Infrastructure

- Walking Skeleton milestone: 5 steps covering basic local file querying
- Mixed Sources milestone: 2 steps covering combined URL and file path sources
- Documentation milestone: 1 step

## Metrics

| Metric | Value |
|--------|-------|
| Unit tests | 96 |
| Acceptance scenarios | 22 |
| Mutation kill rate | 81.25% |
| Phases completed | 3 (Walking Skeleton, Mixed Sources, Documentation) |
| Quality gates passed | All (roadmap, TDD, adversarial, mutation >= 80%, integrity) |

## Files Modified

### Production
- `src/sparql-query.ts` -- source classification pipeline, discriminated unions, schema widening

### Tests
- `src/sparql-query.spec.ts` -- 96 unit tests covering pipeline stages
- `tests/acceptance/query-local-rdf/` -- 22 acceptance scenarios across 3 milestones

## Key Decisions

1. **Discriminated unions over type guards**: `UrlSource | FilePathSource` with `kind` field enables compile-time exhaustiveness checking, preferred over runtime `instanceof` or string inspection.
2. **pathToFileURL over string concatenation**: Node.js `url.pathToFileURL` handles platform-specific path separators and encoding correctly.
3. **Parallel validation**: `Promise.all` for source validation enables concurrent file access checks without sequential bottleneck.
4. **Schema widening**: Relaxing `z.string().url()` to `z.string()` at the input boundary, with classification logic handling validation downstream, keeps the API flexible while maintaining internal type safety.

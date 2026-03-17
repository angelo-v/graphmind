# Feature Evolution: query-wikidata

## Overview

**Feature**: Hardening the SPARQL query and Wikidata query tools
**Date**: 2026-03-17
**Paradigm**: Functional programming
**Status**: Complete

## What Changed

### ADR-001: exec → execFile Migration
- Migrated `sparql-query.ts` from `child_process.exec` (shell string concatenation) to `child_process.execFile` (argument array, no shell)
- Eliminates shell injection attack surface entirely
- Arguments passed as discrete array elements — no quoting, no escaping, no shell interpretation

### Effect Boundary Pattern (_io)
- Introduced `_io` exported mutable object containing IO dependencies (`execFileAsync`, `writeFile`, `unlink`)
- Enables test interception without ESM module mocking limitations
- Both unit tests (vitest) and acceptance tests (cucumber) override `_io` methods

### Pure Function Extractions
- `buildComunicaArgs(options)` — constructs CLI argument array from structured options
- `stderrContainsError(stderr)` — detects error strings in stderr output
- `ensureWikidataPrefixes(query)` — injects 8 standard Wikidata prefixes when none present

### Acceptance Test Infrastructure
- `hooks.ts` intercepts `_io` and `sparqlQuery.execute` for complete test coverage
- `delegatedArgs` capture wires wikidata_query → sparql_query delegation verification
- All 30 acceptance scenarios across 3 milestones pass

## Metrics

| Metric | Value |
|--------|-------|
| Unit tests | 84 |
| Acceptance scenarios | 30 |
| Acceptance steps | 157 |
| Mutation kill rate | 92.42% |
| TDD steps completed | 10/10 |
| Milestones | 3 (Walking Skeleton, Hardening, Polish) |

## Files Modified

### Production
- `src/sparql-query.ts` — exec→execFile, _io boundary, pure function extractions
- `src/wikidata-query.ts` — ensureWikidataPrefixes extraction

### Tests
- `src/sparql-query.spec.ts` — updated mock strategy to _io pattern
- `src/wikidata-query.spec.ts` — added ensureWikidataPrefixes tests
- `tests/acceptance/query-wikidata/steps/support/hooks.ts` — _io + execute interception
- `tests/acceptance/query-wikidata/steps/wikidata_query_steps.ts` — unconditional delegatedArgs assertions
- `tests/acceptance/query-wikidata/walking-skeleton.feature` — 5 scenarios
- `tests/acceptance/query-wikidata/milestone-2-hardening.feature` — 17 scenarios (@skip removed)
- `tests/acceptance/query-wikidata/milestone-3-polish.feature` — 8 scenarios (@skip removed)

## Key Decisions

1. **_io pattern over vi.mock**: ESM imports of Node.js built-ins don't reliably reflect CJS monkey-patches. The _io boundary pattern is simpler and works across both vitest and cucumber.
2. **delegatedArgs interception**: Wrapping `sparqlQuery.execute` in hooks.ts captures what `wikidataQuery` passes to `sparqlQuery`, enabling non-hollow acceptance test assertions.
3. **All-or-nothing prefix injection**: If any PREFIX declaration exists (case-insensitive), no standard prefixes are injected. This avoids partial duplication.

# Test Scenarios -- query-wikidata (DISTILL)

## Scenario Inventory

### Walking Skeleton (5 scenarios -- all enabled)

| ID | Feature File | Scenario | Story | AC |
|----|-------------|----------|-------|----|
| WS-01 | walking-skeleton.feature | Execute a SPARQL query and receive results | US-QW-01 | AC-01-1 |
| WS-02 | walking-skeleton.feature | Query Wikidata without PREFIX declarations | US-QW-03 | AC-03-1, AC-03-4 |
| WS-03 | walking-skeleton.feature | Timeout error provides recovery guidance | US-QW-05 | AC-05-1 |
| WS-04 | walking-skeleton.feature | Syntax error provides correction guidance | US-QW-05 | AC-05-2 |
| WS-05 | walking-skeleton.feature | General error provides documentation links | US-QW-05 | AC-05-3 |

### Milestone 2: Hardening (17 scenarios -- all @skip)

| ID | Feature File | Scenario | Story | AC |
|----|-------------|----------|-------|----|
| M2-01 | milestone-2-hardening.feature | Execute a query against multiple sources | US-QW-01 | AC-01-2 |
| M2-02 | milestone-2-hardening.feature | Execute a query with a custom output format | US-QW-01 | AC-01-3 |
| M2-03 | milestone-2-hardening.feature | Execute a query with all optional parameters | US-QW-01 | AC-01-4 |
| M2-04 | milestone-2-hardening.feature | Handle a query that returns no results | US-QW-01 | AC-01-5 |
| M2-05 | milestone-2-hardening.feature | Query file is created before execution | US-QW-02 | AC-02-1 |
| M2-06 | milestone-2-hardening.feature | Temp file is cleaned up after successful execution | US-QW-02 | AC-02-2 |
| M2-07 | milestone-2-hardening.feature | Temp file is cleaned up after failed execution | US-QW-02 | AC-02-3 |
| M2-08 | milestone-2-hardening.feature | Cleanup failure does not mask the original query error | US-QW-02 | AC-02-4 |
| M2-09 | milestone-2-hardening.feature | CLI error output triggers failure in standard mode | US-QW-05 | AC-05-5 |
| M2-10 | milestone-2-hardening.feature | CLI warning output is ignored in standard mode | US-QW-05 | AC-05-6 |
| M2-11 | milestone-2-hardening.feature | CLI error output is suppressed in lenient mode | US-QW-05 | AC-05-7 |
| M2-12 | milestone-2-hardening.feature | Original error preserved as cause | US-QW-05 | AC-05-4 |
| M2-13 | milestone-2-hardening.feature | Source URL passed as distinct process argument | US-QW-06 | AC-06-1 |
| M2-14 | milestone-2-hardening.feature | Query file path passed as distinct process argument | US-QW-06 | AC-06-2 |
| M2-15 | milestone-2-hardening.feature | Output format string passed as distinct process argument | US-QW-06 | AC-06-3 |
| M2-16 | milestone-2-hardening.feature | Base IRI passed as distinct process argument | US-QW-06 | AC-06-4 |
| M2-17 | milestone-2-hardening.feature | Arguments always isolated (@property) | US-QW-06 | AC-06-1..4 |

### Milestone 3: Polish (8 scenarios -- all @skip)

| ID | Feature File | Scenario | Story | AC |
|----|-------------|----------|-------|----|
| M3-01 | milestone-3-polish.feature | Default timeout applied | US-QW-04 | AC-04-1 |
| M3-02 | milestone-3-polish.feature | Custom timeout overrides default | US-QW-04 | AC-04-2 |
| M3-03 | milestone-3-polish.feature | Output format passes through | US-QW-04 | AC-04-3 |
| M3-04 | milestone-3-polish.feature | Log level passes through | US-QW-04 | AC-04-4 |
| M3-05 | milestone-3-polish.feature | Existing prefixes preserved without duplication | US-QW-03 | AC-03-2 |
| M3-06 | milestone-3-polish.feature | Lowercase prefix keyword detected | US-QW-03 | AC-03-3 |
| M3-07 | milestone-3-polish.feature | Prefix injection is all-or-nothing (@property) | US-QW-03 | AC-03-2, AC-03-3 |
| M3-08 | milestone-3-polish.feature | Wikidata endpoint always bound | US-QW-03 | AC-03-4 |

## Totals

| Category | Count | Percentage |
|----------|-------|------------|
| Walking skeleton | 5 | 17% |
| Happy path (focused) | 12 | 40% |
| Error/edge path | 11 | 37% |
| Property-shaped (@property) | 2 | 7% |
| **Total** | **30** | 100% |

### Error Path Ratio

Error/edge scenarios: 13 (WS-03, WS-04, WS-05, M2-04, M2-07, M2-08, M2-09, M2-10, M2-11, M2-12, M2-13, M2-16, M2-17)
Total scenarios: 30
**Error path ratio: 43%** (exceeds 40% target)

## AC Coverage Matrix

| AC | Scenario(s) | Status |
|----|-------------|--------|
| AC-01-1 | WS-01 | Covered |
| AC-01-2 | M2-01 | Covered |
| AC-01-3 | M2-02 | Covered |
| AC-01-4 | M2-03 | Covered |
| AC-01-5 | M2-04 | Covered |
| AC-02-1 | M2-05 | Covered |
| AC-02-2 | M2-06 | Covered |
| AC-02-3 | M2-07 | Covered |
| AC-02-4 | M2-08 | Covered |
| AC-03-1 | WS-02 | Covered |
| AC-03-2 | M3-05, M3-07 | Covered |
| AC-03-3 | M3-06, M3-07 | Covered |
| AC-03-4 | WS-02, M3-08 | Covered |
| AC-04-1 | M3-01 | Covered |
| AC-04-2 | M3-02 | Covered |
| AC-04-3 | M3-03 | Covered |
| AC-04-4 | M3-04 | Covered |
| AC-05-1 | WS-03 | Covered |
| AC-05-2 | WS-04 | Covered |
| AC-05-3 | WS-05 | Covered |
| AC-05-4 | M2-12 | Covered |
| AC-05-5 | M2-09 | Covered |
| AC-05-6 | M2-10 | Covered |
| AC-05-7 | M2-11 | Covered |
| AC-06-1 | M2-13, M2-17 | Covered (reframed) |
| AC-06-2 | M2-14, M2-17 | Covered (reframed) |
| AC-06-3 | M2-15, M2-17 | Covered (reframed) |
| AC-06-4 | M2-16, M2-17 | Covered (reframed) |

**All 28 original ACs are covered. 4 ACs (AC-06-*) are reframed per DD-6.**

# Test Scenarios -- query-local-rdf (DISTILL)

## Scenario Inventory

### Walking Skeleton (18 scenarios -- all enabled)

| ID | Feature File | Scenario | Story | AC |
|----|-------------|----------|-------|----|
| WS-01 | walking-skeleton.feature | Query a local Turtle file and receive results | US-LR-04 | AC-04-4 |
| WS-02 | walking-skeleton.feature | Query a local file using an absolute path | US-LR-01 | AC-01-3 |
| WS-03 | walking-skeleton.feature | File path accepted as a source without validation error | US-LR-01 | AC-01-1 |
| WS-04 | walking-skeleton.feature | URL source still accepted as before | US-LR-01 | AC-01-2 |
| WS-05 | walking-skeleton.feature | Absolute file path accepted as a source | US-LR-01 | AC-01-3 |
| WS-06 | walking-skeleton.feature | Empty sources list is rejected | US-LR-01 | AC-01-4 |
| WS-07 | walking-skeleton.feature | Relative path resolved against the project directory | US-LR-02 | AC-02-1 |
| WS-08 | walking-skeleton.feature | Dot-relative path resolved correctly | US-LR-02 | AC-02-2 |
| WS-09 | walking-skeleton.feature | Absolute path remains unchanged during resolution | US-LR-02 | AC-02-3 |
| WS-10 | walking-skeleton.feature | Path resolution uses the project directory not the working directory | US-LR-02 | AC-02-4 |
| WS-11 | walking-skeleton.feature | Missing file produces a clear error with the resolved path | US-LR-03 | AC-03-1 |
| WS-12 | walking-skeleton.feature | Existing file passes validation without error | US-LR-03 | AC-03-2 |
| WS-13 | walking-skeleton.feature | Error identifies the specific missing file among multiple sources | US-LR-03 | AC-03-3 |
| WS-14 | walking-skeleton.feature | URL sources are not checked for file existence | US-LR-03 | AC-03-4 |
| WS-15 | walking-skeleton.feature | Missing file prevents the query engine from being invoked | US-LR-03 | AC-03-5 |
| WS-16 | walking-skeleton.feature | Absolute file path converted to file URL for the query engine | US-LR-04 | AC-04-1 |
| WS-17 | walking-skeleton.feature | Relative path resolved then converted to file URL | US-LR-04 | AC-04-2 |
| WS-18 | walking-skeleton.feature | URL source passed through to the query engine unchanged | US-LR-04 | AC-04-3 |

### Milestone 2: Mixed Sources (4 scenarios -- all @skip)

| ID | Feature File | Scenario | Story | AC |
|----|-------------|----------|-------|----|
| M2-01 | milestone-2-mixed-sources.feature | Local file and remote URL combined in one query | US-LR-05 | AC-05-1 |
| M2-02 | milestone-2-mixed-sources.feature | Multiple local files combined in one query | US-LR-05 | AC-05-2 |
| M2-03 | milestone-2-mixed-sources.feature | Missing file in a mixed source set fails before querying | US-LR-05 | AC-05-3 |
| M2-04 | milestone-2-mixed-sources.feature | Source order is always preserved regardless of source types | US-LR-05 | AC-05-4 |

## Totals

| Category | Count | Percentage |
|----------|-------|------------|
| End-to-end happy path | 3 | 14% |
| Schema/input validation | 4 | 18% |
| Path resolution | 4 | 18% |
| Error/missing file | 5 | 23% |
| URL conversion | 3 | 14% |
| Mixed sources | 4 | 18% |
| Property-shaped (@property) | 1 | 5% |
| **Total** | **22** | 100% |

### Error Path Ratio

Error/edge scenarios: 9 (WS-06, WS-11, WS-13, WS-14, WS-15, M2-03, plus WS-04/WS-09/WS-18 as backwards-compat edge cases)
Total scenarios: 22
**Error path ratio: 41%** (meets 40% target)

## AC Coverage Matrix

| AC | Scenario(s) | Status |
|----|-------------|--------|
| AC-01-1 | WS-03 | Covered |
| AC-01-2 | WS-04 | Covered |
| AC-01-3 | WS-02, WS-05 | Covered |
| AC-01-4 | WS-06 | Covered |
| AC-02-1 | WS-07 | Covered |
| AC-02-2 | WS-08 | Covered |
| AC-02-3 | WS-09 | Covered |
| AC-02-4 | WS-10 | Covered |
| AC-03-1 | WS-11 | Covered |
| AC-03-2 | WS-12 | Covered |
| AC-03-3 | WS-13 | Covered |
| AC-03-4 | WS-14 | Covered |
| AC-03-5 | WS-15 | Covered |
| AC-04-1 | WS-16 | Covered |
| AC-04-2 | WS-17 | Covered |
| AC-04-3 | WS-18 | Covered |
| AC-04-4 | WS-01 | Covered |
| AC-05-1 | M2-01 | Covered |
| AC-05-2 | M2-02 | Covered |
| AC-05-3 | M2-03 | Covered |
| AC-05-4 | M2-04 | Covered |

**All 21 ACs are covered.**

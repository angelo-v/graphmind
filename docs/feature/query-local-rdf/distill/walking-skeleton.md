# Walking Skeleton -- query-local-rdf (DISTILL)

## Walking Skeleton Definition

The walking skeleton answers: **"Can the AI assistant query a local RDF file using SPARQL -- passing a file path, having it resolved, validated, converted, and queried successfully?"**

This is the minimum E2E slice that demonstrates observable user value:

1. **US-LR-01**: The AI passes a local file path as a source without schema rejection
2. **US-LR-02**: Relative paths are resolved against the project directory
3. **US-LR-03**: Missing files produce a clear "File not found" error before the query engine runs
4. **US-LR-04**: File paths are converted to file:// URLs and Comunica queries them successfully

## Walking Skeleton Scenarios (18 total -- all enabled)

### End-to-End Pipeline (2 scenarios)

| ID | Scenario | Story | AC |
|----|----------|-------|----|
| WS-01 | Query a local Turtle file and receive results | US-LR-04 | AC-04-4 |
| WS-02 | Query a local file using an absolute path | US-LR-01 | AC-01-3 |

### US-LR-01: Accept Local File Paths (4 scenarios)

| ID | Scenario | AC |
|----|----------|----|
| WS-03 | File path accepted as a source without validation error | AC-01-1 |
| WS-04 | URL source still accepted as before | AC-01-2 |
| WS-05 | Absolute file path accepted as a source | AC-01-3 |
| WS-06 | Empty sources list is rejected | AC-01-4 |

### US-LR-02: Resolve Relative Paths (4 scenarios)

| ID | Scenario | AC |
|----|----------|----|
| WS-07 | Relative path resolved against the project directory | AC-02-1 |
| WS-08 | Dot-relative path resolved correctly | AC-02-2 |
| WS-09 | Absolute path remains unchanged during resolution | AC-02-3 |
| WS-10 | Path resolution uses the project directory not the working directory | AC-02-4 |

### US-LR-03: Pre-Validate File Existence (5 scenarios)

| ID | Scenario | AC |
|----|----------|----|
| WS-11 | Missing file produces a clear error with the resolved path | AC-03-1 |
| WS-12 | Existing file passes validation without error | AC-03-2 |
| WS-13 | Error identifies the specific missing file among multiple sources | AC-03-3 |
| WS-14 | URL sources are not checked for file existence | AC-03-4 |
| WS-15 | Missing file prevents the query engine from being invoked | AC-03-5 |

### US-LR-04: Convert to file:// URLs (3 scenarios)

| ID | Scenario | AC |
|----|----------|----|
| WS-16 | Absolute file path converted to file URL for the query engine | AC-04-1 |
| WS-17 | Relative path resolved then converted to file URL | AC-04-2 |
| WS-18 | URL source passed through to the query engine unchanged | AC-04-3 |

## Stakeholder Demo Script

Using the walking skeleton scenarios, a stakeholder can verify:

1. "Show me the AI querying a local file" -- WS-01 proves the full pipeline works end-to-end
2. "Show me that file paths are resolved" -- WS-07/08/09 prove relative/absolute/dot-relative paths resolve
3. "Show me what happens with missing files" -- WS-11/13/15 prove clear error handling
4. "Show me that existing URL queries still work" -- WS-04 proves backwards compatibility

## Implementation Sequence

The walking skeleton scenarios are all enabled (no @skip tag). They form the first implementation target for the software crafter:

1. WS-01 first -- establishes the full pipeline and mock infrastructure
2. WS-03 through WS-06 -- validates schema relaxation and backwards compatibility
3. WS-07 through WS-10 -- validates path resolution logic
4. WS-11 through WS-15 -- validates file existence pre-validation
5. WS-16 through WS-18 -- validates URL conversion

After all 18 walking skeleton scenarios pass, the crafter enables one @skip scenario at a time from milestone-2-mixed-sources.feature.

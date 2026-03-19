# Upstream Issues -- query-local-rdf (DISTILL)

## Summary

No contradictions found between prior wave artifacts and acceptance test design. Two documentation-only upstream changes from DESIGN are acknowledged and deferred to the crafter.

## Issue 1: Tool Description Update (from DESIGN upstream-changes.md)

**Source**: `docs/feature/query-local-rdf/design/upstream-changes.md` -- Change 1

**Gap**: The `sparql_query` tool description does not explicitly mention local file paths as a source type. The current wording "RDF files" is ambiguous.

**Impact on acceptance tests**: None. The description is documentation, not behavior. No acceptance test depends on the description text.

**Resolution**: Deferred to the crafter during DELIVER. The crafter should update the tool description to mention "local RDF files" and give an example file path.

## Issue 2: Sources Parameter Description Update (from DESIGN upstream-changes.md)

**Source**: `docs/feature/query-local-rdf/design/upstream-changes.md` -- Change 2

**Gap**: The sources parameter description says "One or more URLs to query over" but should reflect that file paths are also accepted.

**Impact on acceptance tests**: None. The parameter description is documentation.

**Resolution**: Deferred to the crafter during DELIVER. Update to: "One or more sources to query over -- URLs or local file paths."

## No Contradictions Detected

All DISCUSS acceptance criteria (AC-01-1 through AC-05-4) are implementable as written. No DESIGN decisions contradict DISCUSS assumptions:

- DISCUSS DW-4 specifies "pre-validate file existence" → DESIGN resolves with `fs.access(F_OK)` → acceptance tests mock `_io.access` -- consistent.
- DISCUSS DW-5 specifies "resolve against context.directory" → DESIGN confirms `path.resolve(context.directory, filePath)` → acceptance tests verify via captured access calls -- consistent.
- DISCUSS DW-6 specifies "convert to file:// URLs internally" → DESIGN resolves with `pathToFileURL()` → acceptance tests verify via captured execFile args -- consistent.

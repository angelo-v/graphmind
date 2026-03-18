# Upstream Changes -- query-local-rdf (DESIGN to DISCUSS)

## Summary

The DESIGN wave does not change any DISCUSS decisions. All 10 DISCUSS decisions (DW-1 through DW-10) are preserved as-is. All 5 open items are resolved without contradicting DISCUSS assumptions.

Two minor documentation updates are identified that the DISTILL wave (acceptance-designer) should incorporate.

## Change 1: Tool Description Text

**DISCUSS assumption**: The tool description mentions "SPARQL endpoints, Triple Pattern Fragments servers, RDF files, and more" but does not explicitly call out "local file paths" as a source type.

**DESIGN observation**: The description should explicitly mention local file paths so the AI assistant knows it can pass file paths. The current wording "RDF files" is ambiguous -- it could mean remote RDF files served over HTTP.

**Recommended update**: Add "local RDF files (Turtle, N-Triples, JSON-LD, etc.)" to the description and include a note that file paths are resolved relative to the project directory.

**Impact**: Documentation only. No behavioral change. The acceptance-designer should update the tool description during DISTILL.

## Change 2: Sources Parameter Description Text

**DISCUSS assumption**: The sources parameter description says "One or more URLs to query over (e.g., SPARQL endpoints, RDF files, TPF servers)."

**DESIGN observation**: After schema relaxation, the parameter accepts both URLs and file paths. The description should reflect this.

**Recommended update**: Change to "One or more sources to query over -- URLs (e.g., SPARQL endpoints, TPF servers) or local file paths (e.g., knowledge/project.ttl)."

**Impact**: Documentation only. No behavioral change.

## No Structural Changes

- No DISCUSS decisions overridden
- No acceptance criteria invalidated
- No user stories changed
- No story map altered
- No requirements modified

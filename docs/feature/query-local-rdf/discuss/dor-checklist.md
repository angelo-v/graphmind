# Definition of Ready Checklist -- query-local-rdf

## Summary

| Story | 1. Problem | 2. Persona | 3. Examples | 4. UAT | 5. AC | 6. Size | 7. Tech | 8. Deps | 9. KPIs | Status |
|-------|-----------|---------|----------|-----|----|----|------|------|------|--------|
| US-LR-01 | PASS | PASS | PASS (3) | PASS (3) | PASS (4) | PASS | PASS | PASS | PASS | READY |
| US-LR-02 | PASS | PASS | PASS (3) | PASS (4) | PASS (4) | PASS | PASS | PASS | PASS | READY |
| US-LR-03 | PASS | PASS | PASS (3) | PASS (4) | PASS (5) | PASS | PASS | PASS | PASS | READY |
| US-LR-04 | PASS | PASS | PASS (3) | PASS (4) | PASS (4) | PASS | PASS | PASS | PASS | READY |
| US-LR-05 | PASS | PASS | PASS (3) | PASS (3) | PASS (4) | PASS | PASS | PASS | PASS | READY |

## Detailed Evaluation

### US-LR-01: Accept Local File Paths in Sources Parameter

1. **Problem statement clear, domain language**: PASS -- "sparql_query tool rejects file paths with a Zod validation error"; "sources parameter currently requires z.string().url()"
2. **User/persona with specific characteristics**: PASS -- Maya Chen, developer using OpenCode with Hippocampus plugin
3. **3+ domain examples with real data**: PASS -- 3 examples (Turtle path accepted, URL still accepted, absolute path accepted)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 3 scenarios
5. **AC derived from UAT**: PASS -- 4 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 3 scenarios
7. **Technical notes**: PASS -- schema change from `.url()` to `.string()`, downstream validation noted
8. **Dependencies resolved or tracked**: PASS -- no external dependencies (schema-only change)
9. **Outcome KPIs defined**: PASS -- 100% of valid file paths accepted (baseline: 0%)

### US-LR-02: Resolve Relative Paths Against Project Directory

1. **Problem statement clear, domain language**: PASS -- "absolute paths are brittle, verbose, and require the AI to know the project root"
2. **User/persona with specific characteristics**: PASS -- Maya, wants short portable file paths
3. **3+ domain examples with real data**: PASS -- 3 examples (simple relative, dot-relative, absolute unchanged)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 4 scenarios
5. **AC derived from UAT**: PASS -- 4 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 4 scenarios
7. **Technical notes**: PASS -- resolution base is `context.directory`, not `process.cwd()`
8. **Dependencies resolved or tracked**: PASS -- depends on US-LR-01 (sources must accept file paths first)
9. **Outcome KPIs defined**: PASS -- 100% of relative paths resolve correctly

### US-LR-03: Pre-Validate File Existence with Clear Error

1. **Problem statement clear, domain language**: PASS -- "without pre-validation, Comunica runs, fails with a cryptic error, and the AI cannot tell the user what went wrong"
2. **User/persona with specific characteristics**: PASS -- Maya, AI encounters missing local files
3. **3+ domain examples with real data**: PASS -- 3 examples (missing file clear error, file exists no error, one of multiple missing)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 4 scenarios
5. **AC derived from UAT**: PASS -- 5 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 4 scenarios
7. **Technical notes**: PASS -- `fs.access` or `fs.stat` for existence check; only file paths validated, not URLs
8. **Dependencies resolved or tracked**: PASS -- depends on US-LR-02 (needs resolved paths)
9. **Outcome KPIs defined**: PASS -- 100% of missing-file errors caught before Comunica

### US-LR-04: Convert File Paths to file:// URLs for Comunica

1. **Problem statement clear, domain language**: PASS -- "Comunica requires file:// URLs to read local files, but the AI provides file system paths"
2. **User/persona with specific characteristics**: PASS -- Maya, AI passes file paths, wants automatic conversion
3. **3+ domain examples with real data**: PASS -- 3 examples (absolute converted, resolved relative converted, URL passed through)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 4 scenarios
5. **AC derived from UAT**: PASS -- 4 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 4 scenarios
7. **Technical notes**: PASS -- `pathToFileURL()` from `node:url`; URL detection by scheme prefix
8. **Dependencies resolved or tracked**: PASS -- depends on US-LR-03 (validate before converting)
9. **Outcome KPIs defined**: PASS -- 100% of valid file paths produce working file:// URLs

### US-LR-05: Mixed Sources -- Local Files and Remote URLs

1. **Problem statement clear, domain language**: PASS -- "AI needs to combine local knowledge with remote knowledge bases in a single SPARQL query"
2. **User/persona with specific characteristics**: PASS -- Maya, AI needs federated queries
3. **3+ domain examples with real data**: PASS -- 3 examples (local + remote, multiple local, missing in mixed set)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 3 scenarios
5. **AC derived from UAT**: PASS -- 4 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 3 scenarios
7. **Technical notes**: PASS -- each source processed independently; order preserved
8. **Dependencies resolved or tracked**: PASS -- depends on US-LR-04 (needs URL conversion working)
9. **Outcome KPIs defined**: PASS -- 100% of valid mixed-source queries produce federated results

## Gate Result

### PASS -- All 5 stories meet all 9 DoR criteria

All stories are ready for handoff to the DESIGN wave (solution-architect).

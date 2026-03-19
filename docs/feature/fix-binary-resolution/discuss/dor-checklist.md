# Definition of Ready Checklist -- fix-binary-resolution

## Summary

| Story | 1. Problem | 2. Persona | 3. Examples | 4. UAT | 5. AC | 6. Size | 7. Tech | 8. Deps | 9. KPIs | Status |
|-------|-----------|---------|----------|-----|----|----|------|------|------|--------|
| US-BR-01 | PASS | PASS | PASS (3) | PASS (3) | PASS (6) | PASS | PASS | PASS | PASS | READY |
| US-BR-02 | PASS | PASS | PASS (3) | PASS (3) | PASS (4) | PASS | PASS | PASS | PASS | READY |
| US-BR-03 | PASS | PASS | PASS (3) | PASS (3) | PASS (5) | PASS | PASS | PASS | PASS | READY |

## Detailed Evaluation

### US-BR-01: Resolve Comunica Binary Relative to Plugin Installation

1. **Problem statement clear, domain language**: PASS -- "looks for the binary at context.directory/node_modules/.bin/ but context.directory is the user's project, not where the binary lives"
2. **User/persona with specific characteristics**: PASS -- Tomasz Kowalski, developer who installed Graphmind from npm in OpenCode global config
3. **3+ domain examples with real data**: PASS -- 3 examples (npm global config, local dev backwards compat, project-level .opencode config)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 3 scenarios covering all installation locations
5. **AC derived from UAT**: PASS -- 6 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 1 day, 3 scenarios
7. **Technical notes**: PASS -- ESM compatibility noted, resolution mechanism deferred to DESIGN, affected lines identified
8. **Dependencies resolved or tracked**: PASS -- no external dependencies; single file change
9. **Outcome KPIs defined**: PASS -- 100% of installation scenarios work (baseline: 1 of 3)

### US-BR-02: Clear Error When Comunica Binary Is Missing

1. **Problem statement clear, domain language**: PASS -- "generic ENOENT error does not help understand what went wrong or how to fix it"
2. **User/persona with specific characteristics**: PASS -- Tomasz Kowalski, corrupted or incomplete installation
3. **3+ domain examples with real data**: PASS -- 3 examples (partial npm install, manually deleted binary, syntax error is distinct)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 3 scenarios
5. **AC derived from UAT**: PASS -- 4 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 3 scenarios
7. **Technical notes**: PASS -- builds on US-BR-01; existing error wrapping layers noted
8. **Dependencies resolved or tracked**: PASS -- depends on US-BR-01 (resolution mechanism)
9. **Outcome KPIs defined**: PASS -- 100% of missing-binary errors produce actionable messages

### US-BR-03: Binary Resolution Independent of Source Path Resolution

1. **Problem statement clear, domain language**: PASS -- "if the fix accidentally changes source resolution to use the plugin's install directory, all local file queries would break"
2. **User/persona with specific characteristics**: PASS -- Tomasz Kowalski, uses local RDF files with npm-installed plugin
3. **3+ domain examples with real data**: PASS -- 3 examples (local file after fix, URL unaffected, mixed sources after fix)
4. **UAT in Given/When/Then (3-7 scenarios)**: PASS -- 3 scenarios
5. **AC derived from UAT**: PASS -- 5 acceptance criteria
6. **Right-sized (1-3 days, 3-7 scenarios)**: PASS -- estimated 0.5 days, 3 scenarios
7. **Technical notes**: PASS -- specific functions and lines that must NOT change identified; regression guard strategy documented
8. **Dependencies resolved or tracked**: PASS -- depends on US-BR-01; existing tests serve as regression guards
9. **Outcome KPIs defined**: PASS -- 100% of existing source resolution tests pass unchanged

## Gate Result

### PASS -- All 3 stories meet all 9 DoR criteria

All stories are ready for handoff to the DESIGN wave (solution-architect).

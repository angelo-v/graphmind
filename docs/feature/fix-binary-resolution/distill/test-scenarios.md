# Test Scenarios -- fix-binary-resolution

## Scenario Inventory

| # | Story | Type | Tag | Scenario |
|---|-------|------|-----|----------|
| 1 | US-BR-01 | Walking skeleton | `@walking_skeleton` | Query executes successfully when plugin runs from repository root |
| 2 | US-BR-01 | Happy path | `@skip @mock-remote` | Binary resolved from plugin installation directory, not project directory |
| 3 | US-BR-01 | Boundary | `@skip @mock-remote` | Binary resolution works regardless of project directory location |
| 4 | US-BR-02 | Error path | `@skip` | Clear error when Comunica binary is missing |
| 5 | US-BR-02 | Error path | `@skip` | Wikidata query produces clear error when binary is missing |
| 6 | US-BR-02 | Error path | `@skip` | Missing binary error is distinguishable from query syntax error |
| 7 | US-BR-02 | Error path | `@skip` | Missing binary error shows plugin path, not project path |
| 8 | US-BR-03 | Regression | `@skip` | Source paths continue to resolve against the project directory |
| 9 | US-BR-03 | Boundary | `@skip @mock-remote` | URL sources are unaffected by binary resolution change |

## Coverage Analysis

- **Total scenarios**: 9
- **Error path scenarios**: 4 (44%) -- exceeds 40% target
- **Walking skeletons**: 1 (running, passes)
- **Skipped scenarios**: 8 (to be enabled one at a time during DELIVER)

## Story Coverage

| Story | Scenarios | Coverage |
|-------|-----------|----------|
| US-BR-01 | 1, 2, 3 | Binary resolves from plugin dir; works in local dev and arbitrary project dirs |
| US-BR-02 | 4, 5, 6, 7 | Missing binary errors for sparql_query and wikidata_query; distinguishable from other errors; no internal path leakage |
| US-BR-03 | 8, 9 | Source resolution unchanged; URL passthrough unchanged |

## Implementation Sequence (one-at-a-time)

1. Scenario 1 (walking skeleton) -- already enabled, passes
2. Scenario 2 (core fix) -- remove `@skip`, implement `_io.resolveBinaryPath` in production code
3. Scenario 3 (arbitrary project dir) -- remove `@skip`, should pass with the fix from step 2
4. Scenario 4 (missing binary error) -- remove `@skip`, implement error that says "comunica-sparql-file binary not found" and suggests "reinstall the Graphmind plugin"
5. Scenario 5 (wikidata missing binary) -- remove `@skip`, same error message via shared error handling
6. Scenario 6 (syntax error distinction) -- remove `@skip`, verify syntax errors don't mention "binary not found"
7. Scenario 7 (plugin path, not project path) -- remove `@skip`, verify error shows expected binary path but not the user's project directory
8. Scenario 8 (source resolution regression) -- remove `@skip`, verify source paths unchanged
9. Scenario 9 (URL + binary independence) -- remove `@skip`, verify both assertions

## Driving Ports

All scenarios invoke production code through:
- `sparqlQuery.execute(args, context)` -- primary driving port
- `wikidataQuery.execute(args, context)` -- delegation path (scenario 5)

## Test Infrastructure Notes

- Walking skeleton uses real execution (real binary, real fixture files, real Comunica)
- `@mock-remote` scenarios mock `_io.execFileAsync` to avoid network calls while capturing the binary path
- Missing binary scenarios configure `_io.resolveBinaryPath` to return a non-existent path
- The existing hooks workaround (resolving binary from PROJECT_ROOT) will need updating after the fix is applied -- the hooks should delegate to `_io.resolveBinaryPath` instead of manually constructing the binary path

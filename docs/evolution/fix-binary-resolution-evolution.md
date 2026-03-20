# Evolution Record: fix-binary-resolution

## Summary

Fixed the Comunica binary resolution mechanism in the Graphmind plugin. The binary path was incorrectly resolved relative to the user's project directory (`context.directory`) instead of the plugin's installation directory. The fix uses `import.meta.url` + `fileURLToPath` + `dirname` to resolve relative to the plugin module.

## Changes

### Production Code

**src/sparql-query.ts**:
- Added `fileURLToPath` import from `node:url` and `dirname` from `node:path`
- Added module-level constant `BINARY_PATH` computed via `dirname(fileURLToPath(import.meta.url))` + path traversal to `node_modules/.bin/comunica-sparql-file`
- Added `resolveBinaryPath` to the `_io` effect boundary (returns `BINARY_PATH`)
- Replaced `join(context.directory, "node_modules", ".bin", "comunica-sparql-file")` with `_io.resolveBinaryPath()` in `execute()`
- Added binary existence check before any work (writes query file, processes sources): throws clear error "comunica-sparql-file binary not found at {path}. Please reinstall the Graphmind plugin."

### Test Infrastructure

**tests/acceptance/query-local-rdf/bug-binary-resolution.feature**:
- 9 acceptance scenarios covering binary resolution (3 stories):
  - US-BR-01: Binary resolves from plugin dir, not project dir (3 scenarios)
  - US-BR-02: Clear error when binary is missing (4 scenarios)
  - US-BR-03: Source resolution unchanged, binary independent (2 scenarios)

**tests/acceptance/query-local-rdf/steps/support/hooks.ts**:
- Simplified: removed manual `PROJECT_ROOT` binary resolution for non-mock scenarios
- Production code now handles binary resolution correctly via `import.meta.url`
- Mock interception retained for `@mock-remote` scenarios only
- Lazy evaluation for `resolveBinaryPath` override (missing-binary scenarios)

**src/sparql-query.spec.ts**:
- Updated binary path test: asserts path does NOT contain `context.directory`
- Added binary existence check tests (missing binary error, no temp file written)

## Quality Gates

| Gate | Result |
|------|--------|
| Roadmap review | Approved |
| TDD (5 steps, 5-phase each) | All COMMIT/PASS |
| Adversarial review | Approved (no defects) |
| Mutation testing | 87.04% (> 80% threshold) |
| DES integrity | All 5 steps verified |

## Test Counts

- Unit tests: 103 (65 in sparql-query.spec.ts)
- Acceptance scenarios: 32 (queryLocalRdf) + 30 (queryWikidata) = 62

## Design Decisions Referenced

- ADR-007: Binary resolution mechanism (import.meta.url)
- ADR-008: Binary path testability (_io.resolveBinaryPath)
- DW-D6: Path traversal depth (one level up from module dir)
- DW-D7: Hoisting edge case accepted (direct dependency)

## Date

2026-03-20

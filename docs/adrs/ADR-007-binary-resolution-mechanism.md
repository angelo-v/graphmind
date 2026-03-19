# ADR-007: Binary Resolution Mechanism for ESM Plugin

## Status

Accepted

## Context

The `sparql_query` tool resolves the `comunica-sparql-file` binary path using `join(context.directory, "node_modules", ".bin", "comunica-sparql-file")`. `context.directory` is the user's project directory, provided by the OpenCode runtime. When the plugin is installed via npm (in `~/.config/opencode/node_modules/graphmind/` or `.opencode/node_modules/graphmind/`), the binary lives in the **plugin's** `node_modules`, not the user's project. This causes a "file not found" error for every npm-installed user.

The project is ESM (`"type": "module"` in package.json, `"module": "ES2022"` in tsconfig), so CommonJS mechanisms like `__dirname` are not directly available.

Quality attributes driving this decision:
- **Correctness**: Binary must be found in all installation scenarios (local dev, global config, project `.opencode`)
- **Simplicity**: Minimal code change -- this is a bug fix, not a redesign
- **Compatibility**: Must work with Node.js >= 18.0.0 and ESM
- **Testability**: Must be overridable in tests (consistent with existing `_io` pattern)

## Decision

Use `import.meta.url` with `fileURLToPath` and `dirname` to derive the binary path relative to the module's own location at module load time.

The path is computed once as a module-level constant: `dirname(fileURLToPath(import.meta.url))` yields the directory containing `sparql-query.ts` (or `sparql-query.js` when compiled). From there, `join(.., "node_modules", ".bin", "comunica-sparql-file")` reaches the package root's `node_modules/.bin/`.

The constant is wrapped in `_io.resolveBinaryPath()` for test injection (see ADR-008).

## Alternatives Considered

### Alternative 1: `createRequire(import.meta.url)` + `require.resolve`

Create a CommonJS `require` function from the ESM context using `node:module`'s `createRequire`, then use `require.resolve("@comunica/query-sparql-file/bin/comunica-sparql-file.js")` to find the binary entry point.

**Evaluation**:
- Handles npm hoisting correctly (Node's module resolution walks up `node_modules` directories)
- More robust for edge cases (monorepos, pnpm, yarn PnP)
- Requires importing `createRequire` from `node:module` (new import)
- Resolves to the `.js` entry point, not the `.bin` symlink -- may need to find the bin entry differently
- More complex: `createRequire` is a CJS bridge in ESM context, adds conceptual overhead
- Resolves the module's main entry, not necessarily the CLI binary -- would need to parse package.json `bin` field or hardcode a path into the package internals

**Rejected because**: Over-engineered for this use case. Graphmind declares `@comunica/query-sparql-file` as a direct dependency, so npm places it in the package's own `node_modules`. The simpler `import.meta.url` approach works. If hoisting issues arise in practice, upgrading to `createRequire` is a straightforward change.

### Alternative 2: `process.argv[1]` or `process.execPath` based resolution

Derive the plugin location from the Node.js process entry point.

**Evaluation**:
- `process.argv[1]` is the entry script, not the plugin module
- Would point to the OpenCode runtime, not the Graphmind plugin
- Not reliable for finding a dependency's binary

**Rejected because**: These point to the host process, not the plugin. Fundamentally wrong approach.

### Alternative 3: Resolve at each invocation using `context` metadata

Add a plugin-install-path field to the OpenCode context and use it at each invocation.

**Evaluation**:
- Would require changes to the OpenCode plugin API
- Plugin install path is not currently provided in `ToolContext`
- Depends on upstream OpenCode changes

**Rejected because**: Requires upstream API changes. The fix must work with the current OpenCode plugin interface.

## Consequences

### Positive

- Binary found correctly in all 3 installation scenarios (local dev, global config, project `.opencode`)
- Zero new npm dependencies -- uses only Node.js built-in modules (`node:url`, `node:path`)
- `import.meta.url` is a stable ESM feature, available since Node.js 12 (well within the >= 18 requirement)
- `fileURLToPath` is already imported in the module (`node:url` import exists); `dirname` is from `node:path` (already imported as `join`, `resolve`, `relative`)
- Resolved once at module load -- no per-invocation overhead
- Minimal code change: ~5 lines added/changed

### Negative

- Does not handle npm hoisting edge cases (e.g., if `@comunica/query-sparql-file` is hoisted to a parent `node_modules`). This is unlikely for a direct dependency but possible in monorepo setups. Documented as a known limitation with a clear upgrade path (`createRequire`).
- Path traversal (`..`) is fragile if the module's location relative to `package.json` changes (e.g., if `outDir` changes depth). Currently both `src/` and `dist/` are one level below package root, so `join(.., ...)` works for both.

## Notes

- The `import.meta.url` value in tests (vitest) points to the source `.ts` file, not the compiled `.js` file. This is fine because tests override `_io.resolveBinaryPath` anyway.
- If the project later adds a `dist/esm/` output directory (two levels deep), the path traversal would need updating. This is flagged as a maintenance note for the software-crafter.

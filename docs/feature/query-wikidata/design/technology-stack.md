# Technology Stack -- query-wikidata

## Runtime Dependencies

| Technology             | Version   | Purpose           | License    | Rationale                                                                  |
| ---------------------- | --------- | ----------------- | ---------- | -------------------------------------------------------------------------- |
| Node.js                | >=18.0.0  | Runtime           | MIT        | Already required by OpenCode; `execFile` available since Node.js 0.1.x     |
| TypeScript             | ^5.9.3    | Language          | Apache-2.0 | Already in use; strict mode enabled                                        |
| @comunica/query-sparql | ^5.1.3    | SPARQL engine CLI | MIT        | Provides `comunica-sparql` binary; only dependency beyond plugin framework |
| @opencode-ai/plugin    | \* (peer) | Plugin framework  | MIT        | Provides `tool()` factory, Zod schemas, ToolContext type                   |

## Dev Dependencies

| Technology        | Version | Purpose       | License | Rationale                                         |
| ----------------- | ------- | ------------- | ------- | ------------------------------------------------- |
| Vitest            | ^4.1.0  | Test runner   | MIT     | Already in use; supports ESM, vi.mock, vi.hoisted |
| @vitest/ui        | ^4.1.0  | Test UI       | MIT     | Already in use; visual test exploration           |
| ESLint            | ^10.0.3 | Linting       | MIT     | Already in use                                    |
| typescript-eslint | ^8.57.0 | TS lint rules | MIT     | Already in use                                    |
| Prettier          | ^3.8.1  | Formatting    | MIT     | Already in use                                    |
| rimraf            | ^6.1.3  | Clean builds  | ISC     | Already in use for `dist/` cleanup                |

## No New Dependencies Required

The hardening feature requires **zero new dependencies**. The migration from `exec` to `execFile` uses `node:child_process` which is already imported. The only change is which function is imported.

### Considered and Rejected

| Technology                 | Purpose                   | Rejection Rationale                                                                                |
| -------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| shell-escape / shell-quote | Safe shell escaping       | Unnecessary -- `execFile` bypasses the shell entirely, eliminating the need for escaping libraries |
| uuid / nanoid              | Unique temp file names    | Unnecessary -- `Date.now()` is sufficient for single-user plugin (decision from DISCUSS wave)      |
| tmp / tmp-promise          | Managed temp files        | Over-engineering -- `writeFile` + `unlink` with try/finally is simpler and already working         |
| dependency-cruiser         | Architectural enforcement | Viable but heavy for 3 source files; ESLint import rules are sufficient                            |

## Node.js Built-in Modules Used

| Module               | Import                | Purpose                                     |
| -------------------- | --------------------- | ------------------------------------------- |
| `node:child_process` | `execFile`            | CLI process execution (changed from `exec`) |
| `node:util`          | `promisify`           | Wrap `execFile` callback API as Promise     |
| `node:fs/promises`   | `writeFile`, `unlink` | Temp file create/delete                     |
| `node:path`          | `join`                | Binary and temp file path construction      |
| `node:os`            | `tmpdir`              | OS temp directory resolution                |

## Build and Distribution

- **Build**: `tsc` compiles `src/` to `dist/` (ES2022 target, ESM output)
- **Distribution**: npm package (`graphmind`) with `dist/` and type declarations
- **No bundler needed**: Plugin is loaded by OpenCode from `node_modules`

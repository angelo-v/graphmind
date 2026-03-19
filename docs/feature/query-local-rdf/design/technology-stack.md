# Technology Stack -- query-local-rdf

## Runtime Dependencies

| Technology             | Version   | Purpose           | License    | Rationale                                                                            |
| ---------------------- | --------- | ----------------- | ---------- | ------------------------------------------------------------------------------------ |
| Node.js                | >=18.0.0  | Runtime           | MIT        | Already required; `URL.canParse()` available since 18.17, `pathToFileURL` since 10.x |
| TypeScript             | ^5.9.3    | Language          | Apache-2.0 | Already in use; strict mode enabled                                                  |
| @comunica/query-sparql | ^5.1.3    | SPARQL engine CLI | MIT        | Provides `comunica-sparql` binary; handles file:// URL sources natively              |
| @opencode-ai/plugin    | \* (peer) | Plugin framework  | MIT        | Provides `tool()` factory, Zod schemas, ToolContext type                             |

## Dev Dependencies

| Technology            | Version | Purpose              | License    | Rationale                           |
| --------------------- | ------- | -------------------- | ---------- | ----------------------------------- |
| Vitest                | ^4.1.0  | Test runner          | MIT        | Already in use                      |
| @vitest/ui            | ^4.1.0  | Test UI              | MIT        | Already in use                      |
| @cucumber/cucumber    | ^12.7.0 | Acceptance tests     | MIT        | Already in use                      |
| tsx                   | ^4.21.0 | TypeScript execution | MIT        | Already in use for acceptance tests |
| ESLint                | ^10.0.3 | Linting              | MIT        | Already in use                      |
| typescript-eslint     | ^8.57.0 | TS lint rules        | MIT        | Already in use                      |
| Prettier              | ^3.8.1  | Formatting           | MIT        | Already in use                      |
| rimraf                | ^6.1.3  | Clean builds         | ISC        | Already in use                      |
| @stryker-mutator/core | ^9.6.0  | Mutation testing     | Apache-2.0 | Already in use                      |

## No New Dependencies Required

This feature requires **zero new dependencies**. All functionality uses Node.js built-in modules and existing project dependencies.

### Node.js Built-in Modules Used

| Module               | Import                  | Purpose                                | New?           |
| -------------------- | ----------------------- | -------------------------------------- | -------------- |
| `node:child_process` | `execFile`              | CLI process execution                  | Existing       |
| `node:util`          | `promisify`             | Wrap callbacks as Promise              | Existing       |
| `node:fs/promises`   | `writeFile`, `unlink`   | Temp file create/delete                | Existing       |
| `node:fs/promises`   | `access`                | File existence validation              | **New import** |
| `node:fs`            | `constants`             | `F_OK` flag for access check           | **New import** |
| `node:path`          | `join`                  | Binary and temp file path construction | Existing       |
| `node:path`          | `resolve`, `isAbsolute` | Relative path resolution               | **New import** |
| `node:os`            | `tmpdir`                | OS temp directory resolution           | Existing       |
| `node:url`           | `pathToFileURL`         | Convert file path to file:// URL       | **New import** |

### Considered and Rejected

| Technology        | Purpose                        | Rejection Rationale                                                                                                                                                      |
| ----------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| file-url (npm)    | Convert paths to file:// URLs  | Unnecessary -- `pathToFileURL` from `node:url` is built-in, handles edge cases (spaces, Unicode, Windows drive letters), and is maintained by the Node.js project itself |
| fs-extra (npm)    | Enhanced filesystem operations | Unnecessary -- `fs.access` from `node:fs/promises` is sufficient for existence checks                                                                                    |
| valid-url (npm)   | URL validation                 | Unnecessary -- `URL.canParse()` is built-in since Node.js 18.17                                                                                                          |
| is-absolute (npm) | Path type detection            | Unnecessary -- `path.isAbsolute()` is built-in                                                                                                                           |

## Node.js Version Consideration

The `URL.canParse()` static method was introduced in Node.js 18.17.0 (July 2023). The project requires `>=18.0.0` in `package.json`. Two options:

1. Bump minimum to `>=18.17.0` -- explicitly requires the version that has `URL.canParse()`
2. Keep `>=18.0.0` -- the feature still works on 18.0-18.16 if the crafter uses a fallback (try-catch `new URL()`) for those edge versions

Given that Node.js 18 reached end-of-life in April 2025 and the project targets active Node.js versions, this is a low-risk consideration. The crafter may decide to bump the minimum version or implement a fallback. See [ADR-003](../../adrs/ADR-003-source-classification-strategy.md) for details.

## Build and Distribution

- **Build**: `tsc` compiles `src/` to `dist/` (ES2022 target, ESM output) -- unchanged
- **Distribution**: npm package (`graphmind`) with `dist/` and type declarations -- unchanged
- **No bundler needed**: Plugin loaded by OpenCode from `node_modules` -- unchanged

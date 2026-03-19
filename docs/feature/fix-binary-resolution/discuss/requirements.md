# Requirements -- fix-binary-resolution

## Feature Summary

The Graphmind plugin must resolve the `comunica-sparql-file` binary from its own installation directory, not from the user's project directory (`context.directory`). This is a bug fix that unblocks all npm-installed users.

## Functional Requirements

### FR-1: Binary Resolution Independence

The path to the `comunica-sparql-file` binary must be resolved relative to the plugin's own installation location, not relative to `context.directory`.

**Rationale**: `context.directory` points to the user's project directory. When the plugin is installed via npm in OpenCode's global config, the binary lives in the OpenCode cache's `node_modules`, not the user's project.

### FR-2: Dual Installation Support

The binary resolution mechanism must work correctly in both scenarios:

1. **Local development**: Plugin run from a cloned repository where `node_modules` is in the repo root.
2. **npm installation**: Plugin installed via npm in OpenCode's global or project-level config, where `node_modules` is in the OpenCode cache or `.opencode` directory.

### FR-3: Source Resolution Unchanged

The fix must not alter how source file paths are resolved. Local RDF file paths in the `sources` parameter must continue to resolve against `context.directory`.

### FR-4: Error Clarity for Missing Binary

When the binary cannot be found at the resolved location (e.g., corrupted npm install), the error message should be clear and actionable.

## Non-Functional Requirements

### NFR-1: No New Dependencies

The fix should use Node.js built-in mechanisms for module-relative path resolution. No additional npm dependencies.

### NFR-2: ESM Compatibility

The plugin uses ESM (`"type": "module"` in package.json). The resolution mechanism must be compatible with ES modules.

### NFR-3: Test Independence

Tests that stub `context.directory` to a non-existent path (e.g., `/test/project`) must still pass if binary resolution is correct, since binary resolution no longer depends on `context.directory`.

## Constraints

- Must not change the public tool API (arguments, return values)
- Must not change the plugin registration interface
- Must remain compatible with Node.js >= 18.0.0
- Must maintain backwards compatibility with all existing URL-based queries
- The `cwd` option passed to `execFile` may still use `context.directory` -- only the binary path changes

## Acceptance Summary

- 3 user stories, 7 UAT scenarios total
- Estimated effort: 2 days
- Bounded context: sparql_query.ts (single file change)

# Shared Artifacts Registry -- fix-binary-resolution

## Artifacts

### comunica-binary-path

| Property | Value |
|----------|-------|
| ID | comunica-binary-path |
| Type | string (absolute file path) |
| Source | binary resolution logic in sparql_query |
| Consumers | sparql_query execute(), wikidata_query (via sparql_query) |
| Single source of truth | Yes -- resolved once per query execution |
| Description | Absolute path to the `comunica-sparql-file` binary. Must be resolved relative to the plugin's own installation directory, not context.directory. |

**Current (broken)**:
```
join(context.directory, "node_modules", ".bin", "comunica-sparql-file")
```

**Fixed**: Resolved relative to the plugin's own module location (e.g., `__dirname`, `import.meta.url`, or `require.resolve`).

### context-directory

| Property | Value |
|----------|-------|
| ID | context-directory |
| Type | string (absolute file path) |
| Source | OpenCode runtime (ToolContext) |
| Consumers | sparql_query (for source path resolution ONLY) |
| Single source of truth | Yes -- provided by OpenCode per invocation |
| Description | The user's project directory. Used for resolving local RDF file paths in the `sources` parameter. NOT used for resolving the Comunica binary. |

**Key distinction**: After the fix, `context.directory` is used ONLY for source file path resolution. Binary resolution uses a separate mechanism tied to the plugin's own installation location.

## Integration Checkpoints

| Checkpoint | Artifact | Validation |
|------------|----------|------------|
| IC-1 | comunica-binary-path | Binary exists and is executable at resolved path |
| IC-2 | context-directory | Source file paths resolve correctly against project directory |
| IC-3 | (independence) | Binary resolution and source resolution are independent; changing one does not affect the other |

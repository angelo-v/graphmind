# Story Map -- fix-binary-resolution

## Backbone (User Activities)

```
INSTALL PLUGIN --> USE TOOL --> BINARY RESOLVED --> QUERY EXECUTES
```

## Story Map

```
Activity:    BINARY RESOLUTION        ERROR CLARITY             SEPARATION OF CONCERNS
             ~~~~~~~~~~~~~~~~~        ~~~~~~~~~~~~~             ~~~~~~~~~~~~~~~~~~~~~~
Walking      US-BR-01                 US-BR-02                  US-BR-03
Skeleton:    Resolve Comunica         Clear error when          Binary resolution
             binary relative to       Comunica binary is        independent of source
             plugin installation      missing or broken         path resolution
             directory, not
             context.directory
```

## Walking Skeleton

The minimum end-to-end slice that fixes the bug:

1. **US-BR-01**: Resolve the `comunica-sparql-file` binary relative to the plugin's own installation directory instead of `context.directory`. This is the core fix.
2. **US-BR-02**: When the binary cannot be found at the resolved location, produce a clear error that guides the developer toward reinstallation.
3. **US-BR-03**: Ensure that binary resolution (plugin installation dir) and source path resolution (`context.directory`) remain independent -- changing the binary resolution must not break existing local file path resolution.

All three stories together deliver: "Plugin installed from npm resolves its own binary correctly, produces clear errors when the binary is missing, and continues to resolve source file paths against the user's project directory."

## Release Slicing

### Release 1 (Walking Skeleton) -- Binary Resolution Fix

| Story | Outcome | Effort |
|-------|---------|--------|
| US-BR-01 | Binary resolved from plugin install dir; works in local dev AND npm install | 1 day |
| US-BR-02 | Missing binary produces clear, actionable error | 0.5 days |
| US-BR-03 | Source path resolution unchanged; binary and source resolution are independent | 0.5 days |

## Scope Assessment: PASS -- 3 stories, 1 bounded context (sparql_query), estimated 2 days

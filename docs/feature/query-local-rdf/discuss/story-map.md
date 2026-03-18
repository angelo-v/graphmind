# Story Map -- query-local-rdf

## Backbone (User Activities)

```
ACCEPT LOCAL PATHS --> RESOLVE PATHS --> VALIDATE FILES --> CONVERT TO URLs --> MIX SOURCES
```

## Story Map

```
Activity:    ACCEPT LOCAL PATHS    RESOLVE PATHS         VALIDATE FILES        CONVERT & MIX
             ~~~~~~~~~~~~~~~~~~    ~~~~~~~~~~~~~~        ~~~~~~~~~~~~~~        ~~~~~~~~~~~~~
Walking      US-LR-01             US-LR-02              US-LR-03              US-LR-04
Skeleton:    Accept local file     Resolve relative      Pre-validate file     Convert file paths
             paths in sources      paths against         existence with        to file:// URLs
             (drop .url()          project directory     clear error           for Comunica
             validation)           (context.directory)   messages

Release 2:                                                                     US-LR-05
                                                                               Mixed sources:
                                                                               local files +
                                                                               remote URLs
                                                                               in one query
```

## Walking Skeleton

The minimum end-to-end slice that delivers the core behavior:

1. **US-LR-01**: sparql_query accepts local file paths in the sources parameter (schema change from `.url()` to `.string()`)
2. **US-LR-02**: Relative paths resolve against the project directory so the AI can use short paths
3. **US-LR-03**: Missing files produce a clear error before Comunica runs (fast fail)
4. **US-LR-04**: File paths are converted to file:// URLs so Comunica can read them

These four stories together deliver: "AI passes a local file path to sparql_query, the path is resolved, the file is validated, and Comunica queries it via file:// URL."

## Release Slicing

### Release 1 (Walking Skeleton) -- Local File Query End-to-End

| Story | Outcome | Effort |
|-------|---------|--------|
| US-LR-01 | AI can pass local file paths as sources without validation error | 0.5 days |
| US-LR-02 | AI can use relative paths; tool resolves them against project directory | 0.5 days |
| US-LR-03 | AI gets clear "file not found" error before Comunica runs | 0.5 days |
| US-LR-04 | File paths converted to file:// URLs; Comunica queries local files successfully | 0.5 days |

### Release 2 -- Mixed Source Queries

| Story | Outcome | Effort |
|-------|---------|--------|
| US-LR-05 | AI can combine local files and remote URLs in a single query | 0.5 days |

## Scope Assessment: PASS -- 5 stories, 1 bounded context (sparql_query), estimated 2.5 days

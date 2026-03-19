# Prioritization -- fix-binary-resolution

## Priority: CRITICAL / P0

This is a blocking bug that prevents ALL usage of the Graphmind plugin when installed from npm, which is the primary distribution channel.

## Impact Assessment

| Dimension | Assessment |
|-----------|------------|
| Users affected | 100% of npm-installed users (the primary distribution channel) |
| Severity | Critical -- plugin completely unusable |
| Workaround | None except cloning the repo and running from source |
| Revenue impact | Blocks all adoption via npm (lean-canvas.md: "npm registry" is the primary channel) |
| Discovery impact | Blocks OPP-1 (cross-session memory) and all future features |

## Story Priority Order

All stories are in a single release (walking skeleton). Within the release:

| Priority | Story | Rationale |
|----------|-------|-----------|
| 1 | US-BR-01 | Core fix -- without this, nothing works |
| 2 | US-BR-03 | Regression guard -- must verify source resolution is unaffected |
| 3 | US-BR-02 | Error clarity -- improves diagnostics for edge cases |

## Dependencies

```
US-BR-01 (core fix)
  |
  +---> US-BR-03 (verify source resolution unaffected -- can be done in parallel)
  |
  +---> US-BR-02 (error clarity -- can be done in parallel)
```

US-BR-01 is the prerequisite. US-BR-02 and US-BR-03 can be implemented and tested independently once US-BR-01 establishes the resolution mechanism.

## Delivery Recommendation

Ship all three stories as a single patch release (v0.1.1). This is a targeted bug fix, not a feature addition. The scope is minimal and well-contained within `sparql_query.ts`.

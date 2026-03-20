# Story Map -- built-in-skills

## Backbone (User Activities)

```
AUTHOR SKILLS --> PACKAGE SKILLS --> DOCUMENT SKILLS --> CONFIGURE SKILLS PATH --> USE SKILLS
```

## Story Map

```
Activity:    AUTHOR SKILLS         PACKAGE SKILLS        DOCUMENT SKILLS       CONFIGURE PATH        USE SKILLS
             ~~~~~~~~~~~~~         ~~~~~~~~~~~~~~        ~~~~~~~~~~~~~~~       ~~~~~~~~~~~~~~        ~~~~~~~~~~
Walking      US-BS-01              US-BS-02              US-BS-03              (user action)         (existing
Skeleton:    Create skill files    Include skills/ in    Document skills                             OpenCode
             with frontmatter     package.json files    and config snippet                          skill tool)
             in skills/ dir       array for npm         in README
                                  publish
```

## Walking Skeleton

The minimum end-to-end slice that delivers the core behavior:

1. **US-BS-01**: Plugin author creates SKILL.md files with valid frontmatter in a `skills/` directory inside the npm package, following OpenCode's skill file format and using namespaced names (e.g., `graphmind-sparql-patterns`)
2. **US-BS-02**: Plugin author adds `"skills"` to the `files` array in `package.json` so npm includes the directory when publishing
3. **US-BS-03**: Plugin README documents available skills and the `opencode.json` config snippet needed to enable them

These three stories together deliver: "Plugin author ships skills in the npm package, and the plugin user finds setup instructions in the README."

Note: skill loading and use rely on OpenCode's existing built-in `skill` tool. No new code is needed for that part -- only configuration by the user.

## Release Slicing

### Release 1 (Walking Skeleton) -- Ship and Discover Plugin Skills

| Story | Outcome | Effort |
|-------|---------|--------|
| US-BS-01 | Plugin ships SKILL.md files in npm package under skills/ | 1 day |
| US-BS-02 | npm publish includes skills directory; users get files on install | 0.5 days |
| US-BS-03 | README documents available skills and configuration instructions | 0.5 days |

## Scope Assessment: PASS -- 3 stories, 1 bounded context (graphmind plugin), estimated 2 days

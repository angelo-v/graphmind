# Prioritization -- built-in-skills

## Priority Order

| Priority | Story | Rationale |
|----------|-------|-----------|
| 1 | US-BS-01: Create Skill Files | Foundation -- nothing else works without skill files existing |
| 2 | US-BS-02: Package Skills for npm | Delivery -- skill files must be in the published package |
| 3 | US-BS-03: Document Skills in README | Discovery -- user needs to know skills exist and how to configure them |

## Sequencing Rationale

Strictly ordered: you cannot package files that do not exist (US-BS-01 before US-BS-02), and you cannot document skills that are not packaged (US-BS-02 before US-BS-03). All three could be done in sequence by one person in 2 days.

## Dependencies

| Story | Depends On | External? |
|-------|-----------|-----------|
| US-BS-01 | OpenCode skill format spec (SKILL.md + frontmatter) | No -- documented, stable |
| US-BS-02 | US-BS-01 | No |
| US-BS-03 | US-BS-01 | No |

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| User may not know the resolved path where OpenCode cached the plugin | User cannot configure skills.paths correctly | README documents how to find the path (e.g., check node_modules or OpenCode cache) |
| Skill name collision with user's local skills | User gets unexpected skill content | Namespace all skill names with "graphmind-" prefix (US-BS-01) |
| No programmatic skill registration in plugin API | Must use filesystem-based workaround | This is the accepted approach; monitor OpenCode for future API additions |

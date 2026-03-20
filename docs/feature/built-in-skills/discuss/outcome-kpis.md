# Outcome KPIs -- built-in-skills

## Feature-Level Outcome

**North Star**: Plugin users get domain-specific agent skills alongside tools in a single npm install, reducing the gap between tool availability and effective tool usage.

**Opportunity**: OPP-1 -- Cross-session memory (skills encode persistent domain knowledge that agents load on demand)

## Story-Level KPIs

### US-BS-01: Create Skill Files

| Dimension | Value |
|-----------|-------|
| Who | Plugin author (Angelo) |
| Does what | Ships domain expertise as loadable skill files |
| By how much | At least 1 skill file with valid frontmatter and meaningful content (target: 2) |
| Measured by | Skill file format validation + content review |
| Baseline | Zero skills shipped; domain knowledge undocumented |

### US-BS-02: Include Skills in npm Package

| Dimension | Value |
|-----------|-------|
| Who | Plugin user (Maya, after installing) |
| Does what | Gets skill files on disk alongside tool code |
| By how much | 100% of published SKILL.md files present in installed package |
| Measured by | npm pack dry-run listing + post-install directory check |
| Baseline | Skills directory not in published package |

### US-BS-03: Log Skills Path at Startup

| Dimension | Value |
|-----------|-------|
| Who | Plugin user (Maya) |
| Does what | Discovers plugin skills and configuration path from startup logs |
| By how much | 100% of users who check logs see skills path and config snippet |
| Measured by | Presence of skills log message when skills directory exists |
| Baseline | No log message about skills |

### US-BS-04: Validate Skill Files at Startup

| Dimension | Value |
|-----------|-------|
| Who | Plugin author (Angelo) and plugin user (Maya) |
| Does what | Gets early feedback about malformed skill files |
| By how much | 100% of frontmatter validation issues caught at startup |
| Measured by | Warning log presence for each validation failure type |
| Baseline | No validation; malformed skills fail silently |

## Aggregate Metrics

| Metric | Target |
|--------|--------|
| Total acceptance scenarios | 15 |
| Stories passing DoR | 4/4 |
| Skills shipped with plugin | At least 1 (target: 2) |
| Configuration steps for user | 1 (add skills.paths to opencode.json) |
| New tools required | 0 (uses existing OpenCode skill tool) |
| API changes to OpenCode | 0 (works within existing skills.paths mechanism) |

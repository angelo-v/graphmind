# Requirements -- built-in-skills

## Feature Summary

The Graphmind plugin ships reusable agent skills (SKILL.md instruction files) alongside its tools in the npm package. Users configure a single `skills.paths` entry to make plugin-provided skills discoverable by OpenCode agents.

## Functional Requirements

### FR-1: Skill File Authoring

The plugin includes SKILL.md files with valid YAML frontmatter (`name`, `description`) in a `skills/` directory, following OpenCode's skill file format. Skill names are namespaced with `graphmind-` prefix.

**Traces to**: US-BS-01

### FR-2: npm Package Distribution

The `skills/` directory is included in the `files` array of `package.json` so that `npm publish` ships skill files alongside compiled tool code.

**Traces to**: US-BS-02

### FR-3: Skills Path Discovery at Startup

The plugin resolves its own installation path at startup, checks for a `skills/` subdirectory, and logs the absolute path along with a copy-paste config snippet for `opencode.json`. If no skills directory exists, no skills-related log is emitted.

**Traces to**: US-BS-03

### FR-4: Skill File Validation at Startup

The plugin validates each SKILL.md file's frontmatter at startup: required fields present, name matches directory name, name follows pattern. Validation failures produce warnings; the plugin still initializes.

**Traces to**: US-BS-04

## Non-Functional Requirements

### NFR-1: Zero Upstream Changes

The feature works entirely within OpenCode's existing `skills.paths` mechanism. No changes to `@opencode-ai/plugin` API or OpenCode core are required.

### NFR-2: Graceful Degradation

If skills are not configured by the user, all existing plugin tools continue to work normally. Skills are additive, not required.

### NFR-3: Naming Convention

All plugin-provided skills use `graphmind-` prefix to avoid collisions with user-defined or other plugin skills.

## Constraints

- OpenCode plugins cannot register skills programmatically (no `skill` property in `Hooks` interface)
- Skills are discovered from filesystem paths configured in `opencode.json`
- npm plugins may be cached at `~/.cache/opencode/node_modules/` rather than project-local `node_modules/`
- Skill file format is dictated by OpenCode: `skills/{name}/SKILL.md` with YAML frontmatter

## Completeness Score: 0.97

All functional paths covered. Minor gap: no mechanism to auto-configure `skills.paths` (requires upstream API change).

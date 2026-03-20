# Shared Artifacts Registry -- built-in-skills

## Artifacts

### SA-1: Skill File (SKILL.md)

| Field | Value |
|-------|-------|
| ID | skill-file |
| Type | Markdown file with YAML frontmatter |
| Source of truth | Plugin author (creates in skills/{name}/SKILL.md) |
| Consumers | npm package, OpenCode skill discovery, AI agent |
| Validation | Frontmatter: name (1-64 chars, ^[a-z0-9]+(-[a-z0-9]+)*$), description (1-1024 chars) |
| Lifecycle | Created by author, packaged by npm, installed to user's node_modules, discovered by OpenCode, loaded by agent |

### SA-2: Skills Directory Path

| Field | Value |
|-------|-------|
| ID | skills-directory-path |
| Type | string (filesystem path, absolute or relative) |
| Source of truth | Plugin startup hook (resolves and logs the path) |
| Consumers | opencode.json skills.paths config, OpenCode skill discovery |
| Resolution | Resolved from plugin installation location at runtime |
| Lifecycle | Computed at plugin startup, logged to user, manually added to config |

### SA-3: Skill Name

| Field | Value |
|-------|-------|
| ID | skill-name |
| Type | string |
| Source of truth | SKILL.md frontmatter "name" field |
| Consumers | OpenCode skill system, AI agent (when calling skill tool) |
| Convention | Namespaced with plugin prefix: "graphmind-{name}" |
| Validation | Pattern ^[a-z0-9]+(-[a-z0-9]+)*$, 1-64 characters |

### SA-4: Plugin Log Context

| Field | Value |
|-------|-------|
| ID | plugin-log-context |
| Type | PluginInput object |
| Source of truth | OpenCode plugin runtime |
| Consumers | Plugin startup hook (for logging) |
| Key fields | client.app.log(), directory (for path resolution) |

### SA-5: opencode.json Configuration

| Field | Value |
|-------|-------|
| ID | opencode-json-config |
| Type | JSON file |
| Source of truth | Plugin user (edits manually) |
| Consumers | OpenCode runtime (plugin loading, skill discovery) |
| Relevant keys | plugin (array of plugin names), skills.paths (array of directory paths) |

### SA-6: package.json Files Array

| Field | Value |
|-------|-------|
| ID | package-json-files |
| Type | JSON array in package.json |
| Source of truth | Plugin author |
| Consumers | npm publish (determines what goes in tarball) |
| Required entries | "dist" (existing), "skills" (new), "README.md", "LICENSE" |

## Integration Checkpoints

| Checkpoint | Artifact | Validation |
|------------|----------|------------|
| IC-1 | skill-file | SKILL.md exists with valid YAML frontmatter (name + description) |
| IC-2 | package-json-files | "skills" is in the files array |
| IC-3 | skills-directory-path | Path logged at startup resolves to directory containing SKILL.md files |
| IC-4 | skill-name | Name follows ^[a-z0-9]+(-[a-z0-9]+)*$ pattern and has "graphmind-" prefix |
| IC-5 | opencode-json-config | skills.paths contains the correct path to plugin's skills directory |
| IC-6 | skill-file | Skill loadable by OpenCode's built-in skill tool after configuration |

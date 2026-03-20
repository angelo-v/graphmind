<!-- markdownlint-disable MD024 -->

# User Stories -- built-in-skills

## US-BS-01: Create Skill Files for Plugin Distribution

### Problem

Angelo is a plugin author who has built Graphmind with `sparql_query` and `wikidata_query` tools, but his users' AI agents lack the domain knowledge to use these tools effectively. The agents construct poorly formed SPARQL queries, miss common RDF patterns, and do not know ontology conventions that Angelo has internalized over years. Angelo wants to encode this domain expertise into reusable instruction files that ship with his plugin, so every user benefits from his knowledge without writing their own custom prompts.

### Who

- Plugin author | Maintains Graphmind npm package | Wants to share domain expertise with plugin users' agents

### Solution

The plugin includes SKILL.md files with YAML frontmatter in a `skills/` directory inside the npm package. Each skill follows OpenCode's skill file format: a subdirectory named after the skill containing a `SKILL.md` file with `name` and `description` in the frontmatter. Skill names are namespaced with the `graphmind-` prefix to avoid collisions.

### Domain Examples

#### 1: SPARQL Patterns Skill -- Happy Path

Angelo creates `skills/graphmind-sparql-patterns/SKILL.md` containing common SPARQL query patterns for knowledge graph operations. The frontmatter has `name: graphmind-sparql-patterns` and `description: "Common SPARQL query patterns for querying RDF knowledge graphs with Graphmind"`. The body contains instructions for SELECT, CONSTRUCT, ASK queries, filtering, and aggregation patterns that work well with the `sparql_query` tool.

#### 2: RDF Modeling Skill

Angelo creates `skills/graphmind-rdf-modeling/SKILL.md` with guidance on how to model domain knowledge in RDF. The frontmatter has `name: graphmind-rdf-modeling` and `description: "RDF modeling patterns and ontology conventions for knowledge graph construction"`. The body covers choosing vocabularies (FOAF, Schema.org, Dublin Core), structuring Turtle files, and naming conventions for custom predicates.

#### 3: Invalid Frontmatter Caught by Author

Angelo creates a skill file but forgets the `description` field. When he tests locally by inspecting the file against the OpenCode skill format spec (name: 1-64 chars, pattern `^[a-z0-9]+(-[a-z0-9]+)*$`; description: required, 1-1024 chars), he catches the omission before publishing. He adds the description and the file validates correctly.

### UAT Scenarios (BDD)

#### Scenario: Create a skill file with valid frontmatter

Given Angelo creates "skills/graphmind-sparql-patterns/SKILL.md" with content:
"""
---
name: graphmind-sparql-patterns
description: "Common SPARQL query patterns for querying RDF knowledge graphs with Graphmind"
---
# SPARQL Query Patterns
When helping users query knowledge graphs...
"""
When the file is inspected for OpenCode skill format compliance
Then the name matches pattern ^[a-z0-9]+(-[a-z0-9]+)*$
And the description is between 1 and 1024 characters
And the file is in the correct directory structure: skills/{name}/SKILL.md

#### Scenario: Create multiple skills with namespaced names

Given Angelo creates skills in the following directories:
| directory                           | name                      |
| skills/graphmind-sparql-patterns/   | graphmind-sparql-patterns |
| skills/graphmind-rdf-modeling/      | graphmind-rdf-modeling    |
When the skill names are validated
Then each name starts with "graphmind-"
And each name is unique within the plugin

#### Scenario: Skill directory matches skill name in frontmatter

Given Angelo creates "skills/graphmind-sparql-patterns/SKILL.md"
And the frontmatter name is "graphmind-sparql-patterns"
When the directory name is compared to the frontmatter name
Then they match exactly

#### Scenario: Catch missing description before publishing

Given Angelo creates "skills/graphmind-sparql-patterns/SKILL.md" with frontmatter:
"""
---
name: graphmind-sparql-patterns
---
"""
When the file is validated against OpenCode's skill format
Then validation fails because "description" is required

### Acceptance Criteria

- [ ] At least one SKILL.md file exists in skills/ directory
- [ ] Each SKILL.md has valid YAML frontmatter with required name and description
- [ ] Skill names follow pattern ^[a-z0-9]+(-[a-z0-9]+)*$ and use "graphmind-" prefix
- [ ] Directory name matches the frontmatter name for each skill
- [ ] Skill content contains meaningful domain instructions (not placeholder text)

### Outcome KPIs

- **Who**: Plugin author (Angelo)
- **Does what**: Ships domain expertise as loadable skill files alongside plugin tools
- **By how much**: At least 1 skill file (target: 2) with valid frontmatter and meaningful content
- **Measured by**: Skill file format validation + manual review of content quality
- **Baseline**: Zero skills shipped; domain knowledge lives only in Angelo's head

### Technical Notes

- Skill format follows OpenCode spec: `skills/{name}/SKILL.md` with YAML frontmatter
- Frontmatter requires: name (1-64 chars, kebab-case), description (1-1024 chars)
- Optional frontmatter: license, compatibility, metadata
- No code execution in skills -- pure markdown instructions

---

## US-BS-02: Include Skills Directory in npm Package

### Problem

Angelo is a plugin author who has created skill files in the `skills/` directory of his Graphmind project, but when he runs `npm publish`, the skills directory is excluded from the tarball because it is not listed in the `files` array of `package.json`. Users who install the package get tools but not skills. Angelo needs the skills directory to be part of the published package so users get everything in one install.

### Who

- Plugin author | Publishes Graphmind to npm | Wants skills to ship in the same package as tools

### Solution

Add `"skills"` to the `files` array in `package.json`. When npm packs/publishes the package, the `skills/` directory and its contents are included in the tarball alongside `dist/`, `README.md`, and `LICENSE`.

### Domain Examples

#### 1: Skills Included in Published Package -- Happy Path

Angelo's `package.json` has `files: ["dist", "skills", "README.md", "LICENSE"]`. He runs `npm publish`. A user installs with `npm install graphmind`. The user's `node_modules/graphmind/` contains both `dist/` (compiled tools) and `skills/` (SKILL.md files). The skills are ready to be referenced via `skills.paths`.

#### 2: Verify with npm pack Before Publishing

Angelo runs `npm pack --dry-run` before publishing. The output lists all files that would be included in the tarball. He verifies that `skills/graphmind-sparql-patterns/SKILL.md` appears in the list. If it does not, he knows to add `"skills"` to the `files` array.

#### 3: Skills Directory Missing from files Array -- Error Case

Angelo forgets to add `"skills"` to the `files` array. He publishes version 0.2.0. A user installs the package and configures `skills.paths` pointing to `node_modules/graphmind/skills/`. The directory does not exist in the installed package. OpenCode scans it, finds nothing, and the skills are silently unavailable.

### UAT Scenarios (BDD)

#### Scenario: Skills directory included in npm package

Given Angelo's package.json files array is ["dist", "skills", "README.md", "LICENSE"]
And the skills/ directory contains "graphmind-sparql-patterns/SKILL.md"
When Angelo runs "npm pack"
Then the tarball includes "skills/graphmind-sparql-patterns/SKILL.md"

#### Scenario: Verify skills present after user install

Given Angelo has published Graphmind with skills in the package
When Maya runs "npm install graphmind"
Then "node_modules/graphmind/skills/" directory exists
And it contains "graphmind-sparql-patterns/SKILL.md"

#### Scenario: Skills missing when not in files array

Given Angelo's package.json files array is ["dist", "README.md", "LICENSE"]
When Angelo runs "npm pack"
Then the tarball does NOT include any files from skills/

### Acceptance Criteria

- [ ] package.json files array includes "skills"
- [ ] npm pack output includes all SKILL.md files from skills/ directory
- [ ] After npm install, skills/ directory exists in node_modules/graphmind/
- [ ] Existing dist/ files continue to be included (no regression)

### Outcome KPIs

- **Who**: Plugin user (Maya, after installing)
- **Does what**: Gets skill files on disk alongside tool code after npm install
- **By how much**: 100% of published SKILL.md files present in installed package
- **Measured by**: npm pack dry-run listing + post-install directory check
- **Baseline**: Skills directory not included in published package (0 files)

### Technical Notes

- Change: add `"skills"` to the `files` array in `package.json`
- Current files array: `["dist", "README.md", "LICENSE"]`
- New files array: `["dist", "skills", "README.md", "LICENSE"]`
- npm respects directory entries in files -- all contents of skills/ are included recursively

---

## US-BS-03: Document Skills in README

### Problem

Maya is a developer who installed the Graphmind plugin for its tools (`sparql_query`, `wikidata_query`). She does not know the plugin also ships domain-specific skills. Without documentation, the skills sit unused in the npm package and Maya's agents lack the domain knowledge the plugin author intended them to have.

### Who

- Plugin user | Installed Graphmind plugin | Does not know skills exist or how to enable them

### Solution

The README includes a "Skills" section listing available skills with descriptions and a copy-paste config snippet for `opencode.json`. It explains how to find the skills path based on where OpenCode installed the plugin.

### Domain Examples

#### 1: README Skills Section -- Happy Path

Maya reads the Graphmind README and finds a "Skills" section listing `graphmind-sparql-patterns` and `graphmind-rdf-modeling` with descriptions. The section includes a config snippet showing how to add `skills.paths` to `opencode.json`. Maya copies the snippet, adjusts the path to her installation, and restarts OpenCode.

#### 2: User Finds Path via node_modules

Maya installed Graphmind via `"plugin": ["graphmind"]` in `opencode.json`. The README explains that OpenCode caches npm plugins in `~/.cache/opencode/node_modules/graphmind/` and instructs her to use that path in `skills.paths`.

#### 3: Local Plugin Installation

Maya has Graphmind as a local plugin in `.opencode/plugins/graphmind/`. The README explains that for local installations, the skills path is relative to the project: `.opencode/plugins/graphmind/skills`.

### UAT Scenarios (BDD)

#### Scenario: README documents available skills

Given the Graphmind README has a "Skills" section
When Maya reads the section
Then she finds a list of available skill names with descriptions
And each skill name matches a directory in skills/

#### Scenario: README includes config snippet

Given the Graphmind README has a "Skills" section
When Maya reads the configuration instructions
Then she finds a copy-paste JSON snippet for opencode.json
And the snippet shows the skills.paths configuration key

#### Scenario: README explains how to find the skills path

Given the Graphmind README has a "Skills" section
When Maya reads the path instructions
Then she finds guidance for npm-installed plugins (cache path)
And she finds guidance for local plugin installations

### Acceptance Criteria

- [ ] README has a "Skills" section listing available skill names and descriptions
- [ ] README includes a copy-paste config snippet for opencode.json skills.paths
- [ ] README explains how to find the skills path for npm and local installations
- [ ] Skill names in README match the actual SKILL.md frontmatter names

### Outcome KPIs

- **Who**: Plugin user (Maya)
- **Does what**: Discovers plugin skills and knows how to configure them
- **By how much**: 100% of available skills documented with descriptions and setup instructions
- **Measured by**: README content review
- **Baseline**: No documentation about skills

### Technical Notes

- No plugin code changes required -- README only
- Dependency: US-BS-01 (skills files exist)

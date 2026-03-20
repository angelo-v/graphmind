# Journey: Plugin-Provided Skills -- Visual

## Journey Overview

**Trigger**: Developer installs the Graphmind plugin and expects to get both tools AND skills ready to use
**Outcome**: Skills bundled in the plugin's npm package are discoverable and loadable by OpenCode agents with minimal user configuration
**Personas**:

- Angelo Veltens, plugin author -- wants to ship skills alongside tools in the npm package
- Maya Chen, plugin user -- wants to install Graphmind and get everything working without manual file copying

## Journey Flow -- Plugin Author (Packaging)

```
+-------------------+     +---------------------+     +-------------------+
| 1. SKILL CREATION |---->| 2. PACKAGE LAYOUT   |---->| 3. PUBLISH        |
| Author writes     |     | Author places skill |     | npm publish ships |
| SKILL.md with     |     | files in a known    |     | skills alongside  |
| frontmatter for   |     | directory inside the |     | compiled tools    |
| the plugin domain |     | npm package (e.g.   |     |                   |
|                   |     | skills/)            |     |                   |
| Emotion: creative |     | Emotion: methodical  |     | Emotion: confident|
+-------------------+     +---------------------+     +-------------------+
```

## Journey Flow -- Plugin User (Installation and Use)

```
+-------------------+     +---------------------+     +-------------------+
| 1. PLUGIN INSTALL |---->| 2. SKILL DISCOVERY  |---->| 3. SKILL CONFIG   |
| User adds         |     | User reads docs or  |     | User adds plugin  |
| "graphmind" to    |     | plugin logs a hint  |     | skills path to    |
| opencode.json     |     | about available     |     | opencode.json     |
| plugin array      |     | skills              |     | skills.paths      |
|                   |     |                      |     |                   |
| Emotion: hopeful  |     | Emotion: curious     |     | Emotion: focused  |
+-------------------+     +---------------------+     +-------------------+
                                                              |
                                                              v
+-------------------+     +---------------------+     +-------------------+
| 6. GROUNDED USE   |<----| 5. SKILL IN CONTEXT |<----| 4. SKILL LOADS    |
| Agent applies     |     | Skill content is    |     | Agent calls the   |
| skill knowledge   |     | injected into the   |     | built-in "skill"  |
| when working on   |     | agent's context as  |     | tool to load a    |
| relevant tasks    |     | instructions        |     | Graphmind skill   |
|                   |     |                      |     |                   |
| Emotion:          |     | Emotion: informed    |     | Emotion: trusting |
| confident         |     |                      |     |                   |
+-------------------+     +---------------------+     +-------------------+
```

## Emotional Arc

```
Confidence
    ^
    |                                              **** (6) Confident
    |                                         ****
    |                                    ****
    |                               **** (5) Informed
    |                          ****
    |    ** (1) Hopeful   **** (4) Trusting
    |  **            ****
    | *         **** (3) Focused
    |       ****
    |  ** (2) Curious
    +-------------------------------------------------> Time

Start: Hopeful -- "I installed the plugin, it should give me everything"
Dip: Curious -- "Wait, how do I get the skills working?"
Middle: Focused -- "Ah, I need to add one config line"
End: Confident -- "Skills load on demand, agent knows the domain"
```

## Step Details -- Plugin User Journey

### Step 1: Plugin Installation

Maya adds Graphmind to her OpenCode configuration. She expects this to be the only step.

```json
// opencode.json
{
  "plugin": ["graphmind"]
}
```

OpenCode auto-installs the npm package at startup. Tools (`sparql_query`, `wikidata_query`) are immediately available. Skills are NOT -- they live in the npm package but OpenCode does not know to look there.

### Step 2: Skill Discovery

Maya (or her AI agent) learns that Graphmind includes skills. This happens through:

- Plugin startup log message: "Graphmind skills available. Add to opencode.json: skills.paths"
- Plugin README documentation
- Agent encounters a task where a Graphmind skill would help

```
[graphmind] RDF Toolkit plugin initialized
[graphmind] Skills available: graphmind-sparql-patterns, graphmind-rdf-modeling
[graphmind] To enable skills, add to opencode.json:
[graphmind]   "skills": { "paths": ["/home/maya/.cache/opencode/node_modules/graphmind/skills"] }
```

Note: The path is resolved at runtime by the plugin startup hook using its own installation location, so the user always gets the correct absolute path regardless of where OpenCode cached the npm package.

### Step 3: Skill Configuration

Maya adds the skills path to her OpenCode configuration:

```json
// opencode.json
{
  "plugin": ["graphmind"],
  "skills": {
    "paths": ["/home/maya/.cache/opencode/node_modules/graphmind/skills"]
  }
}
```

This is a one-time setup. The user copies the absolute path from the plugin's startup log (US-BS-03). After this, OpenCode discovers SKILL.md files from the plugin's package directory.

### Step 4: Skill Loading

An agent encounters a task where it needs domain knowledge (e.g., how to construct SPARQL queries for RDF data). The agent calls the built-in `skill` tool to load the relevant Graphmind skill.

```
Agent: I need to help the user query their knowledge graph.
       Let me load the relevant skill first.
       [calls skill tool: "graphmind-sparql-patterns"]
```

### Step 5: Skill Content in Context

The skill's SKILL.md content is loaded into the agent's context. It now has domain-specific instructions for working with RDF, SPARQL patterns, ontology conventions, etc.

### Step 6: Grounded Use

The agent applies the skill knowledge when helping the user. Its responses are grounded in the plugin author's domain expertise rather than generic training data.

## Step Details -- Plugin Author Journey

### Step A1: Skill File Creation

Angelo creates SKILL.md files with proper YAML frontmatter:

```markdown
---
name: graphmind-sparql-patterns
description: "Common SPARQL query patterns for knowledge graph operations"
---

# SPARQL Query Patterns for Knowledge Graphs

When helping users query knowledge graphs, use these patterns...
```

### Step A2: Package Layout

Angelo places skill files in the npm package under a `skills/` directory:

```
graphmind/
  dist/           (compiled plugin code -- already in "files")
  skills/         (skill files -- NEW, must be in "files")
    graphmind-sparql-patterns/
      SKILL.md
  package.json    (files: ["dist", "skills", ...])
```

### Step A3: Publish

Angelo adds `"skills"` to the `files` array in `package.json` so npm includes the directory. On `npm publish`, skills ship alongside compiled tools.

## Error Paths

### E1: User Does Not Configure skills.paths

```
Step 2 blocked --> User installs plugin but does not add skills.paths
  --> Tools work fine, but agents cannot discover plugin skills
  --> Agent has no awareness that skills exist
  --> Plugin logs a hint at startup to guide the user
  --> Impact: degraded experience (tools only), not broken
```

### E2: Wrong skills.paths Value

```
Step 3 fails --> User adds wrong path (typo, wrong directory)
  --> OpenCode scans the path, finds no SKILL.md files
  --> Skills silently unavailable
  --> Plugin could validate at startup via hook and log a warning
```

### E3: Skill Name Collision

```
Step 4 ambiguous --> Plugin skill name conflicts with a user's local skill
  --> OpenCode skill resolution picks the first match by discovery order
  --> User's local .opencode/skills/ likely takes precedence
  --> Plugin author should namespace skill names (e.g., "graphmind-" prefix)
```

### E4: Package Published Without skills/ Directory

```
Step A3 fails --> Author forgets to add "skills" to package.json "files" array
  --> npm publish excludes the skills directory
  --> User installs package, skills.paths points to nonexistent directory
  --> Same behavior as E2 (silently unavailable)
  --> Author catches this by testing locally before publish
```

### E5: OpenCode Cache Path Mismatch

```
Step 3 fails --> npm plugins are cached in ~/.cache/opencode/node_modules/
  --> "node_modules/graphmind/skills" resolves relative to project, not cache
  --> User needs the actual resolved path where OpenCode installed the plugin
  --> Plugin startup hook can log the correct absolute path
```

## Integration Points

| Point | Source | Target | Data Flow |
|-------|--------|--------|-----------|
| IP-1 | Plugin npm package | OpenCode plugin loader | Plugin code + skills/ directory in npm tarball |
| IP-2 | Plugin startup hook | OpenCode log | Log message with skills path hint |
| IP-3 | opencode.json skills.paths | OpenCode skill discovery | Filesystem path to plugin's skills/ directory |
| IP-4 | OpenCode skill discovery | Filesystem | Scan for SKILL.md files in configured paths |
| IP-5 | Agent skill tool | OpenCode skill system | Load SKILL.md content by name |
| IP-6 | Plugin package.json files | npm publish | Include skills/ in published tarball |

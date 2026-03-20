# OpenCode Plugin System: Tools, Skills, and Commands

## Executive Summary

OpenCode has three distinct extensibility mechanisms: **plugins** (code-level tools and hooks), **skills** (markdown instruction files loaded by agents), and **commands** (slash-command prompt templates). These are separate systems with different registration, discovery, and execution models. Plugins provide custom tools callable by the LLM. Skills are reusable instruction sets loaded on-demand by agents. Commands are user-invoked prompt templates. Currently, plugins do NOT directly provide skills -- skills are file-based and discovered from conventional directory paths or URLs.

---

## 1. Plugins: Custom Tools and Hooks

**Source**: opencode.ai/docs/plugins, opencode.ai/docs/custom-tools, `@opencode-ai/plugin` v1.2.10 type definitions

### Plugin Structure

A plugin is an async function that receives a `PluginInput` context and returns a `Hooks` object:

```typescript
import type { Plugin } from "@opencode-ai/plugin";

export const MyPlugin: Plugin = async ({ client, project, directory, worktree, $ }) => {
  return {
    tool: {
      my_tool: tool({ /* ... */ }),
    },
    // ... other hooks
  };
};

export default MyPlugin;
```

### Tool Registration

Plugins register tools via the `tool` key in the returned `Hooks` object. Each tool is defined using the `tool()` helper from `@opencode-ai/plugin`:

```typescript
import { tool } from "@opencode-ai/plugin";

const myTool = tool({
  description: "What this tool does",
  args: {
    input: tool.schema.string().describe("The input parameter"),
  },
  async execute(args, context) {
    // context provides: sessionID, messageID, agent, directory, worktree, abort, metadata(), ask()
    return "result string";
  },
});
```

Key characteristics:
- `tool.schema` is an alias for Zod (v4), providing type-safe argument validation
- `execute()` receives validated args and a `ToolContext` with session info
- Tools return a string result to the LLM
- Plugin tools override built-in tools with matching names

### Available Hooks (from type definitions)

The `Hooks` interface provides these extension points:

| Hook | Purpose |
|------|---------|
| `tool` | Register custom tools (map of name -> ToolDefinition) |
| `event` | React to OpenCode events |
| `config` | Modify configuration |
| `auth` | Custom authentication (OAuth or API key) |
| `chat.message` | Intercept new messages |
| `chat.params` | Modify LLM parameters (temperature, topP, etc.) |
| `chat.headers` | Add custom HTTP headers to LLM requests |
| `permission.ask` | Override permission prompts |
| `command.execute.before` | Hook before command execution |
| `tool.execute.before` | Modify tool args before execution |
| `tool.execute.after` | Modify tool output after execution |
| `tool.definition` | Modify tool descriptions/parameters sent to LLM |
| `shell.env` | Inject environment variables |
| `experimental.chat.system.transform` | Modify system prompts |
| `experimental.chat.messages.transform` | Modify message history |
| `experimental.session.compacting` | Customize compaction behavior |
| `experimental.text.complete` | Text completion hook |

### Plugin Installation

Three methods:

1. **npm packages** -- Add to `opencode.json`:
   ```json
   { "plugin": ["graphmind", "@my-org/custom-plugin"] }
   ```
   OpenCode auto-installs via Bun at startup, cached in `~/.cache/opencode/node_modules/`.

2. **Local project files** -- Place `.js`/`.ts` files in `.opencode/plugins/`. Auto-loaded at startup.

3. **Global files** -- Place in `~/.config/opencode/plugins/`. Auto-loaded at startup.

For npm plugins, the plugin package must export a default `Plugin` function. Dependencies go in `.opencode/package.json` (project-level) or the npm package itself via `peerDependencies`.

---

## 2. Skills: Agent Instruction Files

**Source**: opencode.ai/docs/skills, opencode.ai/config.json schema

### What Skills Are

Skills are **markdown instruction files** (not code) that agents can load on-demand via a built-in `skill` tool. They contain reusable methodology, domain knowledge, or procedural instructions.

### Skill File Format

Each skill is a folder containing a `SKILL.md` file with YAML frontmatter:

```markdown
---
name: my-skill-name
description: "What this skill teaches the agent"
---

# Skill Content

Instructions, methodology, domain knowledge...
```

Frontmatter requirements:
- `name` (required): 1-64 chars, pattern `^[a-z0-9]+(-[a-z0-9]+)*$`
- `description` (required): 1-1024 chars
- `license`, `compatibility`, `metadata` (optional)

### Skill Discovery Paths

Skills are discovered from these directories (walking up from cwd to git root):

- `.opencode/skills/<name>/SKILL.md`
- `.claude/skills/<name>/SKILL.md`
- `.agents/skills/<name>/SKILL.md`
- `~/.config/opencode/skills/<name>/SKILL.md` (global)

### Skill URLs

The `opencode.json` config schema supports fetching skills from URLs:

```json
{
  "skills": {
    "paths": ["./custom-skills"],
    "urls": ["https://example.com/.well-known/skills/"]
  }
}
```

This allows distributing skills via HTTP endpoints.

### Skill Permissions

Configured in `opencode.json`:
- `allow` -- Skill loads immediately when requested
- `deny` -- Skill is hidden from agents
- `ask` -- User prompted before loading

Skills can be disabled entirely by setting `tools: { skill: false }` in agent config.

---

## 3. Commands: Slash-Command Prompt Templates

**Source**: opencode.ai/docs/commands, opencode.ai/config.json schema

### What Commands Are

Commands are user-invokable prompt templates triggered via `/command-name` in the TUI.

### Command Definition

Two methods:

1. **Markdown files** in `.opencode/commands/` or `~/.config/opencode/commands/`:
   ```markdown
   ---
   description: "Run the test suite"
   agent: coder
   ---
   Run the test suite and fix any failures.
   ```

2. **JSON config** in `opencode.json`:
   ```json
   {
     "command": {
       "test": {
         "template": "Run the test suite and fix any failures.",
         "description": "Run tests",
         "agent": "coder",
         "subtask": true
       }
     }
   }
   ```

Commands support `$ARGUMENTS`, positional parameters (`$1`, `$2`), shell output injection (`` !`command` ``), and file references (`@path/to/file`).

---

## 4. Key Distinction: Plugins Do NOT Provide Skills

**Critical finding**: Based on all examined sources (plugin type definitions, config schema, and documentation), plugins and skills are independent systems:

- **Plugins** provide **tools** (callable by LLM) and **hooks** (event interception). They are JavaScript/TypeScript code that runs in the OpenCode process.
- **Skills** are **markdown instruction files** discovered from filesystem paths or URLs. They are loaded into the agent's context as text.
- **Commands** are **prompt templates** invoked by users via slash syntax.

There is no mechanism in the current `@opencode-ai/plugin` API (v1.2.10) for a plugin to programmatically register skills. The `Hooks` interface has no `skill` property.

### Workarounds for Plugin-Provided Skills

If a plugin wants to provide skills, it would need to:

1. Ship `SKILL.md` files in a known directory and instruct users to add the path via `skills.paths` in config
2. Host skills at a URL and instruct users to add it via `skills.urls`
3. Use the `experimental.chat.system.transform` hook to inject skill-like instructions into the system prompt (programmatic but experimental)
4. Use the `command.execute.before` hook to intercept commands and inject context

---

## 5. The graphmind Plugin as a Reference Implementation

The graphmind plugin (this repository) demonstrates the standard plugin pattern:

```typescript
// src/index.ts
import type { Plugin } from "@opencode-ai/plugin";

export const RDFToolkitPlugin: Plugin = async (ctx) => {
  return {
    tool: {
      sparql_query: sparqlQuery,     // Registered as tool, callable by LLM
      wikidata_query: wikidataQuery,  // Registered as tool, callable by LLM
    },
  };
};

export default RDFToolkitPlugin;
```

Configuration in user's `opencode.json`:
```json
{
  "plugin": ["graphmind"]
}
```

Dependencies managed via `.opencode/package.json`:
```json
{
  "dependencies": {
    "@opencode-ai/plugin": "1.2.10"
  }
}
```

---

## Knowledge Gaps

1. **Plugin skill registration API**: No documentation found on whether a future plugin hook for skill registration is planned. The current `Hooks` interface does not include it.

2. **skills.urls protocol**: The config schema supports `skills.urls` but no documentation was found describing the expected HTTP response format (directory listing? JSON manifest? individual SKILL.md files?).

3. **OpenCode source code**: The original opencode-ai/opencode GitHub repository was archived on Sep 18, 2025. The current active repository location was not confirmed. Source-level analysis of plugin loading was not possible.

4. **Plugin lifecycle**: No documentation found on plugin unloading, hot-reloading, or error handling during plugin initialization.

---

## Sources

| # | Source | Type | Accessed |
|---|--------|------|----------|
| 1 | opencode.ai/docs/plugins | Official documentation | 2026-03-20 |
| 2 | opencode.ai/docs/skills | Official documentation | 2026-03-20 |
| 3 | opencode.ai/docs/commands | Official documentation | 2026-03-20 |
| 4 | opencode.ai/docs/custom-tools | Official documentation | 2026-03-20 |
| 5 | opencode.ai/config.json (JSON Schema) | Official schema | 2026-03-20 |
| 6 | `@opencode-ai/plugin` v1.2.10 type definitions | Primary source (npm package) | 2026-03-20 |
| 7 | graphmind source code (this repo) | Primary source | 2026-03-20 |

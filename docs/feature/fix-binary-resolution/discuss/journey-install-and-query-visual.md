# Journey: Install and Query via npm -- Visual

## Journey Overview

**Trigger**: Developer installs Graphmind plugin in OpenCode via npm and uses sparql_query or wikidata_query
**Outcome**: Plugin resolves Comunica binary correctly regardless of installation location and query executes successfully
**Persona**: Tomasz Kowalski, developer using OpenCode with Graphmind plugin installed from npm

## Journey Flow

```
+-------------------+     +---------------------+     +-------------------+
| 1. DISCOVER       |---->| 2. INSTALL           |---->| 3. CONFIGURE      |
| Tomasz finds      |     | Runs npm install     |     | Adds graphmind to |
| Graphmind on npm  |     | graphmind in         |     | OpenCode config   |
| or GitHub README  |     | OpenCode config dir  |     | (global or local) |
|                   |     |                      |     |                   |
| Emotion: curious  |     | Emotion: optimistic  |     | Emotion: eager    |
+-------------------+     +---------------------+     +-------------------+
                                                              |
                                                              v
+-------------------+     +---------------------+     +-------------------+
| 6. ANSWER         |<----| 5. RESULT RETURN    |<----| 4. FIRST QUERY    |
| AI presents       |     | Comunica executes,  |     | AI calls          |
| grounded answer   |     | returns SPARQL      |     | sparql_query or   |
| from knowledge    |     | results via stdout  |     | wikidata_query    |
|                   |     |                      |     |                   |
| Emotion:          |     | Emotion: relieved    |     | Emotion: hopeful  |
| confident/trusting|     |                      |     |                   |
+-------------------+     +---------------------+     +-------------------+
```

## The Bug: Step 4 Fails

```
+-------------------+
| 4. FIRST QUERY    |
| AI calls          |
| sparql_query      |
|                   |     +----------------------------------------------+
| Binary lookup:    |---->| BUG: Looks for comunica-sparql-file in       |
| context.directory |     | context.directory/node_modules/.bin/          |
| + node_modules/   |     | but context.directory = user's project dir,  |
| .bin/comunica-... |     | NOT the OpenCode cache where plugin lives.   |
|                   |     |                                              |
| Emotion: BROKEN   |     | Result: ENOENT / "SPARQL query failed"      |
+-------------------+     +----------------------------------------------+
```

## Fixed Journey: Step 4 Works

```
+-------------------+
| 4. FIRST QUERY    |
| AI calls          |
| sparql_query      |
|                   |     +----------------------------------------------+
| Binary lookup:    |---->| FIX: Resolves comunica-sparql-file relative  |
| relative to       |     | to the plugin's own installation directory.  |
| plugin's own      |     | Works in BOTH scenarios:                     |
| installation dir  |     | (a) local dev (cloned repo)                  |
|                   |     | (b) npm install in OpenCode cache            |
| Emotion: hopeful  |     |                                              |
+-------------------+     +----------------------------------------------+
```

## Emotional Arc

```
Confidence
    ^
    |                                              **** (6) Trusting
    |                                         ****
    |                                    ****
    |                               **** (5) Relieved
    |    ** (2) Optimistic     ****
    |  **  ** (3) Eager   **** (4) Hopeful
    | * (1) Curious      *
    |                   *
    +-------------------------------------------------> Time

CURRENT (broken):
    |    ** (2) Optimistic
    |  **  ** (3) Eager
    | * (1) Curious
    |                   X (4) BROKEN -- "SPARQL query failed"
    |                   |
    |                   v  Frustration / Abandonment
    +-------------------------------------------------> Time

Start: Curious -- "This plugin looks useful for AI memory"
Middle: Optimistic/Eager -- npm install, configure, ready to go
BREAK POINT (current): First query fails -- binary not found
End (fixed): Trusting -- "Plugin just works, queries return results"
```

## Step Details

### Step 1: Discovery

Tomasz reads the Graphmind README on GitHub or finds it on npm. He sees
it provides `sparql_query` and `wikidata_query` tools for OpenCode.

### Step 2: Installation

Tomasz installs the plugin via npm in his OpenCode configuration:

```
cd ~/.config/opencode
npm install graphmind
```

npm installs graphmind and its dependency `@comunica/query-sparql-file`
into `~/.config/opencode/node_modules/`. The binary `comunica-sparql-file`
is installed at `~/.config/opencode/node_modules/.bin/comunica-sparql-file`.

### Step 3: Configuration

Tomasz adds the plugin to his OpenCode config file (global or project-level).
OpenCode loads the plugin on next session start.

### Step 4: First Query (THE BUG)

The AI calls `wikidata_query` or `sparql_query`. The tool constructs the
binary path using `context.directory` (the user's project directory):

```
context.directory = "/home/tomasz/my-project"
binary = "/home/tomasz/my-project/node_modules/.bin/comunica-sparql-file"
```

But the binary is actually at:
```
~/.config/opencode/node_modules/.bin/comunica-sparql-file
```

Result: `ENOENT` error, wrapped as `"SPARQL query failed: ..."`.

### Step 4 (FIXED): First Query Works

The tool resolves the binary relative to its own installation directory,
not the user's project. The binary is found regardless of whether the
plugin was installed locally (dev) or globally (npm in OpenCode cache).

### Step 5: Results Return

Comunica executes the SPARQL query and returns results via stdout.

### Step 6: Grounded Answer

The AI interprets the results and presents a grounded answer to Tomasz.

## Error Paths

### E1: Binary Not Found (THE CURRENT BUG)

```
Step 4 fails --> sparql_query constructs path from context.directory
  --> Binary is not at context.directory/node_modules/.bin/
  --> execFile fails with ENOENT
  --> Error: "SPARQL query failed: ..."
  --> AI reports tool unavailable. Plugin is unusable.
  --> No recovery path for user except "run from cloned repo"
```

### E2: Dependency Not Installed (post-fix edge case)

```
Step 4 fails --> Binary resolution finds correct directory
  --> But @comunica/query-sparql-file was not installed (e.g., corrupted npm install)
  --> execFile fails with ENOENT at the correct location
  --> Error: "SPARQL query failed: ..."
  --> Recovery: reinstall the plugin (npm install graphmind)
```

### E3: Permission Denied on Binary

```
Step 4 fails --> Binary found at correct location
  --> But file lacks execute permission
  --> execFile fails with EACCES
  --> Error: "SPARQL query failed: ..."
  --> Recovery: fix permissions or reinstall
```

## Integration Points

| Point | Source | Target | Data Flow |
| ----- | ------ | ------ | --------- |
| IP-1 | npm registry | OpenCode cache | Plugin + dependencies installed |
| IP-2 | OpenCode runtime | Plugin | context.directory = user's project |
| IP-3 | sparql_query | Binary resolution | Resolve comunica-sparql-file path |
| IP-4 | sparql_query | Comunica CLI | execFile with resolved binary path |

## Installation Scenarios Matrix

```
Scenario             context.directory          Binary location                    Current   Fixed
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
Local dev (repo)     /home/tomasz/graphmind     /home/tomasz/graphmind/            WORKS     WORKS
                                                node_modules/.bin/comunica-...

npm global config    /home/tomasz/my-project    ~/.config/opencode/                BROKEN    WORKS
                                                node_modules/.bin/comunica-...

npm project config   /home/tomasz/my-project    /home/tomasz/my-project/           DEPENDS   WORKS
                                                .opencode/node_modules/.bin/...
```

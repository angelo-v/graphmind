<!-- markdownlint-disable MD024 -->

# User Stories -- fix-binary-resolution

## US-BR-01: Resolve Comunica Binary Relative to Plugin Installation

### Problem

Tomasz Kowalski is a developer who installed the Graphmind plugin from npm in his OpenCode global config (`~/.config/opencode`). When his AI assistant calls `sparql_query` or `wikidata_query`, the tool fails with "SPARQL query failed" because it looks for the `comunica-sparql-file` binary at `context.directory/node_modules/.bin/comunica-sparql-file` -- but `context.directory` is `/home/tomasz/my-project`, not the OpenCode cache where the binary was actually installed. The plugin is completely unusable when installed from npm.

### Who

- Developer | Installed Graphmind from npm in OpenCode config | Wants plugin to work out of the box

### Solution

The sparql_query tool resolves the `comunica-sparql-file` binary relative to the plugin's own installation directory (where `@comunica/query-sparql-file` was installed as a dependency), not relative to `context.directory`.

### Domain Examples

#### 1: npm Global Config Installation -- Happy Path

Tomasz installs Graphmind via `npm install graphmind` in `~/.config/opencode`. The binary is at `~/.config/opencode/node_modules/.bin/comunica-sparql-file`. His project directory is `/home/tomasz/my-project`. When the AI calls `wikidata_query({ query: "SELECT ?label WHERE { wd:Q42 rdfs:label ?label }" })`, the tool resolves the binary from the plugin's installation directory, finds it at `~/.config/opencode/node_modules/.bin/comunica-sparql-file`, and executes the query. Results come back with "Douglas Adams".

#### 2: Local Development -- Backwards Compatibility

Tomasz clones the Graphmind repo to `/home/tomasz/graphmind` and runs `npm install`. The binary is at `/home/tomasz/graphmind/node_modules/.bin/comunica-sparql-file`. When the AI calls `sparql_query`, the tool resolves the binary from the plugin's installation directory (which happens to be the repo root), finds it, and executes the query. Same behavior as before the fix.

#### 3: Project-Level .opencode Config

Tomasz installs Graphmind in `/home/tomasz/my-project/.opencode`. The binary is at `/home/tomasz/my-project/.opencode/node_modules/.bin/comunica-sparql-file`. When the AI calls `sparql_query`, the tool resolves the binary from the plugin's installation in `.opencode`, not from the project root's `node_modules`.

### UAT Scenarios (BDD)

#### Scenario: Binary found when plugin installed in OpenCode global config

Given Tomasz has installed Graphmind via npm in "~/.config/opencode"
And the binary exists at "~/.config/opencode/node_modules/.bin/comunica-sparql-file"
And context.directory is "/home/tomasz/my-project"
When the AI calls wikidata_query with a valid SPARQL query
Then the tool resolves the binary from the plugin's own installation directory
And the query executes successfully

#### Scenario: Binary found when plugin run from cloned repository

Given Tomasz has cloned Graphmind to "/home/tomasz/graphmind" and run npm install
And the binary exists at "/home/tomasz/graphmind/node_modules/.bin/comunica-sparql-file"
And context.directory is "/home/tomasz/graphmind"
When the AI calls sparql_query with a valid SPARQL query
Then the tool resolves the binary from the plugin's own installation directory
And the query executes successfully

#### Scenario: Binary found when plugin installed in project .opencode config

Given Tomasz has installed Graphmind in "/home/tomasz/my-project/.opencode"
And the binary exists at "/home/tomasz/my-project/.opencode/node_modules/.bin/comunica-sparql-file"
And context.directory is "/home/tomasz/my-project"
When the AI calls sparql_query with a valid SPARQL query
Then the tool resolves the binary from the plugin's installation in .opencode
And the query executes successfully

### Acceptance Criteria

- [ ] Binary path is resolved relative to the plugin's own installation directory
- [ ] Binary resolution does not depend on context.directory
- [ ] Works when plugin is installed in OpenCode global config (~/.config/opencode)
- [ ] Works when plugin is run from a cloned repository (local development)
- [ ] Works when plugin is installed in project-level .opencode directory
- [ ] Existing tests that stub context.directory to "/test/project" continue to pass

### Outcome KPIs

- **Who**: Developer installing Graphmind from npm
- **Does what**: Uses sparql_query and wikidata_query tools successfully
- **By how much**: 100% of installation scenarios produce working binary resolution (baseline: only local dev works)
- **Measured by**: Unit tests with stubbed binary paths covering all 3 installation scenarios
- **Baseline**: Only local development works; npm installation completely broken

### Technical Notes

- The fix should use a Node.js mechanism to resolve paths relative to the current module (e.g., `import.meta.url`, `__dirname`, `require.resolve`)
- The project uses ESM ("type": "module" in package.json), so `__dirname` is not directly available
- The resolution mechanism is a DESIGN wave decision -- this story specifies the behavior, not the implementation
- The `cwd` option in `execFile` may continue using `context.directory` -- only the binary path changes

---

## US-BR-02: Clear Error When Comunica Binary Is Missing

### Problem

Tomasz Kowalski is a developer whose Graphmind installation has a corrupted or incomplete `node_modules` (e.g., `@comunica/query-sparql-file` failed to install). When his AI calls `sparql_query`, the error message is a generic "SPARQL query failed: spawn ... ENOENT" which does not help Tomasz understand what went wrong or how to fix it. He needs a clear message that the Comunica binary is missing and a suggestion to reinstall the plugin.

### Who

- Developer | Corrupted or incomplete Graphmind installation | Wants clear diagnostic when binary is missing

### Solution

When the binary cannot be found at the resolved location, the error message clearly states that the Comunica binary is missing and suggests reinstalling the plugin.

### Domain Examples

#### 1: Binary Missing After Partial npm Install

Tomasz runs `npm install graphmind` but the install is interrupted. `@comunica/query-sparql-file` is not installed. When the AI calls `sparql_query`, the error says the Comunica binary was not found and suggests running `npm install` again.

#### 2: Binary Deleted Manually

Tomasz accidentally deletes files in `node_modules/.bin/`. When the AI calls `wikidata_query`, the error clearly identifies the missing binary and its expected location.

#### 3: Binary Exists but Query Fails for Other Reason

Tomasz has a working installation. The binary exists but a SPARQL syntax error causes Comunica to fail. The error message is about the query syntax, not about the binary -- confirming the binary resolution error is distinct.

### UAT Scenarios (BDD)

#### Scenario: Clear error when binary is missing

Given Tomasz has installed Graphmind but the comunica-sparql-file binary is missing
When the AI calls sparql_query with query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1" and source "https://query.wikidata.org/sparql"
Then the error message contains "SPARQL query failed"
And the error is distinguishable from a query syntax error

#### Scenario: Normal query error when binary exists

Given Tomasz has a working Graphmind installation with the binary present
And the AI calls sparql_query with an invalid query "NOT SPARQL"
When the query fails
Then the error is about query execution, not about a missing binary

#### Scenario: Wikidata query produces clear error when binary is missing

Given Tomasz has installed Graphmind but the comunica-sparql-file binary is missing
When the AI calls wikidata_query with query "SELECT ?label WHERE { wd:Q42 rdfs:label ?label }"
Then the error message contains "Wikidata query failed"
And the underlying cause references the missing binary

### Acceptance Criteria

- [ ] Missing binary produces an error containing "SPARQL query failed"
- [ ] The error is distinguishable from query syntax or execution errors
- [ ] Wikidata query wraps the error with "Wikidata query failed" context
- [ ] The error does not expose internal file paths that could confuse the AI

### Outcome KPIs

- **Who**: Developer with broken Graphmind installation
- **Does what**: Gets a clear error that helps diagnose the binary resolution failure
- **By how much**: 100% of missing-binary errors produce actionable messages (baseline: generic ENOENT)
- **Measured by**: Unit tests verifying error message content for missing binary scenarios
- **Baseline**: Generic "spawn ... ENOENT" error with no guidance

### Technical Notes

- This builds on US-BR-01 (the resolution mechanism must exist before error messages can reference the resolved path)
- The existing error wrapping in `sparql_query` (line 200-203) already catches exec errors -- the improvement is in error message quality
- wikidata_query adds its own error wrapping layer (lines 89-119 in wikidata-query.ts)

---

## US-BR-03: Binary Resolution Independent of Source Path Resolution

### Problem

Tomasz Kowalski is a developer who has Graphmind installed from npm and uses local RDF files in his project. The binary resolution fix (US-BR-01) changes where the tool looks for the `comunica-sparql-file` binary. But source paths like `knowledge/project.ttl` must still resolve against `context.directory` (the user's project). If the fix accidentally changes source resolution to use the plugin's install directory, all local file queries would break -- the tool would look for `knowledge/project.ttl` inside `~/.config/opencode` instead of inside the user's project.

### Who

- Developer | Uses Graphmind with local RDF files | Wants source paths to keep resolving against project directory

### Solution

Binary resolution (plugin install dir) and source path resolution (`context.directory`) are kept as two independent mechanisms. The fix to binary resolution does not affect how `processSources()` resolves file paths.

### Domain Examples

#### 1: Local File Query After Binary Fix -- Happy Path

Tomasz has Graphmind installed in `~/.config/opencode` and a Turtle file at `/home/tomasz/my-project/knowledge/people.ttl`. The AI calls `sparql_query({ sources: ["knowledge/people.ttl"], query: "..." })`. The binary is resolved from `~/.config/opencode/node_modules/.bin/`. The source path `knowledge/people.ttl` is resolved against `context.directory` (`/home/tomasz/my-project`). Both resolutions are correct and independent.

#### 2: URL Source Unaffected

Tomasz's AI calls `sparql_query({ sources: ["https://query.wikidata.org/sparql"], query: "..." })`. The URL source is passed through unchanged. The binary is resolved from the plugin's install directory. No interference.

#### 3: Mixed Sources After Binary Fix

Tomasz's AI calls `sparql_query({ sources: ["knowledge/project.ttl", "https://fragments.dbpedia.org/2016-04/en"], query: "..." })`. The local path resolves against `context.directory`. The URL passes through. The binary resolves from the plugin's install directory. All three resolution paths are independent.

### UAT Scenarios (BDD)

#### Scenario: Source path resolves against context.directory after binary fix

Given Tomasz has installed Graphmind in "~/.config/opencode"
And context.directory is "/home/tomasz/my-project"
And a Turtle file exists at "/home/tomasz/my-project/knowledge/people.ttl"
When the AI calls sparql_query with source "knowledge/people.ttl"
Then the source path resolves to "/home/tomasz/my-project/knowledge/people.ttl"
And the binary resolves from the plugin's installation directory
And the two resolutions are independent

#### Scenario: URL sources unaffected by binary resolution change

Given Tomasz has installed Graphmind in "~/.config/opencode"
And context.directory is "/home/tomasz/my-project"
When the AI calls sparql_query with source "https://query.wikidata.org/sparql"
Then the URL is passed to Comunica unchanged
And the binary resolves from the plugin's installation directory

#### Scenario: Existing unit tests pass with stubbed context.directory

Given the test suite stubs context.directory to "/test/project"
And the binary resolution uses the plugin's own installation directory
When the test calls sparql_query with a URL source
Then the binary path does not contain "/test/project"
And the source URL is passed through unchanged
And the test passes

### Acceptance Criteria

- [ ] Source file paths continue to resolve against context.directory
- [ ] URL sources continue to pass through unchanged
- [ ] Binary path does not contain context.directory
- [ ] processSources() function is unaffected by the binary resolution change
- [ ] All existing unit tests in sparql-query.spec.ts continue to pass (with updated binary path expectations)

### Outcome KPIs

- **Who**: Developer using Graphmind with local RDF files
- **Does what**: Queries local files successfully after the binary resolution fix
- **By how much**: 100% of existing source resolution tests pass unchanged (except binary path expectations)
- **Measured by**: Existing test suite regression -- all processSources, classifySource, resolvePath tests pass
- **Baseline**: All source resolution tests currently pass

### Technical Notes

- The `processSources()` function (sparql-query.ts lines 60-64) uses `context.directory` for path resolution -- this must NOT change
- The `cwd` option in `execFile` (line 184) uses `context.directory` -- this is correct behavior (Comunica should run in the project directory for relative path resolution within queries)
- Only the binary path (lines 170-175) should change
- The existing tests for `classifySource`, `resolvePath`, `convertToFileUrl`, and `processSources` are regression guards

# Acceptance Criteria -- fix-binary-resolution

## US-BR-01: Resolve Comunica Binary Relative to Plugin Installation

- [ ] Binary path is resolved relative to the plugin's own installation directory
- [ ] Binary resolution does not depend on context.directory
- [ ] Works when plugin is installed in OpenCode global config (~/.config/opencode)
- [ ] Works when plugin is run from a cloned repository (local development)
- [ ] Works when plugin is installed in project-level .opencode directory
- [ ] Existing tests that stub context.directory to "/test/project" continue to pass

## US-BR-02: Clear Error When Comunica Binary Is Missing

- [ ] Missing binary produces an error containing "SPARQL query failed"
- [ ] The error is distinguishable from query syntax or execution errors
- [ ] Wikidata query wraps the error with "Wikidata query failed" context
- [ ] The error does not expose internal file paths that could confuse the AI

## US-BR-03: Binary Resolution Independent of Source Path Resolution

- [ ] Source file paths continue to resolve against context.directory
- [ ] URL sources continue to pass through unchanged
- [ ] Binary path does not contain context.directory
- [ ] processSources() function is unaffected by the binary resolution change
- [ ] All existing unit tests in sparql-query.spec.ts continue to pass (with updated binary path expectations)

## Cross-Cutting Criteria

- [ ] No new npm dependencies introduced
- [ ] Compatible with ESM ("type": "module")
- [ ] Compatible with Node.js >= 18.0.0
- [ ] No changes to public tool API (arguments, return values)
- [ ] wikidata_query works correctly (delegates to sparql_query)

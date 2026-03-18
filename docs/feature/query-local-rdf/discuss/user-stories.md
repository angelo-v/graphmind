<!-- markdownlint-disable MD024 -->

# User Stories -- query-local-rdf

## US-LR-01: Accept Local File Paths in Sources Parameter

### Problem

Maya is a developer whose AI assistant has knowledge stored in local Turtle files but cannot query them because the `sparql_query` tool rejects file paths with a Zod validation error. The `sources` parameter currently requires `z.string().url()`, so passing `knowledge/project.ttl` fails with "Invalid url". The AI has no way to access local knowledge and must rely on potentially hallucinated training data.

### Who

- Developer | Using OpenCode with Hippocampus plugin | Wants to query local RDF files for grounded answers

### Solution

The sparql_query tool relaxes the sources schema from `z.array(z.string().url())` to `z.array(z.string())`, allowing both URLs and file paths to be passed as sources.

### Domain Examples

#### 1: Turtle File Path Accepted -- Happy Path

Maya's AI wants to query the project knowledge graph at `knowledge/project.ttl`. It calls `sparql_query({ query: "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5", sources: ["knowledge/project.ttl"] })`. The tool accepts the source without a validation error and proceeds to process it as a file path.

#### 2: URL Still Accepted -- Backwards Compatibility

Maya's AI queries Wikidata as before: `sparql_query({ query: "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5", sources: ["https://query.wikidata.org/sparql"] })`. The URL is accepted and passed through to Comunica unchanged. Nothing breaks.

#### 3: Absolute Path Accepted

Maya's AI passes an absolute path: `sparql_query({ query: "SELECT ?s WHERE { ?s ?p ?o }", sources: ["/home/maya/datasets/dbpedia-extract.nt"] })`. The tool accepts the absolute path without validation error.

### UAT Scenarios (BDD)

#### Scenario: Accept a file path as a source

Given Maya's AI has a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
And the source is "knowledge/project.ttl"
When the AI calls sparql_query with the query and source
Then the tool does not reject the source with a validation error
And the source is processed as a file path

#### Scenario: Continue accepting URLs as sources

Given Maya's AI has a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
And the source is "https://query.wikidata.org/sparql"
When the AI calls sparql_query with the query and source
Then the source is passed through to Comunica as a URL

#### Scenario: Accept an absolute file path as a source

Given Maya's AI has a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
And the source is "/home/maya/datasets/dbpedia-extract.nt"
When the AI calls sparql_query with the query and source
Then the tool does not reject the source with a validation error

### Acceptance Criteria

- [ ] Sources schema changed from `z.string().url()` to `z.string()`
- [ ] File paths are accepted without validation errors
- [ ] URLs continue to be accepted without changes
- [ ] The `min(1)` constraint on the sources array is preserved

### Outcome KPIs

- **Who**: AI assistant (on behalf of developer)
- **Does what**: Passes local file paths as sources without validation errors
- **By how much**: 100% of valid file paths accepted (previously 0% accepted)
- **Measured by**: Acceptance test pass rate
- **Baseline**: Currently rejects all file paths with "Invalid url" error

### Technical Notes

- Schema change: `z.array(z.string().url()).min(1)` to `z.array(z.string()).min(1)`
- This is a schema relaxation; Comunica and file validation catch invalid inputs downstream

---

## US-LR-02: Resolve Relative Paths Against Project Directory

### Problem

Maya is a developer whose AI assistant needs to query local RDF files but would have to construct full absolute paths like `/home/maya/development/hippocampus/knowledge/project.ttl`. Absolute paths are brittle (change per machine, per checkout), verbose (waste tokens), and require the AI to know the project root. The AI should be able to say `knowledge/project.ttl` and have the tool resolve it.

### Who

- Developer | Using OpenCode with Hippocampus plugin | Wants to use short, portable file paths

### Solution

The sparql_query tool resolves relative file paths against `context.directory` (the project directory provided by the OpenCode runtime) before processing them further.

### Domain Examples

#### 1: Simple Relative Path -- Happy Path

Maya's AI passes `knowledge/project.ttl` as a source. The project directory is `/home/maya/development/hippocampus`. The tool resolves the path to `/home/maya/development/hippocampus/knowledge/project.ttl`.

#### 2: Dot-Relative Path

Maya's AI passes `./data/people.ttl` as a source. The project directory is `/home/maya/development/hippocampus`. The tool resolves to `/home/maya/development/hippocampus/data/people.ttl`.

#### 3: Absolute Path Unchanged

Maya's AI passes `/home/maya/datasets/imported.ttl` as a source. The tool detects it is already absolute and does not modify it.

### UAT Scenarios (BDD)

#### Scenario: Resolve a simple relative path

Given Maya's project directory is "/home/maya/development/hippocampus"
And the source is "knowledge/project.ttl"
When sparql_query processes the source
Then the path is resolved to "/home/maya/development/hippocampus/knowledge/project.ttl"

#### Scenario: Resolve a dot-relative path

Given Maya's project directory is "/home/maya/development/hippocampus"
And the source is "./data/people.ttl"
When sparql_query processes the source
Then the path is resolved to "/home/maya/development/hippocampus/data/people.ttl"

#### Scenario: Leave absolute paths unchanged

Given the source is "/home/maya/datasets/imported.ttl"
When sparql_query processes the source
Then the path remains "/home/maya/datasets/imported.ttl"

#### Scenario: Resolve against context.directory not process.cwd()

Given Maya's project directory (context.directory) is "/home/maya/development/hippocampus"
And the process cwd is "/tmp"
And the source is "knowledge/project.ttl"
When sparql_query processes the source
Then the path is resolved to "/home/maya/development/hippocampus/knowledge/project.ttl"

### Acceptance Criteria

- [ ] Relative paths are resolved against `context.directory`
- [ ] Dot-relative paths (`./data/file.ttl`) resolve correctly
- [ ] Absolute paths are not modified
- [ ] Resolution uses `context.directory`, not `process.cwd()`

### Outcome KPIs

- **Who**: AI assistant
- **Does what**: Uses short relative paths to query local files
- **By how much**: AI can reference files by project-relative path instead of absolute path (100% of relative paths resolve correctly)
- **Measured by**: Acceptance tests for relative and absolute path handling
- **Baseline**: No path resolution exists; all paths would need to be absolute

### Technical Notes

- Resolution base: `context.directory` from OpenCode ToolContext
- Standard `path.resolve(context.directory, filePath)` semantics expected
- Must not affect URL sources (URLs should bypass resolution)

---

## US-LR-03: Pre-Validate File Existence with Clear Error

### Problem

Maya is a developer whose AI assistant passes a file path to `sparql_query`, but the file does not exist (typo in path, file moved, wrong directory). Without pre-validation, Comunica runs, fails with a cryptic error, and the AI cannot tell the user what went wrong. The AI should get a clear "File not found" message instantly, without waiting for Comunica to start and fail.

### Who

- Developer | AI encounters missing local files | Wants clear error messages for self-correction

### Solution

The sparql_query tool checks that each file path source exists on disk before calling Comunica. If a file is missing, it returns a clear error containing "File not found" and the resolved path.

### Domain Examples

#### 1: Missing File -- Clear Error

Maya's AI passes `knowledge/decisions.ttl` but the file was renamed to `knowledge/architectural-decisions.ttl`. The tool resolves the path to `/home/maya/development/hippocampus/knowledge/decisions.ttl`, checks the filesystem, finds no file, and returns: "File not found: /home/maya/development/hippocampus/knowledge/decisions.ttl". The AI tells Maya the file was not found.

#### 2: File Exists -- No Error

Maya's AI passes `knowledge/project.ttl`. The file exists at the resolved path. The tool proceeds to convert the path to a file:// URL and query it. No error occurs.

#### 3: One of Multiple Files Missing -- Error Identifies Which

Maya's AI passes two sources: `knowledge/project.ttl` (exists) and `knowledge/missing.ttl` (does not exist). The tool validates both, finds that `missing.ttl` does not exist, and returns an error identifying the missing file specifically.

### UAT Scenarios (BDD)

#### Scenario: Clear error for missing file

Given Maya's AI passes source "knowledge/decisions.ttl"
And no file exists at the resolved path "/home/maya/development/hippocampus/knowledge/decisions.ttl"
When sparql_query processes the source
Then the tool returns an error containing "File not found"
And the error message contains "/home/maya/development/hippocampus/knowledge/decisions.ttl"
And Comunica CLI is not invoked

#### Scenario: No error for existing file

Given Maya's AI passes source "knowledge/project.ttl"
And the file exists at the resolved path
When sparql_query processes the source
Then no file validation error occurs
And execution proceeds to the Comunica CLI step

#### Scenario: Error identifies which file is missing from multiple sources

Given Maya's AI passes sources "knowledge/project.ttl" and "knowledge/missing.ttl"
And "knowledge/project.ttl" exists but "knowledge/missing.ttl" does not
When sparql_query processes the sources
Then the tool returns an error containing "File not found"
And the error identifies "knowledge/missing.ttl" (resolved path)

#### Scenario: URL sources are not file-validated

Given Maya's AI passes source "https://query.wikidata.org/sparql"
When sparql_query processes the source
Then no file existence check is performed
And the URL is passed directly to Comunica

### Acceptance Criteria

- [ ] Missing files produce an error containing "File not found"
- [ ] Error message includes the resolved absolute path
- [ ] Comunica CLI is not invoked when a file source is missing
- [ ] URL sources are not file-validated
- [ ] Existing files pass validation silently

### Outcome KPIs

- **Who**: AI assistant
- **Does what**: Gets clear, actionable error when a local file is missing
- **By how much**: 100% of missing-file errors are caught before Comunica, with clear path in error message
- **Measured by**: Acceptance tests for missing and existing file scenarios
- **Baseline**: Currently, file paths are rejected at schema level; no file validation exists

### Technical Notes

- Validation: check file exists (e.g., `fs.access` or `fs.stat`) before Comunica invocation
- Only file path sources are validated; URL sources skip validation
- Validation occurs after path resolution (so relative paths are already absolute)

---

## US-LR-04: Convert File Paths to file:// URLs for Comunica

### Problem

Maya is a developer whose AI assistant has a local Turtle file and wants to query it. Comunica requires file:// URLs to read local files, but the AI naturally provides file system paths like `knowledge/project.ttl`. Without automatic conversion, the AI would need to manually construct `file:///home/maya/development/hippocampus/knowledge/project.ttl` -- a detail it should not need to know about.

### Who

- Developer | AI passes file paths | Wants Comunica to receive valid file:// URLs automatically

### Solution

The sparql_query tool converts validated file paths to file:// URLs before passing them to Comunica. URLs are passed through unchanged.

### Domain Examples

#### 1: Absolute Path Converted to file:// URL -- Happy Path

Maya's AI passes `/home/maya/knowledge/people.ttl` (after resolution). The tool converts it to `file:///home/maya/knowledge/people.ttl` and passes it to Comunica. Comunica reads the local file and returns SPARQL results.

#### 2: Resolved Relative Path Converted

Maya's AI passes `knowledge/project.ttl`. After resolution to `/home/maya/development/hippocampus/knowledge/project.ttl`, the tool converts it to `file:///home/maya/development/hippocampus/knowledge/project.ttl`.

#### 3: URL Source Passed Through Unchanged

Maya's AI passes `https://query.wikidata.org/sparql`. The tool detects it is already a URL and passes it to Comunica unchanged.

### UAT Scenarios (BDD)

#### Scenario: Convert absolute file path to file:// URL

Given Maya's AI passes source "/home/maya/knowledge/people.ttl"
And the file exists at that path
When sparql_query passes the source to Comunica
Then the CLI receives "file:///home/maya/knowledge/people.ttl" as the source

#### Scenario: Convert resolved relative path to file:// URL

Given Maya's project directory is "/home/maya/development/hippocampus"
And the AI passes source "knowledge/project.ttl"
And the file exists at the resolved path
When sparql_query passes the source to Comunica
Then the CLI receives "file:///home/maya/development/hippocampus/knowledge/project.ttl" as the source

#### Scenario: URL source passed through without conversion

Given Maya's AI passes source "https://query.wikidata.org/sparql"
When sparql_query passes the source to Comunica
Then the CLI receives "https://query.wikidata.org/sparql" unchanged

#### Scenario: Comunica successfully queries a local file via file:// URL

Given Maya has a Turtle file at "/home/maya/knowledge/people.ttl" containing:
  """
  @prefix foaf: <http://xmlns.com/foaf/0.1/> .
  <http://example.org/maya> foaf:name "Maya Chen" .
  """
And a SPARQL query "PREFIX foaf: <http://xmlns.com/foaf/0.1/> SELECT ?name WHERE { ?s foaf:name ?name }"
When the AI calls sparql_query with the query and source "/home/maya/knowledge/people.ttl"
Then the tool returns results containing "Maya Chen"

### Acceptance Criteria

- [ ] File paths are converted to file:// URLs before passing to Comunica
- [ ] Converted URLs are valid (correct `file:///` prefix for absolute paths)
- [ ] URL sources (http://, https://, file://) are passed through unchanged
- [ ] Comunica successfully reads local files via the converted file:// URLs

### Outcome KPIs

- **Who**: AI assistant (on behalf of developer)
- **Does what**: Queries local RDF files via SPARQL through file:// URL conversion
- **By how much**: 100% of valid local file paths produce working file:// URLs for Comunica
- **Measured by**: Acceptance tests verifying end-to-end local file queries
- **Baseline**: No file path to URL conversion exists; local files cannot be queried

### Technical Notes

- Conversion: `pathToFileURL()` from `node:url` or equivalent string construction
- URL detection: sources starting with a known scheme (http://, https://, file://) are URLs
- Conversion occurs after path resolution and file validation

---

## US-LR-05: Mixed Sources -- Local Files and Remote URLs in One Query

### Problem

Maya is a developer whose AI assistant needs to combine local knowledge with remote knowledge bases in a single SPARQL query. For example, the AI might want to enrich local project facts with labels from Wikidata, or cross-reference a local dataset with a remote one. Without mixed source support, the AI would need to run separate queries and manually combine results.

### Who

- Developer | AI needs federated queries | Wants to combine local and remote knowledge in one SPARQL query

### Solution

The sparql_query tool processes each source independently: file paths are resolved, validated, and converted to file:// URLs; URLs are passed through. All processed sources are passed to Comunica together, enabling federated queries.

### Domain Examples

#### 1: Local File + Remote Endpoint -- Happy Path

Maya's AI queries both the local project ontology and DBpedia: `sources: ["knowledge/project.ttl", "https://fragments.dbpedia.org/2016-04/en"]`. The tool resolves and converts the file path, passes the URL through, and Comunica federates across both sources.

#### 2: Multiple Local Files

Maya's AI queries two local files: `sources: ["knowledge/people.ttl", "knowledge/projects.ttl"]`. Both paths are resolved, validated, and converted. Comunica queries across both local files.

#### 3: Local File + Remote URL with One Missing File

Maya's AI passes `sources: ["knowledge/people.ttl", "knowledge/missing.ttl", "https://query.wikidata.org/sparql"]`. The tool detects `missing.ttl` does not exist and returns an error before any Comunica invocation.

### UAT Scenarios (BDD)

#### Scenario: Combine local file and remote URL

Given Maya's AI passes sources:
  | source                                     |
  | knowledge/project.ttl                      |
  | https://fragments.dbpedia.org/2016-04/en   |
And the local file exists
When sparql_query passes sources to Comunica
Then the CLI receives "file:///home/maya/.../knowledge/project.ttl" and "https://fragments.dbpedia.org/2016-04/en"

#### Scenario: Combine multiple local files

Given Maya's AI passes sources:
  | source                    |
  | knowledge/people.ttl      |
  | knowledge/projects.ttl    |
And both files exist
When sparql_query passes sources to Comunica
Then the CLI receives two file:// URLs

#### Scenario: Mixed sources with one missing file fails fast

Given Maya's AI passes sources:
  | source                                     |
  | knowledge/people.ttl                       |
  | knowledge/missing.ttl                      |
  | https://query.wikidata.org/sparql          |
And "knowledge/people.ttl" exists but "knowledge/missing.ttl" does not
When sparql_query processes the sources
Then the tool returns an error containing "File not found"
And Comunica CLI is not invoked

### Acceptance Criteria

- [ ] Local files and URLs can be mixed in the same sources array
- [ ] File paths are converted to file:// URLs; URLs are passed through
- [ ] Multiple local files can be queried together
- [ ] Missing files in a mixed set fail fast with clear error
- [ ] Comunica receives all valid sources in the CLI arguments

### Outcome KPIs

- **Who**: AI assistant
- **Does what**: Federates queries across local files and remote endpoints
- **By how much**: 100% of valid mixed-source queries produce federated results
- **Measured by**: Acceptance tests for mixed source scenarios
- **Baseline**: Currently impossible -- file paths rejected at schema level

### Technical Notes

- Each source is processed independently: classify, resolve (if file), validate (if file), convert (if file)
- Order of sources in CLI arguments should match order provided by AI
- wikidata_query always provides a URL source, so it is unaffected by this change

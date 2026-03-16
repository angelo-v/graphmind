<!-- markdownlint-disable MD024 -->

# User Stories -- query-wikidata

## US-QW-01: Core SPARQL Execution via Comunica CLI

### Problem

Angelo is a developer whose AI assistant needs to query RDF knowledge graphs for factual data. The AI cannot use Comunica programmatically because OpenCode's runtime is missing the undici dependency. Without a working CLI execution path, the AI has no way to query structured knowledge sources and must rely on potentially hallucinated training data.

### Who

- Developer | Using OpenCode with Hippocampus plugin | Wants grounded factual answers from knowledge graphs

### Solution

The sparql_query tool executes SPARQL queries by writing them to a temporary file and shelling out to the comunica-sparql CLI, returning the stdout results to the AI.

### Domain Examples

#### 1: Query DBpedia for Programming Languages -- Happy Path

Angelo asks his AI about programming language paradigms. The AI constructs a SELECT query against DBpedia's Triple Pattern Fragments endpoint. The tool writes the query to `/tmp/comunica-query-1710582400000.sparql`, executes `comunica-sparql "https://fragments.dbpedia.org/2016-04/en" -f "/tmp/comunica-query-1710582400000.sparql"`, and returns JSON results listing languages and their paradigms.

#### 2: Query Multiple Sources Simultaneously

Angelo's AI needs to cross-reference data from both DBpedia and a local RDF file. The tool includes both `"https://fragments.dbpedia.org/2016-04/en"` and `"file:///home/angelo/data/local.ttl"` as sources in the CLI command. Comunica federates across both sources.

#### 3: Query With Custom Output Format

Angelo's AI requests results in CSV format for easier parsing. The tool adds `-t "text/csv"` to the CLI command. The CSV output is returned as-is.

#### 4: CLI Execution Fails -- Command Not Found

Angelo's OpenCode installation has a corrupted `node_modules` (e.g., partial install, disk error). The `comunica-sparql` binary is missing even though it's declared as a dependency. The tool tries to execute the CLI binary at `node_modules/.bin/comunica-sparql` and fails. The error message says "SPARQL query failed: ..." with the original system error.

### UAT Scenarios (BDD)

#### Scenario: Execute a SELECT query and return results

Given Angelo's AI has a SPARQL query "SELECT ?lang ?paradigm WHERE { ?lang dbo:paradigm ?paradigm } LIMIT 5"
And the target source is "https://fragments.dbpedia.org/2016-04/en"
When the AI calls sparql_query with the query and source
Then the tool returns the CLI stdout containing query results
And the CLI was executed with the source URL and a query file flag

#### Scenario: Execute a query against multiple sources

Given Angelo's AI has a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 3"
And the target sources are "https://fragments.dbpedia.org/2016-04/en" and "https://query.wikidata.org/sparql"
When the AI calls sparql_query with the query and both sources
Then both source URLs appear in the CLI command

#### Scenario: Execute a query with CSV output format

Given Angelo's AI has a SPARQL query "SELECT ?s ?p WHERE { ?s ?p ?o } LIMIT 3"
And the target source is "https://fragments.dbpedia.org/2016-04/en"
And the output format is "text/csv"
When the AI calls sparql_query with the query, source, and output format
Then the CLI command includes "-t" followed by "text/csv"

#### Scenario: Execute a query with all optional parameters

Given Angelo's AI has a SPARQL query with all optional parameters set:
  | parameter    | value                              |
  | outputFormat | application/sparql-results+json    |
  | baseIRI      | http://example.org/                |
  | lenient      | true                               |
  | httpTimeout  | 30000                              |
  | logLevel     | info                               |
When the AI calls sparql_query
Then the CLI command includes flags for all parameters

#### Scenario: Handle empty results

Given Angelo's AI executes a SPARQL query that matches nothing
And the CLI produces empty stdout
When the AI calls sparql_query
Then the tool returns a message containing "Query executed successfully, no output"

### Acceptance Criteria

- [ ] sparql_query executes SPARQL queries via comunica-sparql CLI
- [ ] Supports single and multiple source URLs
- [ ] Supports optional parameters: outputFormat, baseIRI, lenient, httpTimeout, logLevel
- [ ] Returns CLI stdout as the result string
- [ ] Returns fallback message when stdout is empty
- [ ] CLI is executed with the project directory as working directory
- [ ] CLI output buffer is set to 10MB

### Outcome KPIs

- **Who**: AI assistant (on behalf of developer)
- **Does what**: Successfully executes SPARQL queries and returns results
- **By how much**: 100% of well-formed queries against reachable endpoints return results
- **Measured by**: Acceptance test pass rate
- **Baseline**: Existing implementation works but lacks test coverage

### Technical Notes

- Must use CLI shell-out, not programmatic Comunica (undici dependency issue)
- CLI binary path: `{context.directory}/node_modules/.bin/comunica-sparql`
- 10MB maxBuffer for large result sets

---

## US-QW-02: Temp File Lifecycle Management

### Problem

Angelo is a developer whose plugin creates temporary files in the OS temp directory every time a SPARQL query runs. If these files are not reliably cleaned up -- on success, on failure, on timeout -- they accumulate and waste disk space. Worse, if cleanup errors mask the original query error, debugging becomes difficult.

### Who

- Developer | Running Hippocampus plugin in production | Wants no resource leaks from query execution

### Solution

The sparql_query tool manages temporary query files with guaranteed cleanup: files are created before execution, deleted after execution (in a finally block), and cleanup failures are silently ignored so they never mask the original error.

### Domain Examples

#### 1: Successful Query -- File Cleaned Up

Angelo's AI queries Wikidata for the population of Berlin. The tool writes the query to `/tmp/comunica-query-1710582400000.sparql`, executes successfully, then deletes the temp file. After execution, no temp file remains.

#### 2: Failed Query -- File Still Cleaned Up

Angelo's AI sends a malformed SPARQL query. The CLI execution fails with a syntax error. The tool still deletes `/tmp/comunica-query-1710582400001.sparql` before re-throwing the error. The developer sees the query error, not a cleanup error.

#### 3: Cleanup Itself Fails -- Error Silenced

Angelo's AI runs a query on a system where the temp file was already deleted by an OS cleanup daemon. The `unlink` call fails with ENOENT. The tool ignores this cleanup failure. If the query succeeded, the success result is returned. If the query failed, the query error is thrown.

### UAT Scenarios (BDD)

#### Scenario: Temp file created before CLI execution

Given Angelo's AI calls sparql_query with a valid query
When the tool prepares for execution
Then a file named "comunica-query-{timestamp}.sparql" is written to the OS temp directory
And the file contains the SPARQL query text

#### Scenario: Temp file deleted after successful execution

Given Angelo's AI calls sparql_query and the query executes successfully
When the execution completes
Then the temporary query file is deleted

#### Scenario: Temp file deleted after failed execution

Given Angelo's AI calls sparql_query and the CLI execution fails
When the error is caught
Then the temporary query file is still deleted
And the original error is re-thrown with "SPARQL query failed" prefix

#### Scenario: Cleanup failure does not mask query error

Given Angelo's AI calls sparql_query and the CLI execution fails
And the temp file deletion also fails (e.g., file already removed)
When the error propagates
Then the original query error is thrown
And the cleanup failure is silently ignored

### Acceptance Criteria

- [ ] Temp file is written to `os.tmpdir()` with naming pattern `comunica-query-{timestamp}.sparql`
- [ ] Temp file is deleted after successful execution
- [ ] Temp file is deleted after failed execution
- [ ] Cleanup failure is silently caught and ignored
- [ ] Cleanup failure never masks the original query error

### Outcome KPIs

- **Who**: System (Hippocampus plugin runtime)
- **Does what**: Cleans up all temporary query files
- **By how much**: 0 orphaned temp files after any execution path
- **Measured by**: Acceptance tests covering success, error, and cleanup-failure paths
- **Baseline**: Current implementation has cleanup but it is untested for edge cases

### Technical Notes

- Temp file location: `os.tmpdir()` (platform-dependent)
- Cleanup via `unlink(queryFile).catch(() => {})` pattern
- File naming uses `Date.now()` for uniqueness

---

## US-QW-03: Wikidata Prefix Injection and Endpoint Binding

### Problem

Angelo is a developer whose AI assistant needs to query Wikidata but should not need to know about RDF namespace prefixes or the Wikidata SPARQL endpoint URL. These are implementation details of the semantic web that create unnecessary friction. If the AI must remember to include 8 PREFIX declarations and the exact endpoint URL every time, queries will fail frequently and the AI will waste tokens on boilerplate.

### Who

- Developer | Using AI to query Wikidata for facts | Wants queries to "just work" without RDF ceremony

### Solution

The wikidata_query tool automatically injects standard Wikidata PREFIX declarations when absent and always binds to the Wikidata SPARQL endpoint, so the AI only needs to provide the query logic itself.

### Domain Examples

#### 1: Query Without Prefixes -- Prefixes Auto-Injected

Angelo's AI wants to find what Dennis Ritchie created. It constructs: `SELECT ?langLabel WHERE { wd:Q92604 wdt:P61 ?lang . SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . } }`. The tool detects no PREFIX declarations, prepends all 8 standard prefixes, sets the Wikidata endpoint, and executes. The query succeeds because `wd:`, `wdt:`, `wikibase:`, and `bd:` are now defined.

#### 2: Query With Existing Prefixes -- No Duplication

Angelo's AI already includes PREFIX declarations in its query: `PREFIX wd: <http://www.wikidata.org/entity/> SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10`. The tool detects the existing PREFIX, does not inject additional prefixes, and passes the query through unchanged.

#### 3: Query With Lowercase "prefix" -- Case-Insensitive Detection

Angelo's AI generates: `prefix wd: <http://www.wikidata.org/entity/> SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }`. The tool's regex `/PREFIX\s+\w+:/i` detects the lowercase prefix declaration. No additional prefixes are injected.

### UAT Scenarios (BDD)

#### Scenario: Inject prefixes when query has none

Given Angelo's AI constructs a Wikidata query without PREFIX declarations:
  "SELECT ?langLabel WHERE { wd:Q92604 wdt:P61 ?lang . SERVICE wikibase:label { bd:serviceParam wikibase:language \"en\" . } }"
When the AI calls wikidata_query
Then the query sent to sparql_query contains "PREFIX wd:" and "PREFIX wdt:" and "PREFIX wikibase:" and "PREFIX p:" and "PREFIX ps:" and "PREFIX pq:" and "PREFIX rdfs:" and "PREFIX bd:"
And the source is "https://query.wikidata.org/sparql"

#### Scenario: Preserve existing prefixes without duplication

Given Angelo's AI constructs a query with existing PREFIX declarations:
  "PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10"
When the AI calls wikidata_query
Then the query sent to sparql_query contains exactly 1 occurrence of "PREFIX wd:"
And no additional prefixes are injected

#### Scenario: Detect lowercase prefix keyword

Given Angelo's AI constructs a query with lowercase "prefix":
  "prefix wd: <http://www.wikidata.org/entity/> SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }"
When the AI calls wikidata_query
Then the existing prefix is detected
And no additional prefixes are injected

#### Scenario: Bind to Wikidata endpoint automatically

Given Angelo's AI calls wikidata_query with any query
When the tool delegates to sparql_query
Then the sources array is ["https://query.wikidata.org/sparql"]

### Acceptance Criteria

- [ ] Prefixes injected when no PREFIX declaration detected (case-insensitive regex)
- [ ] All 8 standard Wikidata prefixes injected: wd:, wdt:, wikibase:, p:, ps:, pq:, rdfs:, bd:
- [ ] Existing PREFIX declarations preserved without duplication
- [ ] Detection is case-insensitive (PREFIX, prefix, Prefix all detected)
- [ ] Wikidata endpoint URL always set as the sole source

### Outcome KPIs

- **Who**: AI assistant
- **Does what**: Successfully queries Wikidata without including PREFIX declarations
- **By how much**: 100% of prefix-free queries execute successfully
- **Measured by**: Acceptance test pass rate for prefix injection scenarios
- **Baseline**: Current implementation works but lacks thorough prefix detection edge case coverage

### Technical Notes

- Detection regex: `/PREFIX\s+\w+:/i`
- All-or-nothing injection: if any prefix exists, none are injected
- Endpoint: `https://query.wikidata.org/sparql` (hardcoded constant)

---

## US-QW-04: Wikidata Parameter Defaults and Passthrough

### Problem

Angelo is a developer whose AI assistant queries Wikidata with varying needs -- sometimes a simple lookup needing default settings, sometimes a complex aggregation needing a longer timeout or debug logging. Without sensible defaults, every call requires specifying timeout values. Without clean passthrough, the AI cannot customize behavior when needed.

### Who

- Developer | Running diverse Wikidata queries | Wants sensible defaults with override capability

### Solution

The wikidata_query tool applies a 30-second default timeout and passes through all optional parameters (outputFormat, httpTimeout, logLevel) to sparql_query without modification.

### Domain Examples

#### 1: Simple Query -- Defaults Applied

Angelo's AI asks for the country of Paris with no options: `wikidataQuery.execute({ query: "SELECT ?countryLabel WHERE { wd:Q90 wdt:P17 ?country . SERVICE wikibase:label { bd:serviceParam wikibase:language \"en\" . } }" })`. The tool uses the default 30,000ms timeout. The query completes in 2 seconds.

#### 2: Complex Query -- Custom Timeout

Angelo's AI runs a heavy aggregation query counting all Nobel Prize laureates by country. It sets `httpTimeout: 60000` because this query is known to be slow. The custom timeout overrides the 30s default.

#### 3: Debug Session -- Custom Log Level and Format

Angelo's AI is debugging a failing query. It sets `logLevel: "debug"` and `outputFormat: "text/csv"`. Both parameters pass through to sparql_query and appear as CLI flags.

### UAT Scenarios (BDD)

#### Scenario: Default timeout applied when none specified

Given Angelo's AI calls wikidata_query without specifying httpTimeout
When the tool delegates to sparql_query
Then httpTimeout is set to 30000

#### Scenario: Custom timeout overrides default

Given Angelo's AI calls wikidata_query with httpTimeout 60000
When the tool delegates to sparql_query
Then httpTimeout is set to 60000

#### Scenario: Output format passes through

Given Angelo's AI calls wikidata_query with outputFormat "text/csv"
When the tool delegates to sparql_query
Then outputFormat is "text/csv"

#### Scenario: Log level passes through

Given Angelo's AI calls wikidata_query with logLevel "debug"
When the tool delegates to sparql_query
Then logLevel is "debug"

### Acceptance Criteria

- [ ] Default httpTimeout is 30,000ms when not specified
- [ ] Custom httpTimeout overrides the default
- [ ] outputFormat passes through to sparql_query unchanged
- [ ] logLevel passes through to sparql_query unchanged

### Outcome KPIs

- **Who**: AI assistant
- **Does what**: Queries Wikidata with appropriate timeouts and options
- **By how much**: 0 unnecessary timeout failures on standard queries
- **Measured by**: Acceptance tests for default and override paths
- **Baseline**: Current implementation has defaults but passthrough is untested

---

## US-QW-05: Actionable Error Messages with Recovery Guidance

### Problem

Angelo is a developer whose AI assistant encounters errors when querying Wikidata -- timeouts on complex queries, syntax mistakes in generated SPARQL, network failures. Generic error messages like "SPARQL query failed" give the AI no information about how to recover. The AI cannot self-correct without specific guidance about what went wrong and what to try next.

### Who

- Developer | AI encounters query failures | Wants the AI to self-correct without human intervention

### Solution

Both tools provide error messages tailored to the failure type: timeout errors suggest simplification, syntax errors list common issues and link to the Wikidata query editor, and general errors link to documentation. All errors preserve the original cause for debugging.

### Domain Examples

#### 1: Timeout on Complex Aggregation -- Timeout Guidance

Angelo's AI runs a query counting all humans in Wikidata. It times out after 30 seconds. The error message says: "Wikidata query failed: Query timeout after 30000ms. Tip: Try simplifying your query or increasing the httpTimeout parameter." The AI simplifies the query by adding a LIMIT and retries.

#### 2: Missing Dot in Triple Pattern -- Syntax Guidance

Angelo's AI generates `SELECT ?s WHERE { ?s wdt:P31 wd:Q5 ?s wdt:P17 ?country }` (missing dot between patterns). The error says: "Wikidata query failed: SPARQL syntax error... Tip: Check your SPARQL syntax. Common issues include: Missing dots (.) at the end of triple patterns..." The AI adds the missing dot and retries.

#### 3: Wikidata Endpoint Down -- General Guidance

The Wikidata endpoint returns a 503. The error says: "Wikidata query failed: ... Tip: Visit https://query.wikidata.org to test your query." The AI reports to the user that Wikidata is temporarily unavailable.

#### 4: Original Error Preserved

Any error thrown by wikidata_query includes `{ cause: originalError }`, allowing stack trace inspection during debugging.

### UAT Scenarios (BDD)

#### Scenario: Timeout error includes simplification guidance

Given Angelo's AI runs a Wikidata query that times out
When wikidata_query catches the error
Then the error message contains "Wikidata query failed"
And the error message mentions "httpTimeout parameter"
And the error message suggests simplifying the query

#### Scenario: Syntax error includes common issues list

Given Angelo's AI runs a Wikidata query with invalid SPARQL syntax
When wikidata_query catches the error
Then the error message contains "Wikidata query failed"
And the error message mentions "Missing dots (.)"
And the error message mentions "Wikidata prefixes (wd:, wdt:, p:, ps:, pq:)"
And the error message links to "https://query.wikidata.org"

#### Scenario: General error includes documentation links

Given Angelo's AI runs a Wikidata query that fails for an unknown reason
When wikidata_query catches the error
Then the error message contains "Wikidata query failed"
And the error message links to "https://query.wikidata.org"
And the error message links to "https://www.wikidata.org"

#### Scenario: Original error preserved as cause

Given Angelo's AI runs a Wikidata query that fails with error "Connection refused"
When wikidata_query catches and re-throws
Then the thrown error has a cause property
And the cause is the original "Connection refused" error

#### Scenario: sparql_query stderr error in non-lenient mode

Given the Comunica CLI writes "Error: Invalid query syntax" to stderr
And lenient mode is not enabled
When sparql_query processes the result
Then it throws an error containing "Comunica error"

#### Scenario: sparql_query ignores stderr warnings

Given the Comunica CLI writes "Warning: Slow query performance" to stderr
And lenient mode is not enabled
When sparql_query processes the result
Then it returns the query results without error

#### Scenario: sparql_query suppresses errors in lenient mode

Given the Comunica CLI writes "Error: Some connection issue" to stderr
And lenient mode is enabled
When sparql_query processes the result
Then it returns the query results without error

### Acceptance Criteria

- [ ] Timeout errors include guidance about simplifying query and httpTimeout parameter
- [ ] Syntax errors list common SPARQL issues and link to query.wikidata.org
- [ ] General errors link to query.wikidata.org and wikidata.org
- [ ] All wikidata_query errors preserve original error as cause
- [ ] sparql_query throws on stderr containing "error" in non-lenient mode
- [ ] sparql_query ignores stderr warnings (no "error" keyword) in non-lenient mode
- [ ] sparql_query ignores all stderr in lenient mode

### Outcome KPIs

- **Who**: AI assistant
- **Does what**: Self-corrects after query failures using error guidance
- **By how much**: AI can identify the failure type and appropriate recovery action in 100% of categorized error cases
- **Measured by**: Acceptance tests for each error category (timeout, syntax, general)
- **Baseline**: Current implementation has error categorization but it is not tested for accuracy

---

## US-QW-06: Safe Command Construction

### Problem

Angelo is a developer whose plugin constructs shell commands from user-provided input (source URLs, file paths). The current implementation uses string concatenation with double-quoting. If a source URL or query file path contains characters that break out of double quotes (e.g., backticks, dollar signs, or double quotes), the CLI command could behave unpredictably or execute unintended commands.

### Who

- Developer | Publishing plugin to npm for others to install | Wants the tool to handle any valid URL safely

### Solution

The sparql_query tool constructs CLI commands such that untrusted input (source URLs, file paths, format strings) is properly isolated and cannot cause unintended shell behavior.

### Domain Examples

#### 1: URL with Query Parameters -- Safely Quoted

Angelo's AI queries a SPARQL endpoint with query parameters: `https://example.org/sparql?query=test&format=json`. The URL contains `&` which is a shell metacharacter. The tool quotes the URL so the shell treats it as a single argument.

#### 2: URL with Special Characters -- No Shell Injection

A source URL `https://example.org/data?name=$(whoami)` contains a shell command substitution pattern. The tool's quoting prevents `$(whoami)` from being executed by the shell.

#### 3: Multiple Parameters All Quoted

Angelo's AI provides a baseIRI, output format, and two source URLs. All string values that could contain special characters are quoted in the final CLI command.

### UAT Scenarios (BDD)

#### Scenario: Source URL with ampersands is safely quoted

Given Angelo's AI provides source URL "https://example.org/sparql?param=value&other=123"
When sparql_query builds the CLI command
Then the URL is wrapped in quotes in the command string
And the command executes without shell interpretation of "&"

#### Scenario: Query file path is quoted

Given sparql_query writes a query to a temp file
When it builds the CLI command
Then the file path is wrapped in quotes in the command string

#### Scenario: Output format string is quoted

Given Angelo's AI specifies output format "application/sparql-results+json"
When sparql_query builds the CLI command
Then the format string is wrapped in quotes after the "-t" flag

#### Scenario: Base IRI is quoted

Given Angelo's AI specifies base IRI "http://example.org/base#fragment"
When sparql_query builds the CLI command
Then the IRI is wrapped in quotes after the "-b" flag

### Acceptance Criteria

- [ ] Source URLs are quoted in the CLI command
- [ ] Query file paths are quoted in the CLI command
- [ ] Output format strings are quoted in the CLI command
- [ ] Base IRI strings are quoted in the CLI command
- [ ] Shell metacharacters in URLs do not cause unintended behavior

### Outcome KPIs

- **Who**: End users installing Hippocampus
- **Does what**: Plugin handles any valid URL without security issues
- **By how much**: 0 command injection vectors in CLI command construction
- **Measured by**: Acceptance tests with shell metacharacters in inputs
- **Baseline**: Current implementation quotes with double quotes but this is untested

### Technical Notes

- Current implementation uses `"${value}"` quoting via template literals
- Risk: double quotes inside values could break quoting
- This story specifies the behavior (safe handling); the DESIGN wave determines the implementation approach

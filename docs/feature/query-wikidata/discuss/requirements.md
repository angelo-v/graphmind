# Requirements -- query-wikidata

## Feature Overview

The query-wikidata feature provides two OpenCode plugin tools (`sparql_query` and `wikidata_query`) that enable AI assistants to query structured knowledge bases for factual information. `wikidata_query` is a convenience wrapper around `sparql_query` that hides RDF complexity (Wikidata prefixes, endpoint configuration) from the AI.

## Job Story

When I ask my AI assistant about real-world facts or project-specific knowledge, I want to have it query structured knowledge sources instead of relying on training data, so that I get accurate, grounded answers instead of hallucinations.

## Functional Requirements

### FR-1: SPARQL Query Execution via CLI

The `sparql_query` tool executes SPARQL queries by shelling out to the Comunica CLI (`comunica-sparql`). It supports SELECT, CONSTRUCT, DESCRIBE, and ASK queries against one or more RDF data sources.

**Constraints**:
- Must use CLI execution (not programmatic Comunica) due to missing undici dependency in OpenCode runtime
- CLI binary located at `{context.directory}/node_modules/.bin/comunica-sparql`
- Results read from CLI stdout
- Maximum result buffer: 10MB

### FR-2: Temporary Query File Management

The tool writes the SPARQL query to a temporary file before CLI execution and cleans up the file after execution completes, regardless of success or failure.

**Constraints**:
- Temp files created in OS temp directory (`os.tmpdir()`)
- Cleanup must occur in all cases (success, error, timeout)
- Cleanup failures must not mask the original error

### FR-3: Wikidata Prefix Injection

The `wikidata_query` tool automatically injects standard Wikidata PREFIX declarations when the query does not already contain any. Detection is case-insensitive.

**Prefixes injected**: wd:, wdt:, wikibase:, p:, ps:, pq:, rdfs:, bd:

**Constraints**:
- Detection regex: `/PREFIX\s+\w+:/i`
- If any PREFIX declaration exists, no injection occurs (all-or-nothing)
- Injected prefixes prepended to the query string

### FR-4: Wikidata Endpoint Binding

The `wikidata_query` tool automatically sets `https://query.wikidata.org/sparql` as the query source, so the AI never needs to know the endpoint URL.

### FR-5: Wikidata Default Timeout

The `wikidata_query` tool defaults the HTTP timeout to 30,000ms. Custom timeouts override this default.

### FR-6: Parameter Passthrough

The `wikidata_query` tool passes through optional parameters (outputFormat, httpTimeout, logLevel) to `sparql_query` without modification.

### FR-7: Actionable Error Messages

Both tools provide error messages that help the AI self-correct:

- **Timeout errors**: Guidance to simplify query or increase httpTimeout
- **Syntax errors**: List of common SPARQL issues + link to query.wikidata.org
- **General errors**: Links to query.wikidata.org and wikidata.org for manual lookup
- All errors preserve the original error as `cause`

### FR-8: CLI Stderr Handling

The `sparql_query` tool distinguishes between stderr errors and warnings:

- In non-lenient mode: stderr containing "error" (case-insensitive) raises an error
- In non-lenient mode: stderr without "error" is ignored (warnings pass through)
- In lenient mode: all stderr is ignored

### FR-9: Safe Command Construction

The `sparql_query` tool constructs CLI commands safely:

- Source URLs are quoted to handle special characters
- Query file paths are quoted
- No user-provided input is passed unquoted to the shell

## Non-Functional Requirements

### NFR-1: Result Size

The tool supports results up to 10MB (maxBuffer setting). Results exceeding this limit cause an error.

### NFR-2: CLI Dependency

The feature depends on `comunica-sparql` CLI, which is automatically installed as a transitive dependency of Hippocampus via npm. The binary is resolved relative to `context.directory` at `node_modules/.bin/comunica-sparql`.

### NFR-3: Network Dependency

Both tools require network access to their target SPARQL endpoints. There is no offline fallback.

## Out of Scope

- Programmatic Comunica usage (blocked by undici dependency issue)
- Caching of query results
- Query optimization or rewriting
- Specific SPARQL pattern support (the AI writes whatever SPARQL is needed)
- Offline testing capabilities

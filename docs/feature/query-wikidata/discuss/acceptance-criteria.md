# Acceptance Criteria -- query-wikidata

## Traceability Matrix

| Story | Scenario | AC | Status |
|-------|----------|-----|--------|
| US-QW-01 | Execute SELECT query | AC-01-1 | Pending |
| US-QW-01 | Multiple sources | AC-01-2 | Pending |
| US-QW-01 | Custom output format | AC-01-3 | Pending |
| US-QW-01 | All optional parameters | AC-01-4 | Pending |
| US-QW-01 | Empty results fallback | AC-01-5 | Pending |
| US-QW-02 | Temp file created | AC-02-1 | Pending |
| US-QW-02 | Cleanup after success | AC-02-2 | Pending |
| US-QW-02 | Cleanup after failure | AC-02-3 | Pending |
| US-QW-02 | Cleanup failure silent | AC-02-4 | Pending |
| US-QW-03 | Inject prefixes | AC-03-1 | Pending |
| US-QW-03 | No duplication | AC-03-2 | Pending |
| US-QW-03 | Case-insensitive detection | AC-03-3 | Pending |
| US-QW-03 | Endpoint binding | AC-03-4 | Pending |
| US-QW-04 | Default timeout | AC-04-1 | Pending |
| US-QW-04 | Custom timeout override | AC-04-2 | Pending |
| US-QW-04 | Format passthrough | AC-04-3 | Pending |
| US-QW-04 | Log level passthrough | AC-04-4 | Pending |
| US-QW-05 | Timeout guidance | AC-05-1 | Pending |
| US-QW-05 | Syntax guidance | AC-05-2 | Pending |
| US-QW-05 | General error guidance | AC-05-3 | Pending |
| US-QW-05 | Error cause preserved | AC-05-4 | Pending |
| US-QW-05 | Stderr error detection | AC-05-5 | Pending |
| US-QW-05 | Stderr warning ignored | AC-05-6 | Pending |
| US-QW-05 | Lenient mode | AC-05-7 | Pending |
| US-QW-06 | URL quoting | AC-06-1 | Pending |
| US-QW-06 | File path quoting | AC-06-2 | Pending |
| US-QW-06 | Format string quoting | AC-06-3 | Pending |
| US-QW-06 | Base IRI quoting | AC-06-4 | Pending |

## Detailed Acceptance Criteria

### US-QW-01: Core SPARQL Execution

**AC-01-1**: Given a valid SPARQL SELECT query and a source URL, when the AI calls sparql_query, then the tool returns the CLI stdout containing query results.

**AC-01-2**: Given a query with multiple source URLs, when the AI calls sparql_query, then all source URLs appear in the CLI command.

**AC-01-3**: Given a query with outputFormat "text/csv", when the AI calls sparql_query, then the CLI command includes "-t" followed by "text/csv".

**AC-01-4**: Given a query with all optional parameters (outputFormat, baseIRI, lenient, httpTimeout, logLevel), when the AI calls sparql_query, then the CLI command includes flags for all parameters.

**AC-01-5**: Given a query that produces empty stdout, when the AI calls sparql_query, then the tool returns a message containing "Query executed successfully, no output".

### US-QW-02: Temp File Lifecycle

**AC-02-1**: Given any sparql_query call, when the tool prepares for execution, then a file named `comunica-query-{timestamp}.sparql` is written to the OS temp directory containing the query text.

**AC-02-2**: Given a successful query execution, when the execution completes, then the temporary query file is deleted.

**AC-02-3**: Given a failed query execution, when the error is caught, then the temporary query file is still deleted and the original error is re-thrown.

**AC-02-4**: Given a failed query where temp file deletion also fails, when the error propagates, then the original query error is thrown and the cleanup failure is silently ignored.

### US-QW-03: Prefix Injection and Endpoint Binding

**AC-03-1**: Given a Wikidata query without PREFIX declarations, when the AI calls wikidata_query, then all 8 standard prefixes are prepended (wd:, wdt:, wikibase:, p:, ps:, pq:, rdfs:, bd:).

**AC-03-2**: Given a Wikidata query with existing PREFIX declarations, when the AI calls wikidata_query, then no additional prefixes are injected and existing ones are preserved.

**AC-03-3**: Given a Wikidata query with lowercase "prefix" keyword, when the AI calls wikidata_query, then the existing prefix is detected and no injection occurs.

**AC-03-4**: Given any wikidata_query call, when the tool delegates to sparql_query, then the sources array is `["https://query.wikidata.org/sparql"]`.

### US-QW-04: Parameter Defaults and Passthrough

**AC-04-1**: Given a wikidata_query call without httpTimeout, when the tool delegates to sparql_query, then httpTimeout is 30000.

**AC-04-2**: Given a wikidata_query call with httpTimeout 60000, when the tool delegates to sparql_query, then httpTimeout is 60000.

**AC-04-3**: Given a wikidata_query call with outputFormat "text/csv", when the tool delegates to sparql_query, then outputFormat is "text/csv".

**AC-04-4**: Given a wikidata_query call with logLevel "debug", when the tool delegates to sparql_query, then logLevel is "debug".

### US-QW-05: Actionable Error Messages

**AC-05-1**: Given a timeout error, when wikidata_query catches it, then the message contains "httpTimeout parameter" and suggests simplifying the query.

**AC-05-2**: Given a syntax error, when wikidata_query catches it, then the message lists common issues and links to "https://query.wikidata.org".

**AC-05-3**: Given a general error, when wikidata_query catches it, then the message links to "https://query.wikidata.org" and "https://www.wikidata.org".

**AC-05-4**: Given any wikidata_query error, when it is re-thrown, then the thrown error has a `cause` property containing the original error.

**AC-05-5**: Given CLI stderr containing "error" (case-insensitive) and lenient mode off, when sparql_query processes results, then it throws containing "Comunica error".

**AC-05-6**: Given CLI stderr containing "Warning" (no "error" keyword) and lenient mode off, when sparql_query processes results, then it returns results without error.

**AC-05-7**: Given CLI stderr containing "Error" and lenient mode on, when sparql_query processes results, then it returns results without error.

### US-QW-06: Safe Command Construction

**AC-06-1**: Given a source URL with shell metacharacters, when sparql_query builds the CLI command, then the URL is wrapped in quotes.

**AC-06-2**: Given a temp file path, when sparql_query builds the CLI command, then the file path is wrapped in quotes.

**AC-06-3**: Given an output format string, when sparql_query builds the CLI command, then the format is wrapped in quotes.

**AC-06-4**: Given a base IRI with special characters, when sparql_query builds the CLI command, then the IRI is wrapped in quotes.

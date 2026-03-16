Feature: Hardening -- reliable temp file cleanup and safe command construction
  As a developer publishing the Hippocampus plugin
  I want temp files reliably cleaned up and CLI arguments safely constructed
  So that the plugin does not leak resources or mishandle untrusted input

  Background:
    Given the Hippocampus plugin is configured in a project directory

  # --- US-QW-01: Core SPARQL execution (continued) ---

  @skip
  Scenario: Execute a query against multiple sources simultaneously
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 3"
    And the target sources are:
      | source                                       |
      | https://fragments.dbpedia.org/2016-04/en     |
      | https://query.wikidata.org/sparql             |
    When the AI executes the SPARQL query with multiple sources
    Then the query is executed against all specified sources

  @skip
  Scenario: Execute a query with a custom output format
    Given a SPARQL query "SELECT ?s ?p WHERE { ?s ?p ?o } LIMIT 3"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    And the requested output format is "text/csv"
    When the AI executes the SPARQL query
    Then the results are returned in CSV format

  @skip
  Scenario: Execute a query with all optional parameters
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    And the following query options are set:
      | parameter    | value                           |
      | outputFormat | application/sparql-results+json |
      | baseIRI      | http://example.org/             |
      | lenient      | true                            |
      | httpTimeout  | 30000                           |
      | logLevel     | info                            |
    When the AI executes the SPARQL query
    Then all specified options are applied to the query execution

  @skip
  Scenario: Handle a query that returns no results
    Given a SPARQL query that matches nothing in the source data
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    When the AI executes the SPARQL query
    Then the tool reports the query executed successfully with no output

  # --- US-QW-02: Temp file lifecycle management ---

  @skip
  Scenario: Query file is created before execution
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    When the AI executes the SPARQL query
    Then a temporary query file is created in the system temp directory
    And the temporary file contains the SPARQL query text

  @skip
  Scenario: Temp file is cleaned up after successful execution
    Given a SPARQL query that executes successfully
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    When the AI executes the SPARQL query
    Then the temporary query file is deleted after execution completes

  @skip
  Scenario: Temp file is cleaned up after failed execution
    Given a SPARQL query that will cause an execution failure
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    When the AI executes the SPARQL query
    Then the execution fails with an error
    And the temporary query file is still deleted

  @skip
  Scenario: Cleanup failure does not mask the original query error
    Given a SPARQL query that will cause an execution failure
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    And the temporary file cleanup will also fail
    When the AI executes the SPARQL query
    Then the original query error is reported
    And the cleanup failure is silently ignored

  # --- US-QW-05: Error handling in sparql_query (stderr) ---

  @skip
  Scenario: CLI error output triggers failure in standard mode
    Given a SPARQL query execution where the CLI reports an error in its output
    And lenient mode is not enabled
    When the AI executes the SPARQL query
    Then the tool reports a CLI execution error

  @skip
  Scenario: CLI warning output is ignored in standard mode
    Given a SPARQL query execution where the CLI reports a warning in its output
    And lenient mode is not enabled
    When the AI executes the SPARQL query
    Then the query results are returned successfully
    And the warning is silently ignored

  @skip
  Scenario: CLI error output is suppressed in lenient mode
    Given a SPARQL query execution where the CLI reports an error in its output
    And lenient mode is enabled
    When the AI executes the SPARQL query
    Then the query results are returned successfully
    And the error output is suppressed

  # --- US-QW-05: Error cause preservation ---

  @skip
  Scenario: Original error is preserved as the cause of enriched errors
    Given a Wikidata query that fails with error "Connection refused"
    When the AI queries Wikidata
    Then the enriched error preserves the original "Connection refused" error as its cause

  # --- US-QW-06: Safe command construction (reframed per ADR-001) ---

  @skip
  Scenario: Source URL with shell metacharacters is passed as a distinct process argument
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://example.org/sparql?param=value&other=$(whoami)"
    When the AI executes the SPARQL query
    Then the source URL is passed as a distinct process argument without shell interpretation

  @skip
  Scenario: Query file path is passed as a distinct process argument
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    When the AI executes the SPARQL query
    Then the query file path is passed as a distinct process argument

  @skip
  Scenario: Output format string is passed as a distinct process argument
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    And the requested output format is "application/sparql-results+json"
    When the AI executes the SPARQL query
    Then the format string is passed as a distinct process argument

  @skip
  Scenario: Base IRI is passed as a distinct process argument
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    And the base IRI is "http://example.org/base#fragment"
    When the AI executes the SPARQL query
    Then the base IRI is passed as a distinct process argument

  @skip @property
  Scenario: Arguments are always isolated from shell interpretation regardless of content
    Given any valid combination of source URLs, output formats, and base IRIs
    When the AI executes the SPARQL query
    Then every argument is passed as a distinct process argument
    And no argument undergoes shell interpretation

Feature: Wikidata Factual Grounding
  As an AI assistant user
  I want factual questions answered from Wikidata's structured knowledge base
  So that I get accurate, grounded answers instead of hallucinations

  Background:
    Given the Hippocampus plugin is installed in OpenCode
    And the comunica-sparql CLI is available at node_modules/.bin/comunica-sparql

  # --- SPARQL Query Execution (sparql_query) ---

  Scenario: Execute a basic SPARQL SELECT query
    Given a SPARQL query "SELECT ?s ?p ?o WHERE { ?s ?p ?o } LIMIT 2"
    And the source "https://fragments.dbpedia.org/2016-04/en"
    When the AI calls sparql_query with the query and source
    Then the tool writes the query to a temporary file in the OS temp directory
    And the tool executes comunica-sparql CLI with the source and query file
    And the tool returns the query results as a string
    And the temporary query file is cleaned up

  Scenario: Execute a SPARQL query against multiple sources
    Given a SPARQL query "SELECT ?label WHERE { ?s rdfs:label ?label } LIMIT 5"
    And the sources:
      | source                                    |
      | https://fragments.dbpedia.org/2016-04/en  |
      | https://query.wikidata.org/sparql         |
    When the AI calls sparql_query with the query and sources
    Then all sources are included in the CLI command

  Scenario: Execute a SPARQL query with custom output format
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source "https://fragments.dbpedia.org/2016-04/en"
    And the output format is "text/csv"
    When the AI calls sparql_query with the query, source, and output format
    Then the CLI command includes the format flag "-t" with "text/csv"

  Scenario: Execute a SPARQL query with all optional parameters
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source "https://fragments.dbpedia.org/2016-04/en"
    And the output format is "application/sparql-results+json"
    And the base IRI is "http://example.org/"
    And lenient mode is enabled
    And the HTTP timeout is 30000 milliseconds
    And the log level is "info"
    When the AI calls sparql_query with all parameters
    Then the CLI command includes all optional flags

  Scenario: Clean up temporary file after successful execution
    Given a SPARQL query that will execute successfully
    When the AI calls sparql_query
    Then the temporary query file is deleted after execution

  Scenario: Clean up temporary file after failed execution
    Given a SPARQL query that will fail during execution
    When the AI calls sparql_query
    Then the tool raises an error with message containing "SPARQL query failed"
    And the temporary query file is still deleted

  Scenario: Handle empty query results
    Given a SPARQL query that returns no results
    When the AI calls sparql_query
    Then the tool returns a message indicating successful execution with no output

  Scenario: Handle CLI stderr containing errors
    Given a SPARQL query where the CLI writes "Error: Invalid query syntax" to stderr
    And lenient mode is not enabled
    When the AI calls sparql_query
    Then the tool raises an error containing "Comunica error"

  Scenario: Ignore CLI stderr warnings in non-lenient mode
    Given a SPARQL query where the CLI writes "Warning: Slow query" to stderr
    And lenient mode is not enabled
    When the AI calls sparql_query
    Then the tool returns the query results without error

  Scenario: Suppress stderr errors in lenient mode
    Given a SPARQL query where the CLI writes "Error: connection issue" to stderr
    And lenient mode is enabled
    When the AI calls sparql_query
    Then the tool returns the query results without error

  Scenario: Handle untrusted input in source URLs safely
    Given a source URL containing shell metacharacters "https://example.org/sparql?q=test&x=1"
    When the AI calls sparql_query with this source
    Then the source URL is properly quoted in the CLI command
    And no shell injection occurs

  # --- Wikidata Query (wikidata_query) ---

  Scenario: Query Wikidata for a person's details
    Given the AI wants to know what programming languages Dennis Ritchie created
    And it constructs the query:
      """
      SELECT ?langLabel WHERE {
        wd:Q92604 wdt:P61 ?lang .
        ?lang wdt:P31 wd:Q9143 .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . }
      }
      """
    When the AI calls wikidata_query with this query
    Then standard Wikidata prefixes are injected (wd:, wdt:, wikibase:, p:, ps:, pq:, rdfs:, bd:)
    And the query is sent to https://query.wikidata.org/sparql
    And the default timeout is 30000 milliseconds
    And the results contain the programming languages

  Scenario: Query Wikidata with existing PREFIX declarations
    Given a query that already contains PREFIX declarations:
      """
      PREFIX wd: <http://www.wikidata.org/entity/>
      PREFIX wdt: <http://www.wikidata.org/prop/direct/>
      SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10
      """
    When the AI calls wikidata_query with this query
    Then the existing prefixes are preserved
    And no duplicate prefixes are added

  Scenario: Query Wikidata with lowercase prefix keyword
    Given a query with lowercase prefix declarations:
      """
      prefix wd: <http://www.wikidata.org/entity/>
      SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10
      """
    When the AI calls wikidata_query with this query
    Then the existing prefix is detected (case-insensitive)
    And no additional prefixes are injected

  Scenario: Query Wikidata with custom timeout
    Given a complex Wikidata query that needs more time
    And a custom timeout of 60000 milliseconds
    When the AI calls wikidata_query with this query and timeout
    Then the custom timeout overrides the default 30000ms

  Scenario: Query Wikidata with label service
    Given the AI wants the country of Paris with its label
    And it constructs the query:
      """
      SELECT ?countryLabel WHERE {
        wd:Q90 wdt:P17 ?country.
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
      }
      """
    When the AI calls wikidata_query with this query
    Then the results contain "France"

  Scenario: Query Wikidata with qualified statements
    Given the AI wants the latest population of Paris with date
    And it constructs the query:
      """
      SELECT ?population ?date WHERE {
        wd:Q90 p:P1082 ?statement.
        ?statement ps:P1082 ?population;
                   pq:P585 ?date.
      }
      ORDER BY DESC(?date) LIMIT 1
      """
    When the AI calls wikidata_query with this query
    Then the results contain population data with a date qualifier

  Scenario: Query Wikidata with aggregation
    Given the AI wants to count writers who are also programmers
    And it constructs the query:
      """
      SELECT (COUNT(?item) as ?count) WHERE {
        ?item wdt:P31 wd:Q5;
              wdt:P106 wd:Q36180.
      }
      """
    When the AI calls wikidata_query with this query
    Then the results contain an integer count

  # --- Error Handling (wikidata_query) ---

  Scenario: Wikidata query times out
    Given a Wikidata query that exceeds the timeout threshold
    When the AI calls wikidata_query
    Then the error message contains "Wikidata query failed"
    And the error message contains guidance about simplifying the query
    And the error message suggests increasing the httpTimeout parameter

  Scenario: Wikidata query has syntax error
    Given a Wikidata query with invalid SPARQL syntax
    When the AI calls wikidata_query
    Then the error message contains "Wikidata query failed"
    And the error message lists common SPARQL syntax issues
    And the error message links to https://query.wikidata.org for testing

  Scenario: Wikidata query fails with general error
    Given a Wikidata query that fails for an unknown reason
    When the AI calls wikidata_query
    Then the error message contains "Wikidata query failed"
    And the error message links to https://query.wikidata.org
    And the error message links to https://www.wikidata.org for entity lookup
    And the original error is preserved as the error cause

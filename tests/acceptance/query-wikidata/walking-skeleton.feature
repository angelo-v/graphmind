@walking_skeleton
Feature: Core SPARQL querying and Wikidata convenience
  As an AI assistant helping a developer with factual questions
  I want to execute SPARQL queries and query Wikidata with minimal ceremony
  So that I can ground my answers in verified knowledge graph data

  Background:
    Given the Hippocampus plugin is configured in a project directory

  # --- Walking Skeleton 1: sparql_query executes a query and returns results (US-QW-01) ---

  Scenario: Execute a SPARQL query and receive results
    Given a SPARQL query "SELECT ?lang ?paradigm WHERE { ?lang dbo:paradigm ?paradigm } LIMIT 5"
    And the target source is "https://fragments.dbpedia.org/2016-04/en"
    When the AI executes the SPARQL query
    Then the query results are returned containing the matched data

  # --- Walking Skeleton 2: wikidata_query injects prefixes and binds endpoint (US-QW-03) ---

  Scenario: Query Wikidata without PREFIX declarations
    Given a Wikidata query without PREFIX declarations:
      """
      SELECT ?langLabel WHERE {
        wd:Q92604 wdt:P61 ?lang .
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . }
      }
      """
    When the AI queries Wikidata
    Then all 8 standard Wikidata prefixes are injected into the query
    And the query is executed against the Wikidata endpoint "https://query.wikidata.org/sparql"

  # --- Walking Skeleton 3: Actionable error messages (US-QW-05) ---

  Scenario: Timeout error provides recovery guidance
    Given a Wikidata query that will time out
    When the AI queries Wikidata
    Then the error message explains the query timed out
    And the error message suggests simplifying the query
    And the error message mentions the timeout parameter for adjustment

  Scenario: Syntax error provides correction guidance
    Given a Wikidata query with invalid SPARQL syntax
    When the AI queries Wikidata
    Then the error message explains the syntax problem
    And the error message lists common SPARQL issues including missing dots
    And the error message links to the Wikidata query editor for testing

  Scenario: General error provides documentation links
    Given a Wikidata query that fails for an unknown reason
    When the AI queries Wikidata
    Then the error message explains the query failed
    And the error message links to the Wikidata query editor
    And the error message links to the Wikidata entity browser

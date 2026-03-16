Feature: Polish -- Wikidata convenience defaults and prefix edge cases
  As an AI assistant querying Wikidata for facts
  I want sensible defaults applied automatically and prefix detection to be robust
  So that simple queries work out of the box and customization is available when needed

  Background:
    Given the Hippocampus plugin is configured in a project directory

  # --- US-QW-04: Parameter defaults and passthrough ---

  @skip
  Scenario: Default timeout applied for Wikidata queries
    Given a Wikidata query without specifying a timeout
    When the AI queries Wikidata
    Then the query executes with a 30-second timeout

  @skip
  Scenario: Custom timeout overrides the default
    Given a Wikidata query with a custom timeout of 60000 milliseconds
    When the AI queries Wikidata
    Then the query executes with the custom 60-second timeout

  @skip
  Scenario: Output format passes through to query execution
    Given a Wikidata query with output format "text/csv"
    When the AI queries Wikidata
    Then the results are returned in CSV format

  @skip
  Scenario: Log level passes through to query execution
    Given a Wikidata query with log level "debug"
    When the AI queries Wikidata
    Then the query executes with debug logging enabled

  # --- US-QW-03: Prefix injection edge cases ---

  @skip
  Scenario: Existing prefixes are preserved without duplication
    Given a Wikidata query with existing PREFIX declarations:
      """
      PREFIX wd: <http://www.wikidata.org/entity/>
      PREFIX wdt: <http://www.wikidata.org/prop/direct/>
      SELECT ?item WHERE { ?item wdt:P31 wd:Q5 } LIMIT 10
      """
    When the AI queries Wikidata
    Then the query contains exactly one occurrence of "PREFIX wd:"
    And no additional prefixes are injected

  @skip
  Scenario: Lowercase prefix keyword is detected
    Given a Wikidata query with a lowercase prefix keyword:
      """
      prefix wd: <http://www.wikidata.org/entity/>
      SELECT ?item WHERE { ?item wdt:P31 wd:Q5 }
      """
    When the AI queries Wikidata
    Then the existing prefix is detected
    And no additional prefixes are injected

  @skip @property
  Scenario: Prefix injection is all-or-nothing
    Given any Wikidata query with at least one PREFIX declaration in any case
    When the AI queries Wikidata
    Then no standard prefixes are injected
    And the original query prefixes are preserved exactly as written

  @skip
  Scenario: Wikidata endpoint is always bound regardless of query content
    Given any Wikidata query
    When the AI queries Wikidata
    Then the query is always executed against "https://query.wikidata.org/sparql"

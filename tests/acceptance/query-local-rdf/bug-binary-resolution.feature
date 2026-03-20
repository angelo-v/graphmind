Feature: Binary resolved from plugin installation directory, not project directory
  The sparql_query tool must resolve the comunica-sparql-file binary relative
  to the plugin's own installation directory, not relative to the user's
  project directory (context.directory). When installed via npm in a location
  like ~/.config/opencode, the binary lives in the plugin's own node_modules,
  not in the user's project.

  See: docs/feature/fix-binary-resolution/discuss/user-stories.md

  # ============================================================================
  # Walking Skeleton: Binary found when running from the repository root
  # This is the simplest scenario that exercises the full binary resolution
  # path end-to-end with a real query producing observable results.
  # ============================================================================

  @walking_skeleton
  Scenario: Query executes successfully when plugin runs from repository root
    Given the project directory is the repository root
    And the Graphmind plugin is configured in a project directory
    And a local Turtle file "tests/acceptance/query-local-rdf/fixtures/knowledge/people.ttl" exists in the project with content:
      """
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .
      <http://example.org/maya> foaf:name "Maya Chen" .
      """
    And a SPARQL query "PREFIX foaf: <http://xmlns.com/foaf/0.1/> SELECT ?name WHERE { ?s foaf:name ?name }"
    And the source is "tests/acceptance/query-local-rdf/fixtures/knowledge/people.ttl"
    When the AI executes the SPARQL query
    Then the query results are returned containing "Maya Chen"

  # ============================================================================
  # US-BR-01: Binary resolution relative to plugin installation
  # ============================================================================

  @skip @mock-remote
  Scenario: Binary resolved from plugin installation directory, not project directory
    Given the Graphmind plugin is configured in a project directory
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the binary path used for execution does not contain the project directory

  @skip @mock-remote
  Scenario: Binary resolution works regardless of project directory location
    Given the project directory is set to "/home/tomasz/my-project"
    And the Graphmind plugin is configured in a project directory
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the binary path used for execution does not contain "/home/tomasz/my-project"

  # ============================================================================
  # US-BR-02: Clear error when binary is missing
  # ============================================================================

  @skip
  Scenario: Clear error when Comunica binary is missing
    Given the Graphmind plugin is configured in a project directory
    And the Comunica binary is not installed
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the error message contains "comunica-sparql-file binary not found"
    And the error message contains the expected binary path
    And the error message contains "reinstall the Graphmind plugin"

  @skip
  Scenario: Wikidata query produces clear error when binary is missing
    Given the Graphmind plugin is configured in a project directory
    And the Comunica binary is not installed
    And a SPARQL query "SELECT ?label WHERE { wd:Q42 rdfs:label ?label }"
    When the AI queries Wikidata with the missing binary
    Then the error message contains "comunica-sparql-file binary not found"
    And the error message contains the expected binary path
    And the error message contains "reinstall the Graphmind plugin"

  @skip
  Scenario: Missing binary error is distinguishable from query syntax error
    Given the Graphmind plugin is configured in a project directory
    And a SPARQL query with invalid syntax "NOT SPARQL AT ALL"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the error message does not contain "binary not found"

  @skip
  Scenario: Missing binary error shows plugin path, not project path
    Given the Graphmind plugin is configured in a project directory
    And the Comunica binary is not installed
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the error message contains the expected binary path
    And the error message does not contain the project directory path

  # ============================================================================
  # US-BR-03: Binary resolution independent of source path resolution
  # ============================================================================

  @skip
  Scenario: Source paths continue to resolve against the project directory
    Given the project directory is the repository root
    And the Graphmind plugin is configured in a project directory
    And a local Turtle file "tests/acceptance/query-local-rdf/fixtures/knowledge/people.ttl" exists in the project with content:
      """
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .
      <http://example.org/maya> foaf:name "Maya Chen" .
      """
    And a SPARQL query "PREFIX foaf: <http://xmlns.com/foaf/0.1/> SELECT ?name WHERE { ?s foaf:name ?name }"
    And the source is "tests/acceptance/query-local-rdf/fixtures/knowledge/people.ttl"
    When the AI executes the SPARQL query
    Then the query results are returned containing "Maya Chen"

  @skip @mock-remote
  Scenario: URL sources are unaffected by binary resolution change
    Given the Graphmind plugin is configured in a project directory
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the query engine receives the source as "https://query.wikidata.org/sparql"
    And the binary path used for execution does not contain the project directory

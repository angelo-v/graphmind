Feature: Comunica binary resolution across installation scenarios
  As a developer using OpenCode with the Graphmind plugin
  I want the plugin to find the Comunica binary regardless of how it was installed
  So that sparql_query and wikidata_query work out of the box after npm install

  Background:
    Given the Graphmind plugin depends on "@comunica/query-sparql-file"
    And the binary "comunica-sparql-file" is installed alongside the plugin's dependencies

  # --- US-BR-01: Resolve binary relative to plugin installation ---

  Scenario: Binary resolved when plugin installed in OpenCode global config
    Given Tomasz has installed Graphmind via "npm install graphmind" in "~/.config/opencode"
    And the binary exists at "~/.config/opencode/node_modules/.bin/comunica-sparql-file"
    And context.directory is "/home/tomasz/my-project"
    When the AI calls wikidata_query with query "SELECT ?label WHERE { wd:Q42 rdfs:label ?label . FILTER(lang(?label) = 'en') }"
    Then the plugin resolves the binary from the plugin's own installation directory
    And the binary at "~/.config/opencode/node_modules/.bin/comunica-sparql-file" is executed
    And the query returns results containing "Douglas Adams"

  Scenario: Binary resolved when plugin run from cloned repository
    Given Tomasz has cloned the Graphmind repository to "/home/tomasz/graphmind"
    And has run "npm install" in the repository
    And the binary exists at "/home/tomasz/graphmind/node_modules/.bin/comunica-sparql-file"
    And context.directory is "/home/tomasz/graphmind"
    When the AI calls sparql_query with query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1" and source "https://fragments.dbpedia.org/2016-04/en"
    Then the plugin resolves the binary from the plugin's own installation directory
    And the binary at "/home/tomasz/graphmind/node_modules/.bin/comunica-sparql-file" is executed

  Scenario: Binary resolved when plugin installed in project-level .opencode config
    Given Tomasz has installed Graphmind in "/home/tomasz/my-project/.opencode"
    And the binary exists at "/home/tomasz/my-project/.opencode/node_modules/.bin/comunica-sparql-file"
    And context.directory is "/home/tomasz/my-project"
    When the AI calls sparql_query with query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1" and source "knowledge/project.ttl"
    Then the plugin resolves the binary from the plugin's own installation directory
    And the binary at "/home/tomasz/my-project/.opencode/node_modules/.bin/comunica-sparql-file" is executed

  # --- US-BR-02: Binary not found produces clear error ---

  Scenario: Clear error when Comunica dependency is missing
    Given Tomasz has installed Graphmind but "@comunica/query-sparql-file" failed to install
    And no binary exists at the expected resolution path
    When the AI calls sparql_query with query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1" and source "https://query.wikidata.org/sparql"
    Then the error message contains "SPARQL query failed"
    And the error is actionable -- suggesting reinstallation of the plugin

  Scenario: Clear error when binary lacks execute permission
    Given Tomasz has installed Graphmind and the binary exists
    But the binary "comunica-sparql-file" lacks execute permission
    When the AI calls sparql_query with query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1" and source "https://query.wikidata.org/sparql"
    Then the error message contains "SPARQL query failed"

  # --- US-BR-03: Binary resolution does not affect source path resolution ---

  Scenario: Source paths still resolve against context.directory after binary fix
    Given Tomasz has installed Graphmind in "~/.config/opencode"
    And context.directory is "/home/tomasz/my-project"
    And a Turtle file exists at "/home/tomasz/my-project/knowledge/people.ttl"
    When the AI calls sparql_query with query "SELECT ?name WHERE { ?s <http://xmlns.com/foaf/0.1/name> ?name }" and source "knowledge/people.ttl"
    Then the source path "knowledge/people.ttl" is resolved against "/home/tomasz/my-project"
    And the binary is resolved from the plugin's own installation directory (NOT from context.directory)
    And the two resolution mechanisms are independent

  Scenario: Wikidata query works with npm-installed plugin
    Given Tomasz has installed Graphmind via npm in OpenCode global config
    And context.directory is "/home/tomasz/my-project"
    When the AI calls wikidata_query with query "SELECT ?countryLabel WHERE { wd:Q90 wdt:P17 ?country . SERVICE wikibase:label { bd:serviceParam wikibase:language 'en' } }"
    Then the binary is resolved from the plugin's installation directory
    And the query executes successfully against Wikidata
    And the results contain "France"

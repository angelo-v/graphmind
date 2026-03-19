Feature: Local file querying works with the production binary
  The sparql_query tool uses comunica-sparql-file as the production binary,
  which correctly handles file:// URLs for local RDF file queries.

  See: docs/bugs/local-rdf-file-querying-fails-in-production.md

  Background:
    Given the project directory is the repository root
    And the Hippocampus plugin is configured in a project directory

  Scenario: Query a local Turtle file using the production configuration
    Given a local Turtle file "tests/acceptance/query-local-rdf/fixtures/knowledge/people.ttl" exists in the project with content:
      """
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .
      <http://example.org/maya> foaf:name "Maya Chen" .
      """
    And a SPARQL query "PREFIX foaf: <http://xmlns.com/foaf/0.1/> SELECT ?name WHERE { ?s foaf:name ?name }"
    And the source is "tests/acceptance/query-local-rdf/fixtures/knowledge/people.ttl"
    When the AI executes the SPARQL query
    Then the query results are returned containing "Maya Chen"

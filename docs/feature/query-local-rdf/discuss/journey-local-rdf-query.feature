Feature: Local RDF File Query via sparql_query
  As an AI assistant user
  I want to query local RDF files using SPARQL through the sparql_query tool
  So that I get accurate, grounded answers from my curated knowledge instead of hallucinations

  Background:
    Given the Hippocampus plugin is installed in OpenCode
    And the comunica-sparql CLI is available at node_modules/.bin/comunica-sparql

  # --- Accept Local File Paths in Sources ---

  Scenario: Query a local Turtle file using an absolute path
    Given Maya has a Turtle file at "/home/maya/knowledge/people.ttl" containing:
      """
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .
      <http://example.org/maya> foaf:name "Maya Chen" ;
                                  foaf:knows <http://example.org/maria> .
      """
    And a SPARQL query "SELECT ?name WHERE { ?s foaf:name ?name }"
    When the AI calls sparql_query with the query and source "/home/maya/knowledge/people.ttl"
    Then the source is converted to "file:///home/maya/knowledge/people.ttl" for Comunica
    And the tool returns results containing "Maya Chen"

  Scenario: Query a local N-Triples file
    Given Maya has an N-Triples file at "/home/maya/data/facts.nt"
    And a SPARQL query "SELECT ?s ?p ?o WHERE { ?s ?p ?o } LIMIT 5"
    When the AI calls sparql_query with the query and source "/home/maya/data/facts.nt"
    Then the source is converted to "file:///home/maya/data/facts.nt" for Comunica
    And the tool returns the query results as a string

  Scenario: Query a local JSON-LD file
    Given Maya has a JSON-LD file at "/home/maya/data/schema.jsonld"
    And a SPARQL query "SELECT ?type WHERE { ?s a ?type } LIMIT 5"
    When the AI calls sparql_query with the query and source "/home/maya/data/schema.jsonld"
    Then the source is converted to "file:///home/maya/data/schema.jsonld" for Comunica
    And the tool returns the query results as a string

  # --- Relative Path Resolution ---

  Scenario: Resolve a relative file path against the project directory
    Given Maya's project directory is "/home/maya/development/hippocampus"
    And a Turtle file exists at "/home/maya/development/hippocampus/knowledge/project.ttl"
    And a SPARQL query "SELECT ?decision WHERE { ?s a <http://example.org/ns#Decision> ; <http://example.org/ns#label> ?decision }"
    When the AI calls sparql_query with the query and source "knowledge/project.ttl"
    Then the relative path is resolved to "/home/maya/development/hippocampus/knowledge/project.ttl"
    And the source is converted to "file:///home/maya/development/hippocampus/knowledge/project.ttl" for Comunica

  Scenario: Resolve a dot-relative file path
    Given Maya's project directory is "/home/maya/development/hippocampus"
    And a Turtle file exists at "/home/maya/development/hippocampus/data/people.ttl"
    When the AI calls sparql_query with the query and source "./data/people.ttl"
    Then the relative path is resolved to "/home/maya/development/hippocampus/data/people.ttl"

  # --- File Existence Pre-Validation ---

  Scenario: Return clear error when local file does not exist
    Given no file exists at "/home/maya/knowledge/missing.ttl"
    When the AI calls sparql_query with source "/home/maya/knowledge/missing.ttl"
    Then the tool returns an error containing "File not found"
    And the error message contains the path "/home/maya/knowledge/missing.ttl"
    And Comunica CLI is not invoked

  Scenario: Return clear error when relative path resolves to missing file
    Given Maya's project directory is "/home/maya/development/hippocampus"
    And no file exists at "/home/maya/development/hippocampus/knowledge/nonexistent.ttl"
    When the AI calls sparql_query with source "knowledge/nonexistent.ttl"
    Then the tool returns an error containing "File not found"
    And the error message contains the resolved path

  # --- Mixed Sources (Local Files + Remote URLs) ---

  Scenario: Query with both a local file and a remote URL
    Given Maya has a Turtle file at "/home/maya/knowledge/people.ttl"
    And a SPARQL query "SELECT ?name WHERE { ?s foaf:name ?name } LIMIT 10"
    When the AI calls sparql_query with sources:
      | source                                     |
      | /home/maya/knowledge/people.ttl           |
      | https://fragments.dbpedia.org/2016-04/en    |
    Then the local path is converted to a file:// URL
    And the remote URL is passed through unchanged
    And both sources appear in the Comunica CLI arguments

  Scenario: Mixed sources with one missing local file
    Given Maya has a Turtle file at "/home/maya/knowledge/people.ttl"
    And no file exists at "/home/maya/knowledge/missing.ttl"
    When the AI calls sparql_query with sources:
      | source                               |
      | /home/maya/knowledge/people.ttl     |
      | /home/maya/knowledge/missing.ttl    |
    Then the tool returns an error containing "File not found"
    And the error identifies "/home/maya/knowledge/missing.ttl"

  # --- Schema Change (sources validation) ---

  Scenario: Sources parameter accepts file paths without URL validation error
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    When the AI calls sparql_query with source "knowledge/project.ttl"
    Then the tool does not reject the source as an invalid URL
    And the source is treated as a local file path

  Scenario: Sources parameter still accepts URLs
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 1"
    When the AI calls sparql_query with source "https://query.wikidata.org/sparql"
    Then the source is passed through to Comunica as a URL

  # --- Supported File Formats ---

  Scenario Outline: Query local RDF files in various formats
    Given Maya has an RDF file at "/home/maya/data/knowledge<extension>"
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 3"
    When the AI calls sparql_query with source "/home/maya/data/knowledge<extension>"
    Then the source is converted to "file:///home/maya/data/knowledge<extension>" for Comunica

    Examples:
      | extension |
      | .ttl      |
      | .nt       |
      | .jsonld   |
      | .rdf      |
      | .trig     |
      | .nq       |

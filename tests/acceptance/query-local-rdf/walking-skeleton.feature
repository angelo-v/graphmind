@walking_skeleton
Feature: Query local RDF files via SPARQL
  As an AI assistant helping a developer with questions about their project
  I want to query local RDF knowledge files using SPARQL
  So that I can ground my answers in curated local knowledge

  Background:
    Given the Hippocampus plugin is configured in a project directory

  # ==========================================================================
  # Walking Skeleton: AI passes a file path, it is resolved, validated,
  # converted to a file:// URL, and Comunica queries it successfully
  # ==========================================================================

  Scenario: Query a local Turtle file and receive results
    Given a local Turtle file "knowledge/people.ttl" exists in the project with content:
      """
      @prefix foaf: <http://xmlns.com/foaf/0.1/> .
      <http://example.org/maya> foaf:name "Maya Chen" .
      """
    And a SPARQL query "PREFIX foaf: <http://xmlns.com/foaf/0.1/> SELECT ?name WHERE { ?s foaf:name ?name }"
    And the source is "knowledge/people.ttl"
    When the AI executes the SPARQL query
    Then the query results are returned containing "Maya Chen"

  Scenario: Query a local file using an absolute path
    Given a local Turtle file exists at "/home/maya/datasets/people.ttl"
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "/home/maya/datasets/people.ttl"
    When the AI executes the SPARQL query
    Then the query results are returned containing the matched data

  # ==========================================================================
  # US-LR-01: Accept local file paths (schema relaxation)
  # ==========================================================================

  Scenario: File path accepted as a source without validation error
    Given a local file "knowledge/project.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "knowledge/project.ttl"
    When the AI executes the SPARQL query
    Then the tool does not reject the source

  Scenario: URL source still accepted as before
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the query results are returned containing the matched data

  Scenario: Absolute file path accepted as a source
    Given a local file exists at "/home/maya/datasets/dbpedia-extract.nt"
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "/home/maya/datasets/dbpedia-extract.nt"
    When the AI executes the SPARQL query
    Then the tool does not reject the source

  Scenario: Empty sources list is rejected
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And no sources are provided
    When the AI executes the SPARQL query
    Then the tool rejects the request because at least one source is required

  # ==========================================================================
  # US-LR-02: Resolve relative paths against project directory
  # ==========================================================================

  Scenario: Relative path resolved against the project directory
    Given the project directory is "/home/maya/development/hippocampus"
    And a local file "knowledge/project.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "knowledge/project.ttl"
    When the AI executes the SPARQL query
    Then the resolved file path is "/home/maya/development/hippocampus/knowledge/project.ttl"

  Scenario: Dot-relative path resolved correctly
    Given the project directory is "/home/maya/development/hippocampus"
    And a local file "./data/people.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "./data/people.ttl"
    When the AI executes the SPARQL query
    Then the resolved file path is "/home/maya/development/hippocampus/data/people.ttl"

  Scenario: Absolute path remains unchanged during resolution
    Given a local file exists at "/home/maya/datasets/imported.ttl"
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "/home/maya/datasets/imported.ttl"
    When the AI executes the SPARQL query
    Then the resolved file path is "/home/maya/datasets/imported.ttl"

  Scenario: Path resolution uses the project directory not the working directory
    Given the project directory is "/home/maya/project"
    And a local file "data/file.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "data/file.ttl"
    When the AI executes the SPARQL query
    Then the resolved file path is "/home/maya/project/data/file.ttl"

  # ==========================================================================
  # US-LR-03: Pre-validate file existence with clear errors
  # ==========================================================================

  Scenario: Missing file produces a clear error with the resolved path
    Given the project directory is "/home/maya/development/hippocampus"
    And no file exists at "knowledge/decisions.ttl" in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "knowledge/decisions.ttl"
    When the AI executes the SPARQL query
    Then the error message contains "File not found"
    And the error message contains "/home/maya/development/hippocampus/knowledge/decisions.ttl"

  Scenario: Existing file passes validation without error
    Given a local file "knowledge/project.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "knowledge/project.ttl"
    When the AI executes the SPARQL query
    Then no file validation error occurs

  Scenario: Error identifies the specific missing file among multiple sources
    Given a local file "knowledge/project.ttl" exists in the project
    And no file exists at "knowledge/missing.ttl" in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target sources are:
      | source                  |
      | knowledge/project.ttl   |
      | knowledge/missing.ttl   |
    When the AI executes the SPARQL query
    Then the error message contains "File not found"
    And the error message contains "knowledge/missing.ttl"

  Scenario: URL sources are not checked for file existence
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then no file existence check is performed

  Scenario: Missing file prevents the query engine from being invoked
    Given no file exists at "knowledge/missing.ttl" in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "knowledge/missing.ttl"
    When the AI executes the SPARQL query
    Then the error message contains "File not found"
    And the query engine was not invoked

  # ==========================================================================
  # US-LR-04: Convert file paths to file:// URLs for the query engine
  # ==========================================================================

  Scenario: Absolute file path converted to file URL for the query engine
    Given a local file exists at "/home/maya/knowledge/people.ttl"
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "/home/maya/knowledge/people.ttl"
    When the AI executes the SPARQL query
    Then the query engine receives the source as "file:///home/maya/knowledge/people.ttl"

  Scenario: Relative path resolved then converted to file URL
    Given the project directory is "/home/maya/development/hippocampus"
    And a local file "knowledge/project.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the source is "knowledge/project.ttl"
    When the AI executes the SPARQL query
    Then the query engine receives the source as "file:///home/maya/development/hippocampus/knowledge/project.ttl"

  Scenario: URL source passed through to the query engine unchanged
    Given a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target source is "https://query.wikidata.org/sparql"
    When the AI executes the SPARQL query
    Then the query engine receives the source as "https://query.wikidata.org/sparql"

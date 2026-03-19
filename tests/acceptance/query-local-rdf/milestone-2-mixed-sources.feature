Feature: Mixed sources -- local files and remote URLs in one query
  As an AI assistant combining local knowledge with remote knowledge bases
  I want to query local files and remote endpoints in a single SPARQL query
  So that I can federate across local and remote knowledge for richer answers

  Background:
    Given the Hippocampus plugin is configured in a project directory

  # ==========================================================================
  # US-LR-05: Mixed sources (local files + remote URLs)
  # ==========================================================================

  @mock-remote
  Scenario: Local file and remote URL combined in one query
    Given a local file "knowledge/project.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target sources are:
      | source                                     |
      | knowledge/project.ttl                      |
      | https://fragments.dbpedia.org/2016-04/en   |
    When the AI executes the SPARQL query
    Then the query engine receives a file URL for "knowledge/project.ttl"
    And the query engine receives the source "https://fragments.dbpedia.org/2016-04/en" unchanged

  Scenario: Multiple local files combined in one query
    Given a local file "knowledge/people.ttl" exists in the project
    And a local file "knowledge/projects.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target sources are:
      | source                    |
      | knowledge/people.ttl      |
      | knowledge/projects.ttl    |
    When the AI executes the SPARQL query
    Then the query results are returned containing the matched data

  Scenario: Missing file in a mixed source set fails before querying
    Given a local file "knowledge/people.ttl" exists in the project
    And no file exists at "knowledge/missing.ttl" in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target sources are:
      | source                    |
      | knowledge/people.ttl      |
      | knowledge/missing.ttl     |
    When the AI executes the SPARQL query
    Then the error message contains "File not found"

  @mock-remote @property
  Scenario: Source order is always preserved regardless of source types
    Given a local file "knowledge/first.ttl" exists in the project
    And a local file "knowledge/third.ttl" exists in the project
    And a SPARQL query "SELECT ?s WHERE { ?s ?p ?o } LIMIT 5"
    And the target sources are:
      | source                                   |
      | knowledge/first.ttl                      |
      | https://query.wikidata.org/sparql        |
      | knowledge/third.ttl                      |
    When the AI executes the SPARQL query
    Then the query engine receives sources in the same order as provided

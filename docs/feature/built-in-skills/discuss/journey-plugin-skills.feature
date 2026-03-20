Feature: Plugin-Provided Skills
  As a developer using OpenCode with the Graphmind plugin
  I want the plugin to ship reusable skills alongside its tools
  So that my AI agents have domain-specific knowledge without me writing custom instructions

  Background:
    Given the Graphmind plugin is published as an npm package
    And the package includes a "skills/" directory with SKILL.md files

  # --- Plugin Author: Packaging Skills ---

  Scenario: Plugin author creates a skill file with valid frontmatter
    Given Angelo creates a file "skills/graphmind-sparql-patterns/SKILL.md" with frontmatter:
      | field       | value                                                   |
      | name        | graphmind-sparql-patterns                               |
      | description | Common SPARQL query patterns for knowledge graph work   |
    And the file contains domain-specific instructions for SPARQL usage
    When Angelo runs "npm pack" to preview the package contents
    Then the tarball includes "skills/graphmind-sparql-patterns/SKILL.md"

  Scenario: Plugin author includes skills directory in package.json files
    Given Angelo's package.json has files: ["dist", "skills", "README.md", "LICENSE"]
    When Angelo runs "npm publish"
    Then the published package includes the "skills/" directory
    And users who install the package get the skill files on disk

  Scenario: Plugin author namespaces skill names to avoid collisions
    Given Angelo creates skills with names:
      | name                        |
      | graphmind-sparql-patterns   |
      | graphmind-rdf-modeling      |
    Then each skill name starts with "graphmind-"
    And no name conflicts with OpenCode built-in skills or common user skills

  # --- Plugin User: Discovery ---

  Scenario: Plugin logs available skills at startup
    Given Maya has "graphmind" in her opencode.json plugin array
    When OpenCode starts and loads the Graphmind plugin
    Then the plugin logs "Graphmind skills available" at info level
    And the log includes the path to the skills directory
    And the log includes instructions for adding the path to skills.paths

  Scenario: Plugin README documents skill installation
    Given Maya reads the Graphmind README
    Then she finds a section explaining how to enable plugin skills
    And it shows the opencode.json configuration needed
    And it lists the available skill names with descriptions

  # --- Plugin User: Configuration ---

  Scenario: User adds plugin skills path to opencode.json
    Given Maya's Graphmind plugin is installed at "~/.cache/opencode/node_modules/graphmind"
    When Maya adds to her opencode.json:
      """json
      {
        "skills": {
          "paths": ["~/.cache/opencode/node_modules/graphmind/skills"]
        }
      }
      """
    And OpenCode restarts
    Then OpenCode discovers SKILL.md files in the Graphmind skills directory
    And the skills "graphmind-sparql-patterns" and "graphmind-rdf-modeling" are available

  Scenario: User with project-level plugin installation configures skills
    Given Maya has a local .opencode/plugins/ installation of Graphmind
    And the plugin is at ".opencode/plugins/graphmind"
    When Maya adds to her opencode.json:
      """json
      {
        "skills": {
          "paths": [".opencode/plugins/graphmind/skills"]
        }
      }
      """
    Then OpenCode discovers the plugin's skills from the local path

  # --- Plugin User: Skill Loading ---

  Scenario: Agent loads a plugin-provided skill on demand
    Given Maya's opencode.json has the Graphmind skills path configured
    And the skill "graphmind-sparql-patterns" is available
    When the AI agent encounters a task requiring SPARQL knowledge
    And the agent calls the skill tool with name "graphmind-sparql-patterns"
    Then the skill content is loaded into the agent's context
    And the agent has access to SPARQL query patterns from the plugin author

  Scenario: Agent applies skill knowledge to help user
    Given the agent has loaded the "graphmind-sparql-patterns" skill
    And Maya asks "Help me query my knowledge graph for all people"
    When the agent constructs a SPARQL query
    Then the query follows patterns from the loaded skill
    And the agent calls sparql_query with the constructed query

  # --- Error Paths ---

  Scenario: Plugin installed but skills path not configured
    Given Maya has "graphmind" in her opencode.json plugin array
    But Maya has not added the skills path to skills.paths
    When the AI agent tries to load "graphmind-sparql-patterns"
    Then the skill is not found
    And the agent proceeds without the domain-specific knowledge
    And tools (sparql_query, wikidata_query) continue to work normally

  Scenario: User configures wrong skills path
    Given Maya adds a wrong path to skills.paths: "node_modules/graphmind/skillz"
    When OpenCode scans the configured path
    Then no SKILL.md files are found
    And no error is raised (silent failure)
    And the plugin's startup log still shows the correct path

  Scenario: Skill name conflicts with user's local skill
    Given Maya has a local skill at ".opencode/skills/graphmind-sparql-patterns/SKILL.md"
    And the Graphmind plugin also provides a skill named "graphmind-sparql-patterns"
    When the agent loads "graphmind-sparql-patterns"
    Then the local skill takes precedence over the plugin skill
    And the agent receives Maya's local version of the instructions

  Scenario: Author publishes without skills directory in files array
    Given Angelo's package.json has files: ["dist", "README.md", "LICENSE"]
    And the "skills" directory is not listed in the files array
    When Angelo runs "npm publish"
    Then the published package does NOT include the "skills/" directory
    And users who configure skills.paths get an empty scan result

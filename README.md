# opencode-rdf-toolkit

An OpenCode plugin for working with RDF knowledge graphs, SPARQL queries, and Solid pods.

This plugin provides tools for querying RDF data sources using [Comunica](https://comunica.dev/), a highly modular SPARQL query engine that supports multiple data sources and formats.

## Installation

### From npm

Add the plugin to your OpenCode configuration:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["opencode-rdf-toolkit"]
}
```

OpenCode will automatically install the plugin on startup.

## Features

### SPARQL Query Tool

Execute SPARQL queries over RDF data sources using the `sparql_query` tool. This tool uses Comunica under the hood to provide flexible querying capabilities.

**Supported Query Types:**

- `SELECT` - Retrieve bindings for variables
- `CONSTRUCT` - Generate RDF triples
- `DESCRIBE` - Retrieve RDF descriptions
- `ASK` - Boolean queries

**Supported Data Sources:**

- SPARQL endpoints (e.g., DBpedia, Wikidata)
- Triple Pattern Fragments (TPF) servers
- RDF files (Turtle, N-Triples, JSON-LD, etc.)
- Solid pods
- Any URL serving RDF data

## Usage Examples

### Basic SELECT Query

Query DBpedia for the first 10 triples:

```
Can you query DBpedia for the first 10 triples?
```

OpenCode will use the tool with parameters like:

```json
{
  "query": "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
  "sources": ["https://fragments.dbpedia.org/2016-04/en"]
}
```

### Query Multiple Sources

Query across multiple RDF sources simultaneously:

```
Query DBpedia and Wikidata for entities related to "artificial intelligence"
```

### CONSTRUCT Query

Generate RDF triples:

```
Use a CONSTRUCT query to get book information from DBpedia
```

### Custom Output Format

Request specific output formats:

```json
{
  "query": "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
  "sources": ["https://fragments.dbpedia.org/2016-04/en"],
  "outputFormat": "text/csv"
}
```

**Available Output Formats:**

- `application/json` (default for SELECT)
- `application/sparql-results+json`
- `application/sparql-results+xml`
- `text/csv`
- `text/tab-separated-values`
- `text/turtle` (default for CONSTRUCT)
- `application/trig`
- `application/n-triples`
- `application/n-quads`
- `application/ld+json`

### Advanced Options

```json
{
  "query": "SELECT * WHERE { ?s ?p ?o } LIMIT 10",
  "sources": ["https://fragments.dbpedia.org/2016-04/en"],
  "baseIRI": "http://example.org/",
  "lenient": true,
  "httpTimeout": 30000,
  "logLevel": "debug"
}
```

## Tool Parameters

### `sparql_query`

| Parameter      | Type     | Required | Description                             |
| -------------- | -------- | -------- | --------------------------------------- |
| `query`        | string   | Yes      | The SPARQL query string to execute      |
| `sources`      | string[] | Yes      | One or more URLs to query over          |
| `outputFormat` | string   | No       | Output format for results               |
| `baseIRI`      | string   | No       | Base IRI for the query                  |
| `lenient`      | boolean  | No       | If true, log errors instead of throwing |
| `httpTimeout`  | number   | No       | HTTP request timeout in milliseconds    |
| `logLevel`     | string   | No       | Log level: error, warn, info, or debug  |

## Requirements

- Node.js >= 18.0.0
- The plugin automatically installs Comunica dependencies

## License

MIT

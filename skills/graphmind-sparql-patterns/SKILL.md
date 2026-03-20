---
name: graphmind-sparql-patterns
description: "Common SPARQL query patterns for querying RDF knowledge graphs with Graphmind"
---

# SPARQL Query Patterns for Graphmind

When helping users query knowledge graphs with the `sparql_query` tool, follow these patterns and best practices. Use `sparql_query` for local Turtle files, SPARQL endpoints, Triple Pattern Fragment servers, Solid pods, or any URL serving RDF data.

## Query Patterns

### SELECT -- Retrieve specific values

```sparql
SELECT ?subject ?predicate ?object
WHERE {
  ?subject ?predicate ?object .
}
LIMIT 10
```

Use SELECT when the user wants tabular data or specific property values.

### CONSTRUCT -- Generate RDF triples

```sparql
CONSTRUCT {
  ?person a <http://xmlns.com/foaf/0.1/Person> ;
    <http://xmlns.com/foaf/0.1/name> ?name .
}
WHERE {
  ?person a <http://xmlns.com/foaf/0.1/Person> ;
    <http://xmlns.com/foaf/0.1/name> ?name .
}
```

Use CONSTRUCT when the user wants to extract or reshape RDF data. Output defaults to Turtle format.

### ASK -- Boolean check

```sparql
ASK {
  <http://data.project.example/resource> a <http://xmlns.com/foaf/0.1/Person> .
}
```

Use ASK when the user wants to verify whether a fact exists in the graph.

### DESCRIBE -- Get everything about a resource

```sparql
DESCRIBE <http://data.project.example/resource>
```

Use DESCRIBE when the user wants all known triples about a specific resource.

## Filtering and Aggregation

### FILTER with string matching

```sparql
SELECT ?label WHERE {
  ?s rdfs:label ?label .
  FILTER(CONTAINS(LCASE(?label), "search term"))
}
```

### GROUP BY with aggregation

```sparql
SELECT ?type (COUNT(?instance) AS ?count)
WHERE {
  ?instance a ?type .
}
GROUP BY ?type
ORDER BY DESC(?count)
LIMIT 10
```

### OPTIONAL for nullable properties

```sparql
SELECT ?name ?email WHERE {
  ?person foaf:name ?name .
  OPTIONAL { ?person foaf:mbox ?email . }
}
```

## Source Handling

### Local files

Pass relative paths from the project root. The tool resolves them and converts to file:// URLs internally. Supported formats: Turtle (.ttl), N-Triples (.nt), JSON-LD (.jsonld), RDF/XML (.rdf).

```json
{
  "sources": ["knowledge/data.ttl", "knowledge/schema.ttl"]
}
```

### Multiple sources

The `sparql_query` tool can query across multiple sources simultaneously. Use this when the user's data is spread across multiple files or endpoints.

### Output formats

- Prefer `application/json` (default) for SELECT queries -- easiest for the agent to parse
- Prefer `text/turtle` (default) for CONSTRUCT -- standard RDF serialization
- Offer `text/csv` when the user wants to save results to a file

## Error Recovery

- **Timeout**: Suggest simplifying the query (fewer triple patterns, lower LIMIT) or increasing `httpTimeout`
- **Syntax errors**: Check for missing dots at end of triple patterns, unmatched braces, incorrect prefix usage
- **No results**: Check if properties exist for the entity, try broadening the query
- **File not found**: Verify the file path is relative to the project root and the file exists

---
name: graphmind-rdf-modeling
description: "Load when generating RDF/Turtle files, modeling ontologies, or converting external data to RDF format"
---

# RDF Modeling for Graphmind

When helping users build or manage knowledge graphs stored as RDF data, follow these modeling patterns and conventions.

## Choosing Vocabularies

Prefer established vocabularies over inventing custom predicates. Mixing vocabularies in a single graph is normal and encouraged.

### Common vocabularies

| Prefix | Namespace | Use for |
|--------|-----------|---------|
| `foaf:` | `http://xmlns.com/foaf/0.1/` | People, social connections, online accounts |
| `schema:` | `http://schema.org/` | General-purpose: events, organizations, products, places |
| `dcterms:` | `http://purl.org/dc/terms/` | Metadata: title, creator, date, description, subject |
| `skos:` | `http://www.w3.org/2004/02/skos/core#` | Taxonomies, concept schemes, labels |
| `rdfs:` | `http://www.w3.org/2000/01/rdf-schema#` | Labels, comments, class/property hierarchies |
| `xsd:` | `http://www.w3.org/2001/XMLSchema#` | Datatypes: string, integer, date, boolean |

### When to create custom predicates

Only create custom predicates when no existing vocabulary covers the concept. Use a project-specific namespace:

```turtle
@prefix rdf:     <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs:    <http://www.w3.org/2000/01/rdf-schema#> .
@prefix project: <http://ns.project.example/ns/project#> .

project:dependsOn   a rdf:Property ;
    rdfs:label "depends on"@en ;
    rdfs:comment "Indicates a dependency between project components"@en .
```

## Turtle File Structure

### Standard file layout

```turtle
# -- Prefixes --
@prefix rdf:     <http://www.w3.org/1999/02/22-rdf-syntax-ns#> .
@prefix rdfs:    <http://www.w3.org/2000/01/rdf-schema#> .
@prefix dcterms: <http://purl.org/dc/terms/> .
@prefix xsd:     <http://www.w3.org/2001/XMLSchema#> .
@prefix foaf:    <http://xmlns.com/foaf/0.1/> .
@prefix :        <http://ns.project.example/data/> .

# -- Schema (classes and properties) --
:Project a rdfs:Class ;
    rdfs:label "Project"@en .

# -- Data (instances) --
:my-project a :Project ;
    rdfs:label "My Project"@en ;
    dcterms:created "2024-01-15"^^xsd:date .
```

### Naming conventions

- **URIs for resources**: Use kebab-case slugs: `http://ns.project.example/data/my-resource`
- **Predicates**: Use camelCase: `schema:dateCreated`, `foaf:firstName`
- **Classes**: Use PascalCase: `foaf:Person`, `schema:Organization`
- **Blank nodes**: Avoid when possible. Use them only for truly anonymous resources (e.g., an address embedded in a person record)

## Modeling Patterns

### Typing resources

Always give resources an `rdf:type` (shorthand `a`):

```turtle
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@prefix :     <http://ns.project.example/data/> .

:alice a foaf:Person ;
    foaf:name "Alice" .
```

### Linking resources

Use object properties to connect resources:

```turtle
@prefix foaf:   <http://xmlns.com/foaf/0.1/> .
@prefix schema: <http://schema.org/> .
@prefix :       <http://ns.project.example/data/> .

:alice foaf:knows :bob .
:alice schema:worksFor :acme-corp .
```

### Literal values with datatypes

```turtle
@prefix schema:  <http://schema.org/> .
@prefix dcterms: <http://purl.org/dc/terms/> .
@prefix xsd:     <http://www.w3.org/2001/XMLSchema#> .
@prefix :        <http://ns.project.example/data/> .

:event schema:startDate "2024-06-15"^^xsd:date .
:product schema:price "29.99"^^xsd:decimal .
:document dcterms:title "Knowledge Graph Design"@en .
```

### Collections and ordering

For ordered lists, use `rdf:first`/`rdf:rest` or schema.org's `ItemList`:

```turtle
@prefix schema: <http://schema.org/> .
@prefix :       <http://ns.project.example/data/> .

:playlist a schema:ItemList ;
    schema:itemListElement [
        a schema:ListItem ;
        schema:position 1 ;
        schema:item :song-a
    ] , [
        a schema:ListItem ;
        schema:position 2 ;
        schema:item :song-b
    ] .
```

### Reification (statements about statements)

When you need to annotate a fact (e.g., "Alice knows Bob since 2020"), use named graphs or RDF-star:

```turtle
@prefix foaf:    <http://xmlns.com/foaf/0.1/> .
@prefix dcterms: <http://purl.org/dc/terms/> .
@prefix xsd:     <http://www.w3.org/2001/XMLSchema#> .
@prefix :        <http://ns.project.example/data/> .

# RDF-star syntax (if supported)
<<:alice foaf:knows :bob>> dcterms:created "2020-01-01"^^xsd:date .
```

## File Organization

### Recommended project structure

```
vocab/
  people.ttl      # Person-related classes and properties
  projects.ttl    # Project-related classes and properties
knowledge/
  people.ttl      # Person instances and data
  projects.ttl    # Project instances and data
```

### Splitting by concern

- Keep schema (TBox) separate from data (ABox)
- Group related resources in the same file
- Use consistent prefixes across all files in a project

## Validation Checklist

Before querying a newly created knowledge graph, verify:

1. Every resource has an `rdf:type`
2. Every predicate is either from a known vocabulary or defined in the schema file
3. Literal datatypes match the property's expected range (dates as `xsd:date`, numbers as `xsd:integer` or `xsd:decimal`)
4. URIs are well-formed and use consistent namespaces
5. Language tags are present on human-readable strings (`"label"@en`)

---
name: graphmind-wikidata
description: "Gather real-world factual data by querying Wikidata to answer user questions or build a knowledge base"
---

# Wikidata Knowledge Skill

Use the `wikidata_query` tool to answer factual questions about the real world. Wikidata is the world's largest open knowledge base, containing structured data about people, places, events, organizations, scientific concepts, and much more.

## Query Construction

### Always include the label service

Every query should include the label service to get human-readable names instead of opaque IDs:

```sparql
SELECT ?itemLabel ?value WHERE {
  ?item wdt:P31 wd:Q5 .
  ?item wdt:P569 ?value .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
```

Variables ending in `Label` (like `?itemLabel`) are automatically populated by the label service.

### Finding entity IDs

When the user mentions a real-world entity, you need its Wikidata ID. Common patterns:

- People: `wdt:P31 wd:Q5` (instance of human)
- Countries: `wdt:P31 wd:Q6256` (instance of country)
- Cities: `wdt:P31 wd:Q515` (instance of city)
- Companies: `wdt:P31 wd:Q4830453` (instance of business enterprise)
- Films: `wdt:P31 wd:Q11424` (instance of film)
- Universities: `wdt:P31 wd:Q3918` (instance of university)
- Programming languages: `wdt:P31 wd:Q9143` (instance of programming language)

For specific entities, use their Q-ID directly: `wd:Q42` (Douglas Adams), `wd:Q90` (Paris), `wd:Q2` (Earth).

### Common properties

- `wdt:P31` -- instance of (what type of thing is this?)
- `wdt:P279` -- subclass of
- `wdt:P17` -- country
- `wdt:P569` -- date of birth
- `wdt:P570` -- date of death
- `wdt:P106` -- occupation
- `wdt:P27` -- country of citizenship
- `wdt:P625` -- coordinate location
- `wdt:P571` -- inception / date founded
- `wdt:P112` -- founded by
- `wdt:P1082` -- population
- `wdt:P2044` -- elevation above sea level
- `wdt:P57` -- director (film)
- `wdt:P161` -- cast member
- `wdt:P166` -- award received
- `wdt:P69` -- educated at
- `wdt:P108` -- employer
- `wdt:P47` -- shares border with
- `wdt:P36` -- capital
- `wdt:P37` -- official language

## Query Examples

### Simple lookup

"When was Albert Einstein born?"

```sparql
SELECT ?birthDate WHERE {
  wd:Q937 wdt:P569 ?birthDate .
}
```

### List with labels

"What are the official languages of Switzerland?"

```sparql
SELECT ?languageLabel WHERE {
  wd:Q39 wdt:P37 ?language .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
```

### Aggregation

"Which countries have the highest population?"

```sparql
SELECT ?countryLabel ?population WHERE {
  ?country wdt:P31 wd:Q6256 .
  ?country wdt:P1082 ?population .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY DESC(?population)
LIMIT 10
```

### Filtering by date range

"Which Nobel Prize winners were born after 1950?"

```sparql
SELECT ?personLabel ?birthDate ?prizeLabel WHERE {
  ?person wdt:P166 ?prize .
  ?prize wdt:P31/wdt:P279* wd:Q7191 .
  ?person wdt:P569 ?birthDate .
  FILTER(?birthDate > "1950-01-01"^^xsd:dateTime)
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY ?birthDate
LIMIT 20
```

### Relationships between entities

"Which cities are capitals of EU member states?"

```sparql
SELECT ?countryLabel ?capitalLabel WHERE {
  ?country wdt:P463 wd:Q458 .
  ?country wdt:P36 ?capital .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
ORDER BY ?countryLabel
```

## Tips

- Start with simple queries and add complexity. If a query returns no results, simplify it.
- Use `LIMIT` to keep results manageable (start with 10-20).
- For complex queries, increase `httpTimeout` beyond the default 30 seconds.
- When unsure of an entity's Q-ID, search by label:
  ```sparql
  SELECT ?item ?itemLabel WHERE {
    ?item rdfs:label "Berlin"@en .
    SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
  }
  LIMIT 5
  ```
- Use `OPTIONAL` for properties that might not exist for all results.
- The `wikidata_query` tool auto-injects common prefixes (wd:, wdt:, p:, ps:, pq:, wikibase:, bd:, rdfs:), so you do not need to declare them.

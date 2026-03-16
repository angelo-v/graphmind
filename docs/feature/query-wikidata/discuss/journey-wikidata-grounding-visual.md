# Journey: Wikidata Grounding -- Visual

## Journey Overview

**Trigger**: AI encounters a factual question (proactive or user-asked)
**Outcome**: User receives accurate, grounded answer from structured knowledge
**Persona**: Angelo Veltens, developer using Hippocampus plugin with OpenCode

## Journey Flow

```
+-------------------+     +---------------------+     +-------------------+
| 1. FACTUAL NEED   |---->| 2. QUERY DECISION   |---->| 3. SPARQL CRAFT   |
| User asks or AI   |     | AI determines       |     | AI constructs     |
| encounters factual|     | Wikidata can help    |     | SPARQL query      |
| question          |     |                      |     |                   |
| Emotion: curious  |     | Emotion: purposeful  |     | Emotion: focused  |
+-------------------+     +---------------------+     +-------------------+
                                                              |
                                                              v
+-------------------+     +---------------------+     +-------------------+
| 6. PRESENTATION   |<----| 5. RESULT RETURN    |<----| 4. EXECUTION      |
| AI interprets and |     | Structured data     |     | wikidata_query    |
| presents grounded |     | comes back from     |     | injects prefixes, |
| answer to user    |     | Comunica CLI        |     | sparql_query      |
|                   |     |                      |     | shells out to CLI |
| Emotion:          |     | Emotion: relieved    |     | Emotion: waiting  |
| confident/trusting|     |                      |     |                   |
+-------------------+     +---------------------+     +-------------------+
```

## Emotional Arc

```
Confidence
    ^
    |                                              **** (6) Trusting
    |                                         ****
    |                                    ****
    |                               **** (5) Relieved
    |         ** (2) Purposeful ****
    |    ****                  * (4) Waiting
    | *** (1) Curious     ****
    |                **** (3) Focused
    +-------------------------------------------------> Time

Start: Curious -- "I wonder about this fact"
Middle: Focused/Waiting -- query is being constructed and executed
End: Trusting -- "The answer is grounded in real data"
```

## Step Details

### Step 1: Factual Need Arises

The user asks something like "What is the population of Paris?" or the AI
encounters a factual claim it should verify rather than hallucinate.

```
User: What programming languages did Dennis Ritchie create?
```

### Step 2: AI Decides to Use Wikidata

The AI recognizes this is a factual question best answered from structured
data rather than training data. It decides to call `wikidata_query`.

### Step 3: SPARQL Query Construction

The AI crafts a SPARQL query. It does NOT need to include prefixes -- the
tool handles that automatically.

```sparql
SELECT ?langLabel WHERE {
  wd:Q92604 wdt:P61 ?lang .
  ?lang wdt:P31 wd:Q9143 .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en" . }
}
```

### Step 4: Tool Execution Pipeline

```
wikidata_query
  |
  +-- Detects no PREFIX declarations
  +-- Injects standard Wikidata prefixes (wd:, wdt:, p:, ps:, pq:, ...)
  +-- Sets source: https://query.wikidata.org/sparql
  +-- Sets default timeout: 30s
  |
  v
sparql_query
  |
  +-- Writes enriched query to temp file in OS tmpdir
  +-- Builds CLI command: comunica-sparql <source> -f <queryfile> [options]
  +-- Executes via child_process.exec (10MB buffer)
  +-- Reads stdout as result
  +-- Cleans up temp file (even on error)
  |
  v
Result string returned to AI
```

### Step 5: Results Return

The query returns structured data:

```json
{
  "results": {
    "bindings": [
      { "langLabel": { "value": "C", "xml:lang": "en" } },
      { "langLabel": { "value": "B", "xml:lang": "en" } }
    ]
  }
}
```

### Step 6: AI Presents Grounded Answer

```
AI: According to Wikidata, Dennis Ritchie created the C and B
    programming languages.
```

## Error Paths

### E1: Query Timeout

```
Step 4 fails --> wikidata_query catches timeout error
  --> Returns guidance: "Try simplifying query or increasing httpTimeout"
  --> AI adjusts query and retries
```

### E2: SPARQL Syntax Error

```
Step 4 fails --> wikidata_query catches syntax error
  --> Returns guidance with common issues list + link to query.wikidata.org
  --> AI fixes syntax and retries
```

### E3: Comunica CLI Not Found

```
Step 4 fails --> sparql_query exec fails (binary missing due to corrupted install)
  --> Error: "SPARQL query failed: ..."
  --> AI reports tool unavailable
```

### E4: Network Failure

```
Step 4 fails --> general error from CLI
  --> wikidata_query returns guidance with link to wikidata.org
  --> AI reports temporary unavailability
```

### E5: Empty Results

```
Step 4 succeeds --> stdout is empty
  --> sparql_query returns "Query executed successfully, no output"
  --> AI tells user no matching data found in Wikidata
```

## Integration Points

| Point | Source | Target | Data Flow |
|-------|--------|--------|-----------|
| IP-1 | AI Agent | wikidata_query | SPARQL string + options |
| IP-2 | wikidata_query | sparql_query | Enriched query + Wikidata endpoint |
| IP-3 | sparql_query | Filesystem (tmpdir) | Query file write/cleanup |
| IP-4 | sparql_query | Comunica CLI | Shell command execution |
| IP-5 | Comunica CLI | Wikidata endpoint | HTTP SPARQL request |

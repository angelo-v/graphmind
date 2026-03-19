# Journey: Local RDF File Query -- Visual

## Journey Overview

**Trigger**: AI needs to answer a question using knowledge stored in local RDF files
**Outcome**: AI queries local files via SPARQL through the existing sparql_query tool and returns grounded answers from curated knowledge
**Persona**: Maya Chen, developer using Graphmind plugin with OpenCode

## Journey Flow

```
+-------------------+     +---------------------+     +-------------------+
| 1. KNOWLEDGE NEED |---->| 2. QUERY DECISION   |---->| 3. SPARQL CRAFT   |
| AI needs project- |     | AI determines local |     | AI constructs     |
| specific or stored|     | RDF file contains   |     | SPARQL query and  |
| knowledge         |     | relevant knowledge  |     | passes file path  |
|                   |     |                      |     | as source         |
| Emotion: curious  |     | Emotion: purposeful  |     | Emotion: focused  |
+-------------------+     +---------------------+     +-------------------+
                                                              |
                                                              v
+-------------------+     +---------------------+     +-------------------+
| 6. PRESENTATION   |<----| 5. RESULT RETURN    |<----| 4. EXECUTION      |
| AI interprets and |     | Structured data     |     | sparql_query      |
| presents grounded |     | comes back from     |     | resolves path,    |
| answer to user    |     | Comunica CLI        |     | validates file,   |
|                   |     |                      |     | converts to       |
| Emotion:          |     | Emotion: relieved    |     | file:// URL,      |
| confident/trusting|     |                      |     | shells out to CLI |
|                   |     |                      |     | Emotion: waiting  |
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

Start: Curious -- "The answer is in my local knowledge graph"
Middle: Focused/Waiting -- path resolved, file validated, query executing
End: Trusting -- "The answer is grounded in my curated data"
```

## Step Details

### Step 1: Knowledge Need Arises

The AI needs to answer a question using project-specific knowledge, a personal
knowledge base, imported datasets, or memory stored in local RDF files.

```
User: What serialization format did we decide to use for the event store?
```

### Step 2: AI Decides to Query Local Knowledge

The AI recognizes this is project-specific knowledge stored in a local RDF file,
not something to look up on Wikidata. It decides to call `sparql_query` with a
local file path as one of the sources.

### Step 3: SPARQL Query Construction

The AI crafts a SPARQL query and passes the local file path in the `sources`
parameter. The path can be absolute or relative to the project directory.

```sparql
SELECT ?format ?rationale WHERE {
  ?decision a <http://example.org/ns#ArchitecturalDecision> ;
            <http://example.org/ns#topic> "event-store-serialization" ;
            <http://example.org/ns#chosenOption> ?format ;
            <http://example.org/ns#rationale> ?rationale .
}
```

```
sources: ["knowledge/decisions.ttl"]
```

### Step 4: Tool Execution Pipeline

```
sparql_query
  |
  +-- Receives source "knowledge/decisions.ttl"
  +-- Detects it is a file path (not a URL)
  +-- Resolves relative path against context.directory:
  |     "/home/maya/development/graphmind/knowledge/decisions.ttl"
  +-- Pre-validates file exists on disk
  +-- Converts to file:// URL:
  |     "file:///home/maya/development/graphmind/knowledge/decisions.ttl"
  +-- Writes query to temp file in OS tmpdir
  +-- Executes: comunica-sparql "file:///home/.../decisions.ttl" -f <queryfile>
  +-- Reads stdout as result
  +-- Cleans up temp file (even on error)
  |
  v
Result string returned to AI
```

### Step 5: Results Return

The query returns structured data from the local file:

```json
{
  "results": {
    "bindings": [
      {
        "format": { "value": "JSON-LD" },
        "rationale": {
          "value": "Human-readable, widely supported, aligns with REST API responses"
        }
      }
    ]
  }
}
```

### Step 6: AI Presents Grounded Answer

```
AI: According to our project knowledge graph, we decided to use JSON-LD for
    the event store serialization. The rationale was: human-readable, widely
    supported, and aligns with REST API responses.
```

## Error Paths

### E1: File Not Found

```
Step 4 fails --> sparql_query detects file does not exist at resolved path
  --> Returns clear error: "File not found: /home/maya/development/graphmind/knowledge/missing.ttl"
  --> AI can report the issue or try a different path
  --> No Comunica invocation occurs (fast fail)
```

### E2: Invalid RDF Content

```
Step 4 fails --> Comunica cannot parse the file (malformed Turtle, etc.)
  --> sparql_query returns Comunica error via stderr
  --> AI reports the file contains invalid RDF data
```

### E3: Mixed Sources with One Missing File

```
Step 4 fails --> sparql_query validates each source that looks like a file path
  --> Detects one file does not exist
  --> Returns clear error identifying which file is missing
  --> AI can retry with valid sources only
```

### E4: Empty Results from Local File

```
Step 4 succeeds --> stdout is empty
  --> sparql_query returns "Query executed successfully, no output"
  --> AI tells user no matching data found in the local file
```

### E5: Comunica CLI Not Found

```
Step 4 fails --> sparql_query exec fails (binary missing)
  --> Error: "SPARQL query failed: ..."
  --> AI reports tool unavailable
```

## Integration Points

| Point | Source       | Target                  | Data Flow                                         |
| ----- | ------------ | ----------------------- | ------------------------------------------------- |
| IP-1  | AI Agent     | sparql_query            | SPARQL string + file path(s) in sources + options |
| IP-2  | sparql_query | Path resolution         | Resolve relative paths against context.directory  |
| IP-3  | sparql_query | Filesystem (validation) | Check file existence before execution             |
| IP-4  | sparql_query | URL conversion          | Convert file paths to file:// URLs                |
| IP-5  | sparql_query | Filesystem (tmpdir)     | Query file write/cleanup                          |
| IP-6  | sparql_query | Comunica CLI            | execFile with file:// URL as source               |

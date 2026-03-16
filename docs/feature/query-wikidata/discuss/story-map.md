# Story Map -- query-wikidata

## Backbone (User Activities)

```
EXECUTE SPARQL --> ENRICH FOR WIKIDATA --> HANDLE ERRORS --> HANDLE INPUT SAFELY
```

## Story Map

```
Activity:    EXECUTE SPARQL        ENRICH FOR WIKIDATA     HANDLE ERRORS           HANDLE INPUT SAFELY
             ~~~~~~~~~~~~~~~~      ~~~~~~~~~~~~~~~~~~~~    ~~~~~~~~~~~~~~          ~~~~~~~~~~~~~~~~~~~~
Walking      US-QW-01              US-QW-03                US-QW-05
Skeleton:    Core SPARQL           Wikidata prefix          Actionable error
             execution via         injection &              messages with
             Comunica CLI          endpoint binding         recovery guidance

Release 2:   US-QW-02                                                              US-QW-06
             Temp file                                                             Safe command
             lifecycle                                                             construction
             management

Release 3:                         US-QW-04
                                   Wikidata parameter
                                   defaults &
                                   passthrough
```

## Walking Skeleton

The minimum end-to-end slice that delivers the core behavior:

1. **US-QW-01**: sparql_query executes a SPARQL query via Comunica CLI and returns results
2. **US-QW-03**: wikidata_query injects prefixes and binds to Wikidata endpoint
3. **US-QW-05**: Both tools provide actionable error messages

These three stories together deliver: "AI asks a factual question, gets a grounded answer from Wikidata, and gets helpful guidance when things go wrong."

## Release Slicing

### Release 1 (Walking Skeleton) -- Core Query Flow

| Story | Outcome | Effort |
|-------|---------|--------|
| US-QW-01 | AI can execute any SPARQL query via CLI | 1-2 days |
| US-QW-03 | AI can query Wikidata without knowing RDF prefixes | 1 day |
| US-QW-05 | AI gets actionable error guidance to self-correct | 1 day |

### Release 2 -- Hardening

| Story | Outcome | Effort |
|-------|---------|--------|
| US-QW-02 | Temp files always cleaned up, no resource leaks | 1 day |
| US-QW-06 | CLI command handles untrusted input safely | 1 day |

### Release 3 -- Polish

| Story | Outcome | Effort |
|-------|---------|--------|
| US-QW-04 | Wikidata queries have sensible defaults, all options pass through | 0.5 days |

## Scope Assessment: PASS -- 6 stories, 2 bounded contexts (sparql_query + wikidata_query), estimated 5.5-6.5 days

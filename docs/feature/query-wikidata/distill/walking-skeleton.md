# Walking Skeleton -- query-wikidata (DISTILL)

## Walking Skeleton Definition

The walking skeleton answers: **"Can the AI assistant query a knowledge graph and get a grounded, factual answer -- and get helpful guidance when things go wrong?"**

This is the minimum E2E slice that demonstrates observable user value:

1. **US-QW-01**: The AI executes a SPARQL query via Comunica CLI and gets results back
2. **US-QW-03**: The AI queries Wikidata without needing to know PREFIX declarations or the endpoint URL
3. **US-QW-05**: The AI gets actionable guidance when queries fail (timeout, syntax, general)

## Walking Skeleton Scenarios (5 total)

### WS-01: Execute a SPARQL query and receive results
- **Drives**: `sparqlQuery.execute(args, context)`
- **User value**: AI can query any SPARQL source and get structured data back
- **Observable outcome**: Query results are returned containing matched data

### WS-02: Query Wikidata without PREFIX declarations
- **Drives**: `wikidataQuery.execute(args, context)`
- **User value**: AI writes a simple query, prefixes are auto-injected, endpoint is auto-bound
- **Observable outcome**: All 8 standard prefixes injected, query sent to Wikidata endpoint

### WS-03: Timeout error provides recovery guidance
- **Drives**: `wikidataQuery.execute(args, context)`
- **User value**: AI knows what went wrong and how to fix it (simplify query, adjust timeout)
- **Observable outcome**: Error message contains timeout guidance and parameter suggestion

### WS-04: Syntax error provides correction guidance
- **Drives**: `wikidataQuery.execute(args, context)`
- **User value**: AI knows what went wrong and can fix common syntax issues
- **Observable outcome**: Error message lists common issues and links to query editor

### WS-05: General error provides documentation links
- **Drives**: `wikidataQuery.execute(args, context)`
- **User value**: AI can direct the developer to useful resources
- **Observable outcome**: Error message links to query editor and entity browser

## Stakeholder Demo Script

Using the walking skeleton scenarios, a stakeholder can verify:

1. "Show me the AI querying a knowledge graph" -- WS-01 proves the core engine works
2. "Show me the AI querying Wikidata simply" -- WS-02 proves the convenience layer works
3. "Show me what happens when queries fail" -- WS-03/04/05 prove the AI gets recovery guidance

## Implementation Sequence

The walking skeleton scenarios are all enabled (no @skip tag). They form the first implementation target for the software crafter:

1. WS-01 first -- establishes the core execution path and mock infrastructure
2. WS-02 second -- validates the Wikidata wrapper delegates correctly
3. WS-03, WS-04, WS-05 -- error paths build on the same infrastructure

After all 5 walking skeleton scenarios pass, the crafter enables one @skip scenario at a time from milestone-2-hardening.feature, then milestone-3-polish.feature.

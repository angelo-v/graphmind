# Prioritization -- query-wikidata

## Prioritization Criteria

Stories are prioritized by:

1. **User outcome impact**: Does this deliver a verifiable behavior?
2. **Risk reduction**: Does this harden a known weakness?
3. **Dependency order**: Must this be done before other stories?

## Priority Order

### Priority 1: US-QW-01 -- Core SPARQL Execution

**Rationale**: Foundation for everything else. Without reliable CLI execution, nothing works. This story defines the core contract: query in, results out, via Comunica CLI.

**Dependency**: None (base story)

### Priority 2: US-QW-03 -- Wikidata Prefix Injection and Endpoint Binding

**Rationale**: The primary user-facing value. The AI should not need to know about RDF prefixes. This story makes Wikidata queries "just work" by hiding RDF complexity (DISCOVER decision D2).

**Dependency**: US-QW-01

### Priority 3: US-QW-05 -- Actionable Error Messages

**Rationale**: When queries fail (and they will -- timeout, syntax, network), the AI needs actionable guidance to self-correct. Without this, every failure is a dead end. Critical for the "retry and adjust" error recovery path.

**Dependency**: US-QW-01, US-QW-03

### Priority 4: US-QW-02 -- Temp File Lifecycle Management

**Rationale**: Resource leak prevention. The current implementation does clean up, but the behavior needs to be fully specified and tested -- cleanup on success, on error, and cleanup failure handling.

**Dependency**: US-QW-01

### Priority 5: US-QW-06 -- Safe Command Construction

**Rationale**: The current implementation builds shell commands via string concatenation with double-quoting. This story specifies that untrusted input (URLs, file paths) must be handled safely to prevent unintended shell behavior.

**Dependency**: US-QW-01

### Priority 6: US-QW-04 -- Wikidata Parameter Defaults and Passthrough

**Rationale**: Polish. Sensible defaults (30s timeout) and clean passthrough of optional parameters (outputFormat, logLevel). Lower priority because the behavior mostly works already.

**Dependency**: US-QW-03

## Delivery Sequence

```
US-QW-01 (Core SPARQL) ----+----> US-QW-03 (Wikidata Prefixes) ----> US-QW-05 (Errors) ----> US-QW-04 (Defaults)
                            |
                            +----> US-QW-02 (Temp Files)
                            |
                            +----> US-QW-06 (Safe Commands)
```

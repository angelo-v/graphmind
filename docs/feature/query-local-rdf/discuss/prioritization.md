# Prioritization -- query-local-rdf

## Prioritization Criteria

Stories are prioritized by:

1. **Dependency order**: Must this be done before other stories?
2. **User outcome impact**: Does this deliver a verifiable behavior?
3. **Risk reduction**: Does this prevent confusing errors?

## Priority Order

### Priority 1: US-LR-01 -- Accept Local File Paths in Sources

**Rationale**: Foundation for everything else. Without removing the `.url()` Zod validation from the sources schema, no file path can enter the system. This is the gate that currently blocks local file usage.

**Dependency**: None (base story)

### Priority 2: US-LR-02 -- Resolve Relative Paths Against Project Directory

**Rationale**: The AI should be able to pass short relative paths like `knowledge/project.ttl` instead of full absolute paths. Without this, the AI must construct absolute paths, which is fragile and context-dependent. Resolving against `context.directory` makes local file queries practical.

**Dependency**: US-LR-01

### Priority 3: US-LR-03 -- Pre-Validate File Existence

**Rationale**: Without pre-validation, a missing file produces a cryptic Comunica error. With pre-validation, the AI gets a clear "File not found: /path/to/file.ttl" message instantly, enabling it to self-correct (try a different path, report to user). This is the difference between a usable and unusable error experience.

**Dependency**: US-LR-02 (needs resolved paths to validate)

### Priority 4: US-LR-04 -- Convert File Paths to file:// URLs

**Rationale**: Comunica requires file:// URLs, not bare file paths. This is the conversion step that makes the whole pipeline work. Without it, Comunica receives an invalid source and fails. Placed after validation because converting a nonexistent path to a URL is pointless.

**Dependency**: US-LR-03 (validate before converting)

### Priority 5: US-LR-05 -- Mixed Sources (Local Files + Remote URLs)

**Rationale**: Enables federated queries across local knowledge and remote endpoints in a single SPARQL query. This is powerful but not essential for the core use case of querying local files. The walking skeleton handles the common case; mixed sources add flexibility.

**Dependency**: US-LR-04 (needs URL conversion working for file sources)

## Delivery Sequence

```
US-LR-01 (Accept Paths) ----> US-LR-02 (Resolve) ----> US-LR-03 (Validate) ----> US-LR-04 (Convert) ----> US-LR-05 (Mix)
```

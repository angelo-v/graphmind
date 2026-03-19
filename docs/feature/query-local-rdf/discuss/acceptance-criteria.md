# Acceptance Criteria -- query-local-rdf

## Traceability Matrix

| Story    | Scenario                    | AC      | Status  |
| -------- | --------------------------- | ------- | ------- |
| US-LR-01 | File path accepted          | AC-01-1 | Pending |
| US-LR-01 | URL still accepted          | AC-01-2 | Pending |
| US-LR-01 | Absolute path accepted      | AC-01-3 | Pending |
| US-LR-01 | Min(1) preserved            | AC-01-4 | Pending |
| US-LR-02 | Simple relative path        | AC-02-1 | Pending |
| US-LR-02 | Dot-relative path           | AC-02-2 | Pending |
| US-LR-02 | Absolute path unchanged     | AC-02-3 | Pending |
| US-LR-02 | Uses context.directory      | AC-02-4 | Pending |
| US-LR-03 | Missing file clear error    | AC-03-1 | Pending |
| US-LR-03 | Existing file passes        | AC-03-2 | Pending |
| US-LR-03 | Error identifies which file | AC-03-3 | Pending |
| US-LR-03 | URLs not file-validated     | AC-03-4 | Pending |
| US-LR-03 | No Comunica on missing      | AC-03-5 | Pending |
| US-LR-04 | File path to file:// URL    | AC-04-1 | Pending |
| US-LR-04 | Resolved path converted     | AC-04-2 | Pending |
| US-LR-04 | URL passed through          | AC-04-3 | Pending |
| US-LR-04 | Comunica reads local file   | AC-04-4 | Pending |
| US-LR-05 | Local + remote combined     | AC-05-1 | Pending |
| US-LR-05 | Multiple local files        | AC-05-2 | Pending |
| US-LR-05 | Missing file in mixed set   | AC-05-3 | Pending |
| US-LR-05 | Source order preserved      | AC-05-4 | Pending |

## Detailed Acceptance Criteria

### US-LR-01: Accept Local File Paths

**AC-01-1**: Given a source string "knowledge/project.ttl", when the AI calls sparql_query, then the tool does not reject the source with a Zod validation error.

**AC-01-2**: Given a source string "https://query.wikidata.org/sparql", when the AI calls sparql_query, then the source is accepted and passed through to Comunica as a URL.

**AC-01-3**: Given a source string "/home/maya/datasets/dbpedia-extract.nt", when the AI calls sparql_query, then the tool does not reject the source with a validation error.

**AC-01-4**: Given an empty sources array, when the AI calls sparql_query, then the tool rejects the call with a validation error (min 1 source required).

### US-LR-02: Resolve Relative Paths

**AC-02-1**: Given context.directory is "/home/maya/development/graphmind" and source is "knowledge/project.ttl", when sparql_query processes the source, then the path is resolved to "/home/maya/development/graphmind/knowledge/project.ttl".

**AC-02-2**: Given context.directory is "/home/maya/development/graphmind" and source is "./data/people.ttl", when sparql_query processes the source, then the path is resolved to "/home/maya/development/graphmind/data/people.ttl".

**AC-02-3**: Given source is "/home/maya/datasets/imported.ttl", when sparql_query processes the source, then the path remains "/home/maya/datasets/imported.ttl" (absolute, unchanged).

**AC-02-4**: Given context.directory is "/home/maya/project" and process.cwd() is "/tmp", when sparql_query resolves "data/file.ttl", then the result is "/home/maya/project/data/file.ttl" (uses context.directory, not cwd).

### US-LR-03: Pre-Validate File Existence

**AC-03-1**: Given a source that resolves to a non-existent file path, when sparql_query processes the source, then the error message contains "File not found" and the resolved path.

**AC-03-2**: Given a source that resolves to an existing file, when sparql_query processes the source, then no validation error occurs and processing continues.

**AC-03-3**: Given multiple sources where one file is missing, when sparql_query processes the sources, then the error identifies the missing file's resolved path.

**AC-03-4**: Given a source that is a URL ("https://query.wikidata.org/sparql"), when sparql_query processes the source, then no file existence check is performed.

**AC-03-5**: Given a missing file source, when the error is raised, then Comunica CLI has not been invoked.

### US-LR-04: Convert to file:// URLs

**AC-04-1**: Given a resolved file path "/home/maya/knowledge/people.ttl", when sparql_query passes it to Comunica, then the CLI receives "file:///home/maya/knowledge/people.ttl".

**AC-04-2**: Given a relative path "knowledge/project.ttl" resolved to "/home/maya/development/graphmind/knowledge/project.ttl", when sparql_query passes it to Comunica, then the CLI receives "file:///home/maya/development/graphmind/knowledge/project.ttl".

**AC-04-3**: Given a URL source "https://query.wikidata.org/sparql", when sparql_query passes it to Comunica, then the CLI receives "https://query.wikidata.org/sparql" unchanged.

**AC-04-4**: Given a local Turtle file with known content and a matching SPARQL query, when sparql_query queries it via the converted file:// URL, then the results contain data from the file.

### US-LR-05: Mixed Sources

**AC-05-1**: Given sources ["knowledge/project.ttl", "https://fragments.dbpedia.org/2016-04/en"] where the local file exists, when sparql_query passes sources to Comunica, then the CLI receives both a file:// URL and the original URL.

**AC-05-2**: Given sources ["knowledge/people.ttl", "knowledge/projects.ttl"] where both files exist, when sparql_query passes sources to Comunica, then the CLI receives two file:// URLs.

**AC-05-3**: Given sources ["knowledge/people.ttl", "knowledge/missing.ttl"] where one file is missing, when sparql_query processes the sources, then an error containing "File not found" is raised before Comunica runs.

**AC-05-4**: Given sources in order [file, URL, file], when sparql_query passes sources to Comunica, then the CLI arguments preserve the original source order.

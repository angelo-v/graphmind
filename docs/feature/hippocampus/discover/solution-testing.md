# Solution Testing -- Hippocampus

## Discovery Status

- **Phase**: 3 -- Solution Testing
- **Gate G3**: NOT YET TESTABLE (no prototype tested with users)
- **Date**: 2026-03-16
- **Target opportunity**: OPP-1 (Cross-session memory persistence)

## Important Limitation

Phase 3 normally requires testing prototypes with 5+ users and measuring task
completion rates. This document defines the solution hypotheses, experiment
designs, and success criteria -- but no experiments have been run yet. All
"results" below are analysis of the existing v0.1.0 codebase capabilities,
not user testing outcomes.

## Solution Concepts

### Concept A: Knowledge Graph Memory Store (Primary)

**Hypothesis**: If we give AI assistants the ability to store decisions,
preferences, and project knowledge as RDF triples in a local knowledge graph,
then they will recall this knowledge in future sessions without the user
re-explaining, because structured queries can retrieve precisely relevant
context.

**How it works**:
1. AI assistant stores knowledge using a `memory_store` tool (writes RDF triples)
2. At session start, AI queries the knowledge graph using `memory_recall` tool
3. Knowledge is structured as triples: (subject, predicate, object) with timestamps
4. SPARQL queries enable selective retrieval (only relevant knowledge)

**Differentiation from CLAUDE.md**:
- Structured (relationships, not flat text)
- Queryable (selective retrieval, not dump-everything)
- Cross-project capable (shared knowledge store)
- Machine-readable (AI can reason over structure)

**Risk assessment**:
| Risk | Level | Mitigation |
|------|-------|------------|
| Value: Users do not perceive benefit over CLAUDE.md | High | A/B test: same task with CLAUDE.md vs knowledge graph |
| Usability: RDF complexity leaks to user | High | Hide RDF entirely behind natural-language tool interface |
| Feasibility: SPARQL query generation by LLM is unreliable | Medium | Constrain to simple triple patterns; provide query templates |
| Viability: Maintenance burden for solo developer | Medium | Keep scope minimal; leverage Comunica ecosystem |

### Concept B: Hybrid Memory (Graph + Flat File)

**Hypothesis**: If we store structured knowledge in RDF but maintain a
human-readable summary file (like enhanced CLAUDE.md), then users get both
machine-queryable memory AND human-inspectable context, because the graph
generates the summary automatically.

**How it works**:
1. Knowledge graph is the source of truth
2. A `memory_summary` tool generates a flat markdown summary from the graph
3. Users can inspect/edit the summary; changes sync back to graph
4. Best of both worlds: structured storage, human readability

**Risk assessment**:
| Risk | Level | Mitigation |
|------|-------|------------|
| Value: Two systems to maintain | Medium | Auto-generation makes summary zero-effort |
| Usability: Sync conflicts between graph and summary | High | Graph is authoritative; summary is derived |
| Feasibility: Bidirectional sync is complex | High | Start with one-way: graph to summary only |

### Concept C: Factual Grounding Layer (Secondary)

**Hypothesis**: If AI assistants query knowledge graphs (Wikidata, project
ontologies) before making factual claims, then hallucination rates decrease,
because claims are grounded in structured data.

**How it works**:
1. Existing `wikidata_query` and `sparql_query` tools (already built)
2. Add project-specific knowledge sources (local RDF files)
3. AI learns to query before claiming (prompt engineering / tool descriptions)

**Status**: Partially implemented. The query tools exist. What is missing is
project-specific knowledge storage and retrieval patterns.

## Experiment Designs

### Experiment 1: Memory Store Smoke Test

**What to test**: Can an LLM reliably store and recall decisions using RDF tools?
**Method**: Build minimal `memory_store` and `memory_recall` tools. Give AI a
coding task that requires remembering a decision. Start new session. Ask about
the decision.
**Success criteria**: AI correctly recalls the decision in 4/5 attempts
**Effort**: Small (2-3 days of implementation)
**Status**: NOT YET RUN

### Experiment 2: CLAUDE.md vs Knowledge Graph Comparison

**What to test**: Does structured retrieval outperform flat-file context loading?
**Method**: Same 5 tasks performed with CLAUDE.md approach and knowledge graph
approach. Measure: (a) correctness of recalled context, (b) tokens consumed,
(c) time to first useful response.
**Success criteria**: Knowledge graph approach is measurably better on at least
2 of 3 metrics
**Effort**: Medium (requires both approaches working)
**Status**: NOT YET RUN

### Experiment 3: Cross-Session Decision Recall

**What to test**: V1 success criterion -- "AI remembers past architectural
decisions across sessions"
**Method**: Session 1: make 3 architectural decisions with rationale. Session 2
(new context): ask AI to explain past decisions and why alternatives were rejected.
**Success criteria**: AI correctly recalls all 3 decisions with rationale
**Effort**: Small (once memory_store exists)
**Status**: NOT YET RUN

### Experiment 4: LLM SPARQL Generation Reliability

**What to test**: Can LLMs generate correct SPARQL queries for memory retrieval?
**Method**: Give LLM 20 retrieval tasks against a known knowledge graph. Measure
query correctness rate.
**Success criteria**: >80% correct queries (with tool description guidance)
**Effort**: Small (can test with existing sparql_query tool)
**Status**: NOT YET RUN

## Proposed Tool Interface (v1)

Based on the solution concepts, the minimal tool set for v1:

### `memory_store`
```
Description: Store a piece of knowledge in the project's long-term memory.
             Use this when the user makes a decision, states a preference,
             or when you learn something important about the project.

Args:
  subject:   What the knowledge is about (e.g., "authentication-approach")
  predicate: The relationship (e.g., "decided", "rejected", "prefers")
  object:    The value or decision (e.g., "JWT tokens over session cookies")
  reason:    Why (optional but encouraged)
  project:   Project identifier (defaults to current project)
```

### `memory_recall`
```
Description: Recall knowledge from the project's long-term memory.
             Use this at the start of a session or when you need to check
             past decisions before making recommendations.

Args:
  subject:   What to recall about (optional, retrieves all if omitted)
  project:   Project identifier (optional, defaults to current)
  limit:     Maximum items to return (default: 20)
```

### Design Decisions for Tool Interface
- **No SPARQL exposed to user or LLM**: The tools abstract away RDF entirely.
  The LLM uses simple subject/predicate/object terms. The plugin translates
  to/from RDF internally.
- **No Solid in v1**: Local file storage (Turtle or N-Triples). Solid support
  can be added later as a storage backend.
- **Project-scoped by default**: Each project gets its own knowledge graph.
  Cross-project queries are possible but not the default.

## Phase 3 Gate Evaluation (G3)

- Task completion rate: NOT MEASURED (no prototype tested)
- Usability validated: NO (no user testing)
- Users tested: 0 of 5 required

**G3 Result**: FAIL -- no experiments run. This document defines what to test
and how. The next step is to build the minimal prototype (Experiment 1) and
test with the creator, then 4+ additional users.

**Recommended experiment sequence**:
1. Experiment 4 (SPARQL generation reliability) -- lowest effort, tests feasibility risk
2. Experiment 1 (Memory store smoke test) -- tests core value proposition
3. Experiment 3 (Cross-session decision recall) -- tests v1 success criterion
4. Experiment 2 (Comparison with CLAUDE.md) -- tests differentiation claim

## What Would Change Our Mind

- If LLMs cannot reliably generate SPARQL (Experiment 4 fails): Pivot to
  simpler query interface or pre-built query templates
- If users cannot perceive benefit over CLAUDE.md (Experiment 2 fails): Pivot
  to enhancing flat-file approach with structure, not replacing it
- If cross-session recall is unreliable (Experiment 3 fails): Investigate
  whether the problem is storage, retrieval, or LLM context handling

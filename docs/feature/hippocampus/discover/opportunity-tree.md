# Opportunity Tree -- Hippocampus

## Discovery Status

- **Phase**: 2 -- Opportunity Mapping
- **Gate G2**: CONDITIONAL PASS (see evidence caveat)
- **Date**: 2026-03-16
- **Evidence base**: 1 interview (creator), secondhand market signals

## Evidence Caveat

All opportunity scores below are based on single-user evidence. Scores should be
treated as hypotheses, not validated priorities. Re-score after 4+ additional
interviews.

## Desired Outcome (North Star)

AI assistants retain and use structured knowledge across sessions, projects, and
knowledge domains -- eliminating context loss and reducing hallucination.

## Opportunity Solution Tree

```
OUTCOME: AI assistants retain structured knowledge across sessions
|
+-- OPP-1: Cross-session memory persistence
|   |   (AI remembers decisions, preferences, rejected approaches)
|   |
|   +-- OPP-1a: Store and recall architectural decisions
|   +-- OPP-1b: Remember user preferences and coding style
|   +-- OPP-1c: Track rejected approaches and why
|   +-- OPP-1d: Cross-project knowledge sharing
|
+-- OPP-2: Factual grounding / anti-hallucination
|   |   (AI uses real knowledge instead of guessing)
|   |
|   +-- OPP-2a: Query external knowledge bases (Wikidata, DBpedia)
|   +-- OPP-2b: Ground responses in project-specific facts
|   +-- OPP-2c: Verify claims against structured data
|
+-- OPP-3: Structured knowledge representation
|   |   (Move beyond flat files to connected knowledge)
|   |
|   +-- OPP-3a: Represent relationships between concepts
|   +-- OPP-3b: Enable reasoning over stored knowledge
|   +-- OPP-3c: Query knowledge with structured queries
|
+-- OPP-4: Context window optimization
|   |   (Stop wasting tokens on re-establishing context)
|   |
|   +-- OPP-4a: Selective retrieval (only relevant knowledge)
|   +-- OPP-4b: Compressed knowledge representation
|   +-- OPP-4c: On-demand loading vs. dump-everything approach
|
+-- OPP-5: Cross-tool interoperability
    |   (Knowledge usable across different AI assistants)
    |
    +-- OPP-5a: Standard data format (RDF/Linked Data)
    +-- OPP-5b: Portable knowledge store (Solid pods)
    +-- OPP-5c: Plugin architecture for multiple platforms
```

## Opportunity Scoring

Scoring uses the Opportunity Algorithm:
- **Importance** (I): How important is this to the user? (1-10)
- **Satisfaction** (S): How satisfied are they with current solutions? (1-10)
- **Opportunity Score** = I + max(I - S, 0)

Higher score = more underserved need. Target: score > 8.

| # | Opportunity | I | S | Score | Evidence Quality |
|---|------------|---|---|-------|-----------------|
| OPP-1 | Cross-session memory persistence | 9 | 3 | 15 | Partial (1 user, strong behavior signals) |
| OPP-2 | Factual grounding / anti-hallucination | 8 | 4 | 12 | Partial (1 user, user-surfaced unprompted) |
| OPP-4 | Context window optimization | 7 | 3 | 11 | Partial (1 user, mentioned as CLAUDE.md limitation) |
| OPP-3 | Structured knowledge representation | 7 | 2 | 12 | Weak (creator's expertise-driven belief) |
| OPP-5 | Cross-tool interoperability | 5 | 2 | 8 | Weak (creator value, deprioritized by user as "nice to have") |

### Score Interpretation

- **OPP-1 (Score 15)**: Highest-priority opportunity. User rates it extremely
  important and is poorly served by CLAUDE.md. Aligns with stated v1 success
  criterion. Multiple behavior signals support this.

- **OPP-2 (Score 12)**: User surfaced this unprompted ("hallucination instead of
  real-world knowledge usage"), which is a strong signal. Current Wikidata tool
  partially addresses external grounding but not project-specific grounding.

- **OPP-3 (Score 12)**: High score but weak evidence. The creator believes in
  structured representation due to semantic web background. Other users may not
  care about structure if retrieval works well. Risk: solving for elegance not
  user need.

- **OPP-4 (Score 11)**: Mentioned as specific limitation of CLAUDE.md ("context
  window waste"). Practical value proposition -- save tokens, save money, fit
  more useful context.

- **OPP-5 (Score 8)**: Borderline. Creator explicitly deprioritized Solid as
  "nice to have." Cross-tool portability may matter more to ecosystem thinkers
  than to daily users.

## Top 3 Prioritized Opportunities

### 1. OPP-1: Cross-session memory persistence (Score: 15)

**Job step**: When resuming work with AI assistant after interruption or new session
**Underserved because**: CLAUDE.md is flat, project-scoped, manually maintained
**Success looks like**: AI recalls past decisions without being told
**Key sub-opportunity for v1**: OPP-1a (architectural decisions) -- aligns with
user's stated success criterion

### 2. OPP-2: Factual grounding (Score: 12)

**Job step**: When AI makes claims about technology, APIs, or project facts
**Underserved because**: LLMs hallucinate; no tool currently bridges structured
knowledge into AI assistant context
**Success looks like**: AI queries knowledge graph before answering factual questions
**Note**: Partially addressed by existing Wikidata tool; extend to project knowledge

### 3. OPP-4: Context window optimization (Score: 11)

**Job step**: When loading project context into AI assistant
**Underserved because**: CLAUDE.md dumps everything; no selective retrieval
**Success looks like**: Only relevant knowledge loaded, reducing token waste
**Note**: This is an enabler for OPP-1 -- memory is only useful if retrieval is smart

## Opportunity Dependencies

```
OPP-1 (Memory) --depends on--> OPP-3 (Structure) --enables--> OPP-4 (Optimization)
                                                   --enables--> OPP-5 (Interop)
OPP-2 (Grounding) --partially exists--> Wikidata tool
                   --needs--> Project-specific knowledge store
```

OPP-3 (structured representation) is a technical enabler for OPP-1 and OPP-4,
not a standalone user-facing opportunity. Users do not care about RDF -- they
care about the AI remembering things and not wasting tokens.

## Phase 2 Gate Evaluation (G2)

- Opportunities identified: 5 (target: 5+) -- PASS
- Top score: 15 (target: >8) -- PASS
- Job step coverage: ~60% (target: 80%) -- FAIL (need more interviews to uncover
  additional job steps, especially from non-developer knowledge workers)
- Team alignment: Single person, no cross-functional team -- N/A (solo project)

**G2 Result**: CONDITIONAL PASS. Top opportunities are clear and well-scored, but
coverage is incomplete and scores are based on thin evidence. Proceed to Phase 3
with OPP-1 as primary focus.

# DISCOVER Decisions -- hippocampus

## Key Decisions

- [D1] Target OPP-1 (cross-session memory persistence) as primary v1 focus: Highest opportunity score (15), aligns with creator's stated success criterion, strongest evidence base (see: opportunity-tree.md)
- [D2] Hide RDF complexity entirely behind simple tool interface (memory_store/memory_recall): RDF adoption historically fails when complexity is exposed; users care about remembering, not about triples (see: solution-testing.md)
- [D3] Defer Solid pod integration to post-v1: Creator explicitly deprioritized as "nice to have" -- start with local file storage (see: lean-canvas.md)
- [D4] Treat factual grounding (anti-hallucination) as equally important secondary goal: User surfaced this unprompted; existing Wikidata tool partially addresses it already (see: problem-validation.md)
- [D5] Scope v1 to developers using AI coding assistants, not "knowledge workers generally": Broader audience is unvalidated hypothesis with zero evidence (see: lean-canvas.md)
- [D6] Conditional go for experimentation, not full build: Evidence base too thin (1 interview, 0 experiments) for high-confidence product commitment (see: lean-canvas.md)

## Constraints Established

- Single-user evidence only -- all decisions are provisional until 4+ additional interviews conducted
- No monetization needed short-term (open-source exploration project)
- Solo maintainer -- scope must remain minimal to avoid burnout
- Must work as OpenCode plugin (peerDependency on @opencode-ai/plugin)
- Local-first architecture (no server infrastructure in v1)

## Validated Assumptions

- A1: AI assistants lose valuable context between sessions (PARTIALLY VALIDATED, confidence: medium -- 1 user, strong behavior signals, secondhand market signals)
- A3: OpenCode users want long-term memory (PARTIALLY VALIDATED, confidence: medium -- workaround behavior confirms need)
- A6: Existing solutions (CLAUDE.md) are insufficient (PARTIALLY VALIDATED, confidence: medium -- 3 specific limitations articulated)
- A9: Factual grounding is equally important as memory persistence (PARTIALLY VALIDATED, confidence: medium -- surfaced unprompted by user)

## Invalidated Assumptions

- None fully invalidated. However:
- A5 (Solid/data ownership matters to users) was DEPRIORITIZED by the creator themselves -- not invalidated but not a priority
- A8 (knowledge workers as target) has ZERO evidence and should not drive design decisions

## Open Questions for DISCUSS Wave

1. What is the minimal knowledge schema for storing decisions? (subject/predicate/object sufficient, or need richer structure?)
2. Should memory_store be triggered automatically by the AI or explicitly by the user?
3. How should cross-project knowledge sharing work technically? (shared graph vs. federated queries)
4. What is the right retrieval strategy at session start? (load all vs. on-demand vs. summary)

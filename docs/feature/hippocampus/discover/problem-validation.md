# Problem Validation -- Hippocampus

## Discovery Status

- **Phase**: 1 -- Problem Validation
- **Gate G1**: PARTIAL PASS (see evidence gaps below)
- **Date**: 2026-03-16
- **Interviews conducted**: 1 of 5 required
- **Evidence quality**: Single-user (creator/power-user), high bias risk

## Evidence Gap Warning

This validation is based on 1 interview with the product creator. The Mom Test
methodology requires 5+ interviews with diverse users (including skeptics and
non-users) before proceeding with confidence. The secondhand market signals
(others complaining, online discussion) are noted but do not count as validated
evidence -- they are hearsay until confirmed through direct interviews.

**Remediation required**: Conduct 4+ additional interviews with:
- OpenCode users who do NOT use Hippocampus
- Users of competing AI assistants (Cursor, Copilot, Aider)
- At least 1 skeptic (someone who thinks AI memory is unnecessary)
- At least 1 non-developer knowledge worker (to test broader audience hypothesis)

## Validated Problem Statement

**In the user's own words:**
> "Hallucination instead of real-world knowledge usage from project or even
> facts from the web"

**Synthesized problem**: AI coding assistants lose context between sessions,
forget prior decisions, and hallucinate instead of using real knowledge. Current
workarounds (CLAUDE.md, markdown files) are flat, project-scoped, and waste
context window space.

## Assumption Tracker

| # | Assumption | Risk | Type | Status | Evidence |
|---|-----------|------|------|--------|----------|
| A1 | AI assistants lose valuable context between sessions, causing real productivity loss | 9 | Value | PARTIALLY VALIDATED | Creator confirms "multiple times per week." No time measurement provided. Secondhand reports from others. Needs 4+ more interviews. |
| A2 | Knowledge graphs (RDF/LD) are better than flat files, vector DBs, or JSON for memory | 8 | Feasibility/Value | UNTESTED | Creator has semantic web expertise and believes in reasoning/interoperability. This is an opinion, not evidence. No comparative test done. |
| A3 | OpenCode users specifically want/need long-term memory | 8 | Value | PARTIALLY VALIDATED | Creator uses CLAUDE.md as workaround (behavior signal). Others reportedly complain (hearsay). |
| A4 | Developers will install a plugin and learn SPARQL/RDF for better AI memory | 7 | Usability | UNTESTED | No evidence. RDF complexity is a known adoption barrier in industry history. |
| A5 | Solid/decentralized data ownership matters to target users | 6 | Value | DEPRIORITIZED | Creator says "nice to have, aligns with values but not must-have for users." |
| A6 | Existing solutions (Claude memory, Cursor rules, CLAUDE.md) are insufficient | 8 | Value | PARTIALLY VALIDATED | Creator identifies specific limitations: no cross-project knowledge, flat structure, context window waste. |
| A7 | Open-source MIT plugin can sustain long-term | 5 | Viability | UNTESTED | No evidence either way. |
| A8 | Target audience extends beyond developers to knowledge workers generally | 6 | Value | UNTESTED | Creator hypothesis only. No knowledge worker interviews conducted. |
| A9 | Factual grounding (anti-hallucination) is equally important as memory persistence | 8 | Value | PARTIALLY VALIDATED | Creator rates both as equally important. Current Wikidata tool already addresses this partially. |
| A10 | V1 success = persisting and recalling decisions across sessions | 7 | Value | PARTIALLY VALIDATED | Creator's stated success criterion. Not validated with other users. |

## Interview Evidence (Mom Test Analysis)

### Past Behavior Signals (Strong)
- Context loss happens "multiple times per week" -- frequency signal
- Currently uses CLAUDE.md / project files -- existing workaround (commitment of effort)
- Has tried markdown files in project, bmad, nwave -- multiple attempts to solve indicate real pain
- Has built Hippocampus v0.1.0 (query tools) -- strongest commitment signal (built something)

### Opinions (Weak -- needs validation)
- "Knowledge workers generally" as target -- hypothesis, no evidence
- RDF is the right approach -- expertise-driven belief, not comparative evidence
- Solid is "nice to have" -- reasonable but untested with others

### Missing Signals
- No time measurement for re-establishing context (could not quantify cost)
- No commitment signals from other users (only hearsay)
- No competitive analysis of existing memory solutions attempted
- No evidence from non-developer knowledge workers

### Hallucination as Distinct Problem
The user surfaced a problem not in the original framing: AI assistants
hallucinate instead of using real-world knowledge. This is distinct from
"forgetting" -- it is about grounding in facts. The existing Wikidata query
tool partially addresses this. This dual problem (memory + grounding) shapes
the opportunity space.

## Jobs-to-Be-Done (Draft)

### Primary Job
**When** I am working with an AI coding assistant across multiple sessions,
**I want to** have my past decisions, preferences, and project knowledge
automatically available,
**so that** I do not waste time re-explaining context or correcting the AI when
it forgets or hallucinates.

### Secondary Job
**When** I ask my AI assistant about real-world facts or project-specific knowledge,
**I want to** have it query structured knowledge sources instead of relying on
training data,
**so that** I get accurate, grounded answers instead of hallucinations.

### Aspirational Job (Unvalidated)
**When** I work across multiple projects and tools,
**I want to** have a unified knowledge layer that connects information across boundaries,
**so that** insights and decisions from one project inform work in others.

## Competitive Landscape (Observed)

| Solution | Approach | Limitations (per user) |
|----------|----------|----------------------|
| CLAUDE.md files | Flat markdown in project root | No cross-project, flat structure, wastes context window |
| .cursorrules | Project-scoped config | Same flat/scoped limitations |
| bmad, nwave | Structured workflow tools | Not memory-specific |
| Claude built-in memory | Cloud-based, opaque | Not mentioned as tried -- gap |
| Vector DB approaches (mem0, etc.) | Embedding-based retrieval | Not mentioned as tried -- gap |

## Phase 1 Conclusion

**Proceed with caution.** The problem is real for this user and likely real for
others based on secondhand signals. However, the evidence base is dangerously
thin for a product that aspires to serve "knowledge workers generally."

**Recommended next steps before high-confidence Phase 2:**
1. Interview 4+ additional users (see remediation above)
2. Quantify the cost: ask users to time their context re-establishment
3. Test A2 (RDF superiority) with a simple comparative experiment
4. Validate A8 (knowledge workers) with at least 1 non-developer

**Proceeding to Phase 2 with explicit caveat**: All opportunity scoring below is
based on single-user evidence and should be re-scored after additional interviews.

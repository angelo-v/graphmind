# Lean Canvas -- Graphmind

## Discovery Status

- **Phase**: 4 -- Market Viability
- **Gate G4**: FAIL (see risk assessment)
- **Date**: 2026-03-16
- **Confidence level**: LOW -- based on 1 interview, 0 experiments run

## Lean Canvas

### 1. Problem

**Top 3 problems** (in customer words):

1. "AI assistants forget decisions, preferences, and prior reasoning between
   sessions" -- causes rework multiple times per week
2. "Hallucination instead of real-world knowledge usage from project or even
   facts from the web" -- AI makes things up instead of using known facts
3. "CLAUDE.md is flat, project-scoped, and wastes context window" -- current
   workaround has clear structural limitations

**Existing alternatives**:

- CLAUDE.md / .cursorrules files (flat, manual, project-scoped)
- Markdown files in project (unstructured, no retrieval)
- Structured workflow tools (bmad, nwave -- not memory-specific)
- LLM built-in memory (opaque, not user-controlled, limited)

### 2. Customer Segments

**Early adopter** (validated): Solo developers and small teams using AI coding
assistants (OpenCode, Claude CLI) for complex, multi-session projects.

**Aspirational segment** (unvalidated): Knowledge workers broadly -- anyone
using AI assistants who needs persistent, structured memory.

**Segment by JTBD, not demographics**: People whose work involves making and
recalling decisions across long-running projects with AI assistance.

### 3. Unique Value Proposition

**One-line**: Your AI assistant remembers everything -- decisions, preferences,
and facts -- across every session, structured as a queryable knowledge graph.

**High-level concept**: "Long-term memory for AI" -- structured knowledge graph as the mind's persistent store.

### 4. Solution

**v1 (Minimum Viable):**

- `memory_store` tool: AI stores decisions and knowledge as structured triples
- `memory_recall` tool: AI retrieves relevant past knowledge at session start
- Local file storage (Turtle/N-Triples), no server required
- RDF hidden behind simple interface -- users never see SPARQL
- Project-scoped by default

**Existing (v0.1.0):**

- `sparql_query` tool: Generic SPARQL over any RDF source
- `wikidata_query` tool: Factual grounding via Wikidata

### 5. Channels

- npm registry (OpenCode plugin installation)
- GitHub (open source discovery, stars, forks)
- OpenCode plugin ecosystem (when it grows)
- Developer communities (Reddit, Hacker News, Twitter/X)
- Semantic web / Linked Data community (niche but aligned)

### 6. Revenue Streams

**Current model**: Open source (MIT), no revenue.

**Potential future models** (all unvalidated):

- Hosted Solid pod storage (SaaS for cross-device sync)
- Enterprise features (team knowledge sharing, access control)
- Consulting/support for organizations adopting structured AI memory
- Sponsorships / GitHub Sponsors

**Unit economics**: Not applicable at current stage. No monetization planned
for v1. This is an exploration/reputation-driven project.

### 7. Cost Structure

- Developer time (primary cost -- solo maintainer)
- npm hosting (free)
- GitHub (free for open source)
- CI/CD (GitHub Actions, free tier)
- No infrastructure costs (local-first architecture)

### 8. Key Metrics

**Pirate metrics (AARRR) adapted for open-source plugin:**

| Metric      | Measure                    | Target (6 months) |
| ----------- | -------------------------- | ----------------- |
| Acquisition | npm installs per week      | 50+               |
| Activation  | Users who store 1+ memory  | 30% of installs   |
| Retention   | Users active after 30 days | 20% of activated  |
| Referral    | GitHub stars, mentions     | 100+ stars        |
| Revenue     | N/A (open source)          | --                |

**Discovery-specific metrics:**

- Memory recall accuracy (does AI retrieve correct knowledge?)
- Token savings vs CLAUDE.md approach
- Time saved re-establishing context per session

### 9. Unfair Advantage

- Creator has deep semantic web / RDF / Solid expertise (genuine domain knowledge)
- First mover in "knowledge graph as AI memory" space for OpenCode
- Open standards (RDF/Linked Data) enable interoperability that proprietary
  solutions cannot match
- Name "Graphmind" communicates the concept (knowledge graph + AI mind)

**Honest assessment**: Unfair advantage is weak. The RDF expertise is real but
the approach could be replicated. The real moat, if one develops, would be
network effects from shared knowledge schemas or a plugin ecosystem.

## Four Big Risks Assessment

### 1. Value Risk: Will users want this?

| Signal                                  | Status                            |
| --------------------------------------- | --------------------------------- |
| Problem frequency (multiple times/week) | Partially validated (1 user)      |
| Existing workarounds in use             | Yes (CLAUDE.md, markdown files)   |
| User-stated success criterion           | "Persist and recall decisions"    |
| Willingness to switch                   | Unknown -- no switching cost data |
| Secondhand market signal                | Others reportedly complain        |

**Value risk level**: MEDIUM-HIGH. Strong signal from 1 user, but no evidence
from others. The problem is real; whether THIS solution is valued is untested.

### 2. Usability Risk: Can users figure it out?

| Signal                            | Status                                |
| --------------------------------- | ------------------------------------- |
| RDF complexity hidden from user   | Designed but not tested               |
| Tool interface simplicity         | Proposed (store/recall) but not built |
| LLM SPARQL generation reliability | Untested                              |
| Installation friction             | Low (npm plugin, auto-install)        |
| Learning curve                    | Unknown                               |

**Usability risk level**: HIGH. RDF has a long history of being too complex for
mainstream adoption. The entire bet is that hiding RDF behind simple tools
makes it accessible. This is untested.

### 3. Feasibility Risk: Can we build this?

| Signal                    | Status                              |
| ------------------------- | ----------------------------------- |
| Core query infrastructure | Built (Comunica, SPARQL tools)      |
| RDF read capability       | Working (v0.1.0)                    |
| RDF write capability      | Not built                           |
| LLM-to-SPARQL translation | Untested                            |
| Local RDF storage         | Straightforward (file-based Turtle) |
| Cross-project knowledge   | Architecture needed                 |

**Feasibility risk level**: LOW-MEDIUM. The creator has the expertise. Core
tech stack works. Write capability and LLM query generation are the unknowns.

### 4. Viability Risk: Is this sustainable?

| Signal                         | Status                                         |
| ------------------------------ | ---------------------------------------------- |
| Business model                 | None (open source, no revenue)                 |
| Solo maintainer sustainability | Risk -- bus factor of 1                        |
| Market size                    | Unknown -- AI assistant memory is emerging     |
| Competitive landscape          | Emerging (mem0, Zep, etc. for other platforms) |
| Community interest             | Unknown -- no public launch yet                |

**Viability risk level**: MEDIUM. No business model needed short-term (hobby/
exploration project), but long-term sustainability requires community adoption
or sponsorship. Solo maintainer is a risk.

## Phase 4 Gate Evaluation (G4)

- [ ] G1: Problem validated (5+ interviews, >60% confirmation) -- FAIL (1 interview)
- [ ] G2: Opportunities prioritized (OST complete, top 2-3 scored >8) -- PASS
- [ ] G3: Solution tested (>80% task completion, usability validated) -- FAIL (no testing)
- [x] G4: Lean Canvas complete -- PASS (complete but low confidence)
- [ ] All risks acceptable -- FAIL (value and usability risks are high)

**G4 Result**: FAIL. Lean Canvas is complete but based on insufficient evidence.
Cannot recommend proceeding to build with confidence.

## Go / No-Go Recommendation

### Recommendation: CONDITIONAL GO for experimentation, NOT for full build

**Rationale**: The problem is real (for this user). The concept is compelling.
The creator has genuine expertise to execute. But the evidence base is too thin
to commit to a full product build.

**Recommended path**:

1. **Immediate (Week 1)**: Run Experiment 4 (SPARQL generation reliability) to
   test the highest feasibility risk with minimal effort.

2. **Short-term (Weeks 2-3)**: Build minimal `memory_store` and `memory_recall`
   tools. Run Experiment 1 (smoke test) with the creator.

3. **Validation (Weeks 3-5)**: Run Experiment 3 (cross-session decision recall)
   with creator + recruit 4 additional users for interviews and testing.

4. **Decision point (Week 5)**: Re-evaluate this Lean Canvas with 5+ user
   signals. If validated, proceed to full v1 build. If not, pivot or kill.

**Do NOT do yet**:

- Cross-project knowledge sharing (OPP-1d) -- validate single-project first
- Solid pod integration -- explicitly deprioritized
- Target "knowledge workers generally" -- validate with developers first
- Build Concept B (hybrid graph + flat file) -- start with Concept A only

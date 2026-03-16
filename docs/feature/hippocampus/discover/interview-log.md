# Interview Log -- Hippocampus Discovery

## Discovery Status

- **Phase**: 1 -- Problem Validation
- **Date**: 2026-03-16
- **Interviews conducted**: 1 of 5 required
- **Method**: Structured questions via interactive tool (AskUserQuestion), Mom Test principles

---

## Interview #1: Angelo Veltens (Product Creator / First User)

- **Date**: 2026-03-16
- **Role**: Solo developer, semantic web background, OpenCode user
- **Relationship to product**: Creator of Hippocampus
- **Bias risk**: HIGH -- creator interviewing themselves. Responses treated as strong behavior signals but insufficient for validation alone.

### Round 1: Core Problem Exploration

| Question | Response | Evidence Type |
|----------|----------|---------------|
| How frequently does your AI assistant forget important context? | **Happens frequently** -- multiple times per week | Past behavior (strong) |
| What do you currently do to preserve context between sessions? | **CLAUDE.md / project files** | Past behavior (strong) |
| How much time re-establishing context per session? | **Did not measure it** | Gap -- no quantification |
| Why RDF/knowledge graphs over simpler alternatives? | **All of**: Semantic web background, Interoperability, Reasoning capabilities, Experimental exploration | Opinion (moderate) |

### Round 2: Specific Pain Points & Market Signals

| Question | Response | Evidence Type |
|----------|----------|---------------|
| Specific examples of context loss? | **Lost cross-session knowledge, forgot preferences, forgot prior decisions** + unprompted addition: *"Hallucination instead of real-world knowledge usage from project or even facts from the web"* | Past behavior (strong) |
| Biggest limitations of CLAUDE.md approach? | **No cross-project knowledge, flat structure limits, context window waste** | Past behavior (strong) |
| Have others complained about AI context loss? | **Yes, others complained** + **Seen it discussed online** | Secondhand (moderate) |
| What memory solutions have you tried? | **Markdown files in project, bmad, nwave** | Past behavior (strong) |

### Round 3: Vision & Priorities

| Question | Response | Evidence Type |
|----------|----------|---------------|
| Grounding vs memory -- which is more important? | **Equally important** -- both memory persistence AND factual grounding are core | Opinion (moderate) |
| How important is Solid / decentralized data ownership? | **Nice to have** -- aligns with values but not must-have for users | Opinion (moderate) |
| Who is the primary target user? | **Knowledge workers generally** -- beyond just developers | Hypothesis (weak) |
| What would make v1 a success? | **Persist & recall decisions** -- AI remembers past architectural decisions, rejected approaches, and why | Past behavior (strong -- aligns with stated pain) |

### Mom Test Analysis

**Strong signals (past behavior)**:
- Context loss frequency is high (multiple times/week) -- real, recurring pain
- Has tried multiple workarounds (CLAUDE.md, markdown files, bmad, nwave) -- commitment signals
- Built Hippocampus v0.1.0 -- strongest possible commitment signal (invested development time)
- Can articulate specific limitations of current approach (3 concrete issues with CLAUDE.md)

**Moderate signals (secondhand / opinion)**:
- Others reportedly complain about context loss (hearsay, not directly observed)
- Online discussion exists (not verified in interview)
- RDF choice driven by expertise (rational but not evidence-based comparison)

**Weak signals (hypothesis / untested)**:
- "Knowledge workers generally" as target -- no interviews with non-developers
- Solid as "nice to have" -- reasonable but untested with potential users
- Hallucination reduction via knowledge graphs -- logical hypothesis, no comparative data

**Unprompted insights** (high value per Mom Test):
- Hallucination/grounding was NOT in the original question framing. The user added it spontaneously, indicating genuine pain beyond the "memory" framing. This expanded the opportunity space from pure memory to memory + grounding.

### Missing Information

- No time measurement for context re-establishment (user said "did not measure it")
- No specific examples with dates/details (e.g., "last Tuesday, I spent 20 minutes re-explaining...")
- No cost quantification (time lost, tokens wasted, errors caused)
- No competitive evaluation (hasn't tried Claude's built-in memory, vector DB approaches)

---

## Interviews Still Needed

To pass G1 (5+ interviews, >60% confirmation), 4 additional interviews are required:

| # | Target Profile | Purpose |
|---|---------------|---------|
| 2 | OpenCode user (not Hippocampus creator) | Validate problem without creator bias |
| 3 | User of competing AI assistant (Cursor, Copilot, Aider) | Test if problem is tool-specific or universal |
| 4 | Skeptic (developer who thinks AI memory is unnecessary) | Stress-test assumptions |
| 5 | Non-developer knowledge worker | Test "knowledge workers generally" hypothesis (A8) |

### Suggested Mom Test Questions for Future Interviews

1. "Tell me about the last time you had to re-explain something to your AI assistant that it should have already known."
2. "Walk me through what happens when you start a new AI coding session on a project you've been working on for weeks."
3. "What did you try to solve this? What happened?" (follow-up only if they mention a problem)
4. "How much time did that cost you?" (concrete, not hypothetical)
5. "Has your AI assistant ever confidently told you something wrong about your own project? What happened next?"

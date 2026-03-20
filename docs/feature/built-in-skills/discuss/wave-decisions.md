# DISCUSS Decisions -- built-in-skills

## Key Decisions

- [D1] Use filesystem-based skill distribution via `skills.paths`: The `@opencode-ai/plugin` API has no `skill` registration hook. Rather than using experimental system prompt injection, we work within OpenCode's existing skill discovery system. (see: requirements.md)
- [D2] Ship SKILL.md files in the npm package under `skills/`: Skills travel with the plugin code, ensuring version alignment and single-install experience. (see: story-map.md)
- [D3] Log absolute skills path at startup with config snippet: Solves the cache-path-mismatch problem (E5) where npm plugins are cached at `~/.cache/opencode/node_modules/` rather than project-local. (see: journey-plugin-skills-visual.md)
- [D4] Namespace all skill names with `graphmind-` prefix: Prevents collisions with user-defined or other plugin skills. (see: user-stories.md, US-BS-01)
- [D5] Walking skeleton = 3 stories (create + package + log): Minimum slice that delivers end-to-end skill distribution. Validation (US-BS-04) deferred to Release 2. (see: story-map.md)

## Requirements Summary

- Primary need: Plugin authors need a mechanism to ship agent skills alongside tools in an npm package, and plugin users need to discover and configure those skills with minimal friction
- Walking skeleton scope: Create skill files, include in npm package, log path hint at startup (3 stories)
- Feature type: Cross-cutting (plugin infrastructure + user-facing discovery)

## Constraints Established

- No upstream changes to OpenCode or `@opencode-ai/plugin` API
- User must add one config line (`skills.paths`) -- cannot be automated by plugin
- Skill content is pure markdown -- no code execution in skills
- OpenCode's skill discovery order determines precedence (local skills override plugin skills)

## Upstream Changes

- DISCOVER assumption "Hide RDF complexity entirely behind simple tool interface" (D2 from discover/wave-decisions.md) is extended, not changed: skills further abstract RDF complexity by giving agents domain knowledge to use tools effectively
- No DISCOVER assumptions were contradicted

# Acceptance Criteria -- built-in-skills

## US-BS-01: Create Skill Files for Plugin Distribution

- [ ] AC-01.1: At least one SKILL.md file exists in `skills/` directory
- [ ] AC-01.2: Each SKILL.md has valid YAML frontmatter with required `name` and `description` fields
- [ ] AC-01.3: Skill names follow pattern `^[a-z0-9]+(-[a-z0-9]+)*$` and use `graphmind-` prefix
- [ ] AC-01.4: Directory name matches the frontmatter `name` for each skill
- [ ] AC-01.5: Skill content contains meaningful domain instructions (not placeholder text)

## US-BS-02: Include Skills Directory in npm Package

- [ ] AC-02.1: `package.json` `files` array includes `"skills"`
- [ ] AC-02.2: `npm pack` output includes all SKILL.md files from `skills/` directory
- [ ] AC-02.3: After `npm install`, `skills/` directory exists in `node_modules/graphmind/`
- [ ] AC-02.4: Existing `dist/` files continue to be included (no regression)

## US-BS-03: Document Skills in README

- [ ] AC-03.1: README has a "Skills" section listing available skill names and descriptions
- [ ] AC-03.2: README includes a copy-paste config snippet for `opencode.json` `skills.paths`
- [ ] AC-03.3: README explains how to find the skills path for npm and local installations
- [ ] AC-03.4: Skill names in README match the actual SKILL.md frontmatter names

## Testability

All criteria are testable via:
- File existence and content checks (for skill files)
- `npm pack --dry-run` verification (for package contents)
- README content review (for documentation)

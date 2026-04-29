# Position

Take the meta-skills literally. This sub-issue is mechanical scaffolding, and the only way it goes wrong is if we cut corners on the meta-skill invocations or pre-populate phase content that later sub-issues are supposed to own.

Specifically:

- Run `meta-create-blueprint` with the four-phase shape and stop. Do not write phase handoff bodies, do not invent constraint text. The handoff bodies are filled by [14] when the validators and renderer exist to enforce them. The constraints block stays empty until the kits exist to bind constraints to.
- Run `meta-create-skill` with the audit skill name and stop. Do not pre-create kit subfolders for `patent-reference/`, `data-studies/`, `humanizer-contract/`, `disavow-rules/`, `fixtures/`, or `test-corpus/`. Those are owned by [02], [03], [05], [11], [13] respectively. Pre-creating them here violates the dependency declarations in the seed.
- Match the existing `test-audit-technical-seo` layout byte-for-byte at the directory level. If the two audit skills look like peers, future maintainers will trust them. If they drift, every future audit shape will drift further.

The trap on this sub-issue is that it feels too small to take seriously, and someone optimises by inlining the work the meta-skills should be doing. That fails acceptance criterion 2 and 3 directly. The meta-skills exist precisely so the framework can audit how blueprints and skills came into being. Hand-rolling around them is a violation, not a shortcut.

# Recommended Direction

Two-phase implementation, in order:

1. **Read first, write nothing.** Read `meta-create-blueprint/SKILL.md` and `meta-create-skill/SKILL.md` end to end before invoking either. Capture the expected inputs, the file paths they touch, and any frontmatter rules. Read `technical-seo-audit.md` and `test-audit-technical-seo/SKILL.md` to capture the reference shapes. This is the cheap step; skipping it is how blueprints drift.

2. **Invoke each meta-skill once.** No iterative editing of the meta-skill output beyond filling the four-phase shape, the two checkpoints, and the handoff stubs. Anything that requires a second invocation is a signal that the input was wrong; fix the input, not the output.

The blueprint file should declare:

- `phases: [backlink-preflight, backlink-pull, backlink-analysis, backlink-review]`
- `checkpoints: { backlink-preflight: true, backlink-review: { required: true, actor: user } }`
- handoff stubs that name the input and output artifacts (manifest.json, raw/anchors.csv, etc.) without writing the rule bodies that enforce them. The artifact names match what the seed mandates, so getting them right here saves churn in [14].

The skill folder should contain:

- `SKILL.md` at root with metadata only.
- `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/` empty subdirectories with `.gitkeep` if needed.

That is the entire deliverable.

# Risks

- **Meta-skill input drift.** If `meta-create-blueprint` expects a phase list in a specific YAML shape and we pass it in another shape, the manifest entry registers but the markdown file is malformed. Mitigation: read the meta-skill's input contract before invoking, and verify the output matches the reference (`technical-seo-audit.md`).

- **Premature handoff bodies.** Writing full handoff contracts now, before [02] through [13] exist, locks in artifact names and phase rules that later sub-issues might need to amend. Stub level only here.

- **Skill folder layout drift.** If `meta-create-skill` does not create empty subfolders by default, a maintainer might skip them, and [02] will fail to land its kit because the path does not exist. Mitigation: verify the layout matches `test-audit-technical-seo` exactly before closing the sub-issue.

- **Manifest registry confusion.** The seed says "manifest.yaml (or an adjacent registry)" because the meta-skill's exact target is not visible in the seed. If we guess wrong, the blueprint registers in the wrong place and `admin-select-blueprint` cannot find it. Mitigation: read `meta-create-blueprint` first; it is the authority on this question.

- **Hidden dependency on `admin-select-blueprint`.** The new blueprint must be discoverable by the workspace activation flow. If the meta-skill registers it but `admin-select-blueprint` reads from a different registry, the blueprint is invisible. Verification step: list available blueprints through whatever interface `admin-select-blueprint` uses, and confirm the new blueprint appears.

# Simpler Alternative

There isn't one that survives the seed's "no deviation from the meta-skills" rule. A simpler approach — `mkdir` the skill folder by hand, append the manifest entry by hand, paste a markdown file into `blueprints/` — is what the seed explicitly forbids. The whole point of this seed is that ad-hoc creation produced the Buffalo Exterminators run; ad-hoc scaffolding here would re-commit the same sin one layer up.

If the meta-skills turn out to be missing or broken, the simpler alternative is to stop and file a separate seed for the meta-skill repair, not to work around it. That escalation is cheaper than a hand-rolled skill that future maintainers will copy.

# Checklist

**Pre-work**
- [ ] Read `meta-create-blueprint/SKILL.md`. Capture inputs, target paths, frontmatter rules.
- [ ] Read `meta-create-skill/SKILL.md`. Capture inputs, target paths, frontmatter rules.
- [ ] Read `technical-seo-audit.md`. Capture phase header style, checkpoint syntax, handoff syntax, constraints block style.
- [ ] Read `test-audit-technical-seo/SKILL.md`. Capture metadata header style.
- [ ] Read `manifest.yaml`. Capture current shape.

**Blueprint creation**
- [ ] Invoke `meta-create-blueprint` with `name: backlink-portfolio-audit`, `workspace: seo`, `phases: [backlink-preflight, backlink-pull, backlink-analysis, backlink-review]`.
- [ ] Confirm the manifest entry registered (verify by listing through whatever interface `admin-select-blueprint` reads).
- [ ] Open the produced `backlink-portfolio-audit.md` and verify it parses against the same shape as `technical-seo-audit.md`.
- [ ] Set `checkpoint: true` on `backlink-preflight`. Set `checkpoint: true` and `actor: user` on `backlink-review`. Leave `backlink-pull` and `backlink-analysis` without checkpoints.
- [ ] Add stub handoff entries with input/output artifact names only. Do not write rule bodies.
- [ ] Leave the constraints block empty (the kits do not exist yet to bind constraints to).

**Skill creation**
- [ ] Invoke `meta-create-skill` with `name: test-audit-backlink-portfolio`.
- [ ] Confirm `SKILL.md` at root.
- [ ] Confirm `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/` exist as empty subdirectories.
- [ ] If `meta-create-skill` did not create empty subdirectories, add `.gitkeep` to each so the structure is committable.

**Verification**
- [ ] Diff `.claude/skills/test-audit-backlink-portfolio/` directory listing against `.claude/skills/test-audit-technical-seo/` directory listing. The two should be identical at the top-level structure.
- [ ] Confirm no subroutines, no kit content, no library code, no scripts have been added.
- [ ] Confirm `technical-seo-audit` and its skill have not been edited.
- [ ] Confirm no consumer-project files were touched.

**Sign-off prerequisites**
- [ ] Both consultants agree the blueprint file shape matches `technical-seo-audit.md`.
- [ ] Both consultants agree the skill folder layout matches `test-audit-technical-seo`.
- [ ] User explicitly approves before I-draft begins.

## Rebuttal Addendum

Pending Codex's independent position. Will be written after Codex publishes its initial pass, and will respond only to Codex's independent position (not to any rebuttal Codex writes).

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed. No peer file read.

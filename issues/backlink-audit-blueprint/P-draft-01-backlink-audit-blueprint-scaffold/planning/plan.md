# Planning Plan — 01 backlink-audit-blueprint-scaffold

## User Intent Snapshot

**Requested change.** Stand up the empty `backlink-portfolio-audit` blueprint and the empty `test-audit-backlink-portfolio` audit skill so every later sub-issue ([02] through [14]) has a destination to write into.

**Outcome sought.** A registered blueprint manifest entry on the `seo` workspace, a four-phase blueprint markdown file with checkpoints on preflight and review, and a standard skill folder skeleton (`SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/`) — all produced through the `meta-create-blueprint` and `meta-create-skill` meta-skills, not by hand.

**Why this matters now.** The full backlink-audit decomposition has 14 dependent sub-issues. None of them can land if the destination paths do not exist. This sub-issue is the unblocking step for the entire tree.

**Constraints and exclusions.**
- No phase wiring beyond stub handoffs. Phases will be populated by [04] through [14].
- No subroutines yet. Those are registered through `meta-update-skill-subroutines` from later sub-issues.
- No kit content yet. The patent kit is [02], the humanizer kit is [03].
- No deviation from the meta-skills. Hand-rolled blueprint or skill folders fail this sub-issue's acceptance.

**Decision trigger.** Both consultants agree the blueprint shape, the manifest entry shape, the skill folder layout, and the meta-skill invocation order. User approves before I-draft begins.

## Scope

In scope:

- Run `meta-create-blueprint` to scaffold `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` with manifest header, the four-phase shape (`backlink-preflight`, `backlink-pull`, `backlink-analysis`, `backlink-review`), checkpoints on preflight and review only, handoff stubs, and a constraints block.
- Update `.claude/workspaces/seo/manifest.yaml` (or the adjacent registry the meta-skill uses) so the new blueprint is listed alongside `technical-seo-audit`.
- Run `meta-create-skill` to scaffold `.claude/skills/test-audit-backlink-portfolio/` with the standard layout: `SKILL.md`, `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/`.
- Mirror the layout used by `test-audit-technical-seo` so the two audit skills are recognisable peers.

Out of scope:

- Any subroutine implementation.
- Any kit content (patent, data study, humanizer, disavow rules, fixtures, test corpus).
- Any phase logic beyond the four-phase stub.
- Any consumer-project edits.

## Non-goals

- Do not edit `technical-seo-audit` or its blueprint.
- Do not pre-write kit folders that later sub-issues own. Empty `kit/` is correct here.
- Do not invent a parallel manifest key or registry path.

## Deliverables

- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` with the four-phase shape, checkpoints declared, handoff stubs declared, and an empty constraints block ready to be filled in.
- `.claude/workspaces/seo/manifest.yaml` updated (or adjacent registry updated) listing the new blueprint.
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` with the same metadata header style as `test-audit-technical-seo/SKILL.md`.
- `.claude/skills/test-audit-backlink-portfolio/{kit,libraries,scripts,subroutines,docs}/` directories created (placeholder `.gitkeep` if the meta-skill needs it).

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed report).
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` (reference shape).
- `.claude/workspaces/seo/manifest.yaml` (current shape).
- `.claude/skills/test-audit-technical-seo/` (reference skill layout).
- `.claude/skills/meta-create-blueprint/`, `.claude/skills/meta-create-skill/` (meta-skill contracts).

## Inherited agreements

- Four phases: `backlink-preflight`, `backlink-pull`, `backlink-analysis`, `backlink-review`.
- Checkpoints on preflight (true) and review (true, actor: user). Pull and analysis run without checkpoints.
- Skill folder layout matches `test-audit-technical-seo`.

## Findings (initial)

- `technical-seo-audit.md` is the only existing blueprint reference. Its phase header style and handoff syntax are the de facto template until both consultants confirm an alternative.
- `manifest.yaml` is currently three lines: name, scope, default roots. Adding a blueprint registry likely means appending a new key. Confirm via `meta-create-blueprint` rather than guessing the schema.
- `meta-create-skill` is presumed to take a skill name and emit the standard folder set. If it does not handle empty subfolders gracefully, a `.gitkeep` strategy may be needed.

## Decision framing

The interesting decisions in this sub-issue are small but real:

1. Does the blueprint manifest entry live in `manifest.yaml` directly, or in an adjacent registry the meta-skill prefers? Resolve by reading `meta-create-blueprint` first.
2. Does `meta-create-skill` handle the standard six-folder layout in one invocation, or do `kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/` need follow-up creation? Resolve by reading `meta-create-skill` first.
3. Does the four-phase stub include handoff contract bodies now, or are those placeholders filled by [14]? Recommend: stubs only here, full handoffs by [14] when the validators and renderer exist to enforce them.

## Detailed checklist

**Workstream A — Read the meta-skills first.**
- [ ] Read `meta-create-blueprint/SKILL.md` end to end and capture its expected inputs.
- [ ] Read `meta-create-skill/SKILL.md` end to end and capture its expected inputs.
- [ ] Note any required frontmatter, naming, or folder conventions the meta-skills enforce.

**Workstream B — Reference the existing blueprint.**
- [ ] Read `technical-seo-audit.md` and capture: phase header style, handoff syntax, checkpoint declaration syntax, constraints block style.
- [ ] Read `test-audit-technical-seo/SKILL.md` and capture metadata header style, name pattern, description style.

**Workstream C — Create the blueprint.**
- [ ] Invoke `meta-create-blueprint` with name `backlink-portfolio-audit`, workspace `seo`, and the four-phase list.
- [ ] Verify the meta-skill registered the manifest entry and produced the markdown file.
- [ ] Hand-fill: checkpoint flags (preflight true, review true with actor user), phase handoff stubs, empty constraints block.

**Workstream D — Create the skill.**
- [ ] Invoke `meta-create-skill` with name `test-audit-backlink-portfolio`.
- [ ] Verify all six folders (`kit/`, `libraries/`, `scripts/`, `subroutines/`, `docs/` plus `SKILL.md` at root) exist.
- [ ] If the meta-skill does not create empty folders, add `.gitkeep` files so the structure is committable.

**Workstream E — Verification.**
- [ ] Confirm `manifest.yaml` (or adjacent registry) lists `backlink-portfolio-audit` alongside `technical-seo-audit`.
- [ ] Confirm `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` parses cleanly and matches the reference shape.
- [ ] Confirm the skill folder structure matches `test-audit-technical-seo` byte-for-byte at the directory-listing level.
- [ ] Confirm no subroutines, kit content, or phase implementation has been added.

## Acceptance criteria

This sub-issue lands when:

1. `.claude/workspaces/seo/manifest.yaml` (or the adjacent registry the meta-skill uses) lists `backlink-portfolio-audit`.
2. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` exists, was produced through `meta-create-blueprint`, and contains the four-phase shape with checkpoints on preflight and review only.
3. `.claude/skills/test-audit-backlink-portfolio/` exists, was produced through `meta-create-skill`, and contains the standard six-element layout.
4. No subroutines, kit content, or phase logic has been added beyond stubs.
5. No edits to `technical-seo-audit`, its blueprint, or its skill.
6. No new dependency on consumer-project files outside `.claude/`.

## Done means

A planner can `cd` into `.claude/skills/test-audit-backlink-portfolio/` and find the same six-element shape as `test-audit-technical-seo/`. A blueprint resolver can list `backlink-portfolio-audit` from the `seo` workspace manifest. Every later sub-issue has somewhere to write into. Nothing else has changed.

## Addendum log

- 2026-04-29: Imported from `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed). Initial planning brief drafted.

# Brief 2: migrate callers off the retired `targeted` route name

## 1. Goal

Plan D4. Every caller that names the retired `targeted` route on dev-build-astro or write-content moves to `route: apply-change` / `route: 'apply-change'` wording. Doc edits only.

## 2. Acceptance criteria

- `.claude/workflow/orchestrator/delegation.md` line ~31: `route: targeted` → `route: apply-change`, and the parenthetical "the `targeted` route covers focused existing-project edits" wording updated to name `apply-change` (e.g. "the `apply-change` route covers focused existing-project edits").
- `delegation.md` line ~40: same change in the "Common Delegation Mistakes" table row.
- `.claude/workflow/orchestrator/domain-routing.md` line ~31, dev-build-astro discriminator cell: rewrite "Use `targeted/apply-change` for generic focused edits and `targeted/apply-site-annotations` when a Lens site snapshot must produce closure proof" to name the routes: "Use route `apply-change` for generic focused edits and route `site-annotations` when a Lens site snapshot must produce closure proof" (equivalent wording acceptable; both route names must appear).
- `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` line ~10 and line ~41: `route: targeted` → `route: apply-change` (both phases use skill `write-content`).
- `quickref.md` line ~20 stays `route: targeted` — that phase targets `design-create-mockup`, whose `targeted` route still exists.
- `git grep -n "route: targeted\|route.*\`targeted\`" -- .claude/workflow/orchestrator/delegation.md` is empty afterward.

## 3. Read-first

- `.claude/workflow/orchestrator/delegation.md` :25-45
- `.claude/workflow/orchestrator/domain-routing.md` :25-35
- `.claude/skills/admin-design-mini-blueprint/kit/quickref.md` :1-45
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Three files, wording-only edits at the named lines:

- `delegation.md`: two spots (:31 bullet, :40 table row).
- `domain-routing.md`: one table cell (:31).
- `admin-design-mini-blueprint/kit/quickref.md`: two YAML examples (:10 `update-hero-copy`, :41 `update-service-pages`).

Interfaces: these are operator-facing docs; the route names must exist in the skill `routes:` maps after W1 (`apply-change` on write-content; `apply-change` + `site-annotations` on dev-build-astro).

## 5. Do-not

- Do not change the `route: targeted` on the `update-home-mockup` example (quickref.md :20) — `design-create-mockup` keeps its `targeted` route this leaf does not touch. Reason: out of scope; that route still resolves.
- Do not rewrite surrounding prose, examples' inputs/outputs, or other table rows — diff stays on the named lines only. Reason: minimal caller migration.
- Do not "modernize" other references to `targeted/` subroutine IDs anywhere — those are file names, not routes. If you find a line that cannot be rewritten without touching a subroutine name, return a mismatch with the line.

## 6. Ordered steps

1. Edit delegation.md :31 and :40 (criteria 1-2).
2. Edit domain-routing.md :31 cell (criterion 3).
3. Edit quickref.md :10 and :41 (criterion 4).
4. Run the changed-tests command; paste results.

Advisory size: 3 files, under 12 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when all criteria hold and the command exits 0. Commit one commit on your worktree HEAD with message `apply-change-routes: migrate callers to apply-change route name`, return the commit ID, and fill the report lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

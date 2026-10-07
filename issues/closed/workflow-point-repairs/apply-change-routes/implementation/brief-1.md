# Brief 1: retire the `targeted` route key in three skill route maps

## 1. Goal

Plan D1. Route key `apply-change` replaces the `targeted` route key in the three skills that carried a mixed `targeted` bundle; subroutine IDs and subroutine files keep their `targeted/` partition prefix unchanged. The union validator is not touched.

## 2. Acceptance criteria

- `.claude/skills/design-create-compositions/SKILL.md`: the `targeted:` route entry (currently `targeted: [targeted/apply-change, targeted/missing-slots]` at routes ~:88-90) becomes `apply-change: [targeted/apply-change]`. The `missing-slots` subroutine leaves the routes map entirely; it stays reachable through `design-compose-batch`'s `repairs:` map.
- `.claude/skills/write-content/SKILL.md`: line ~203 `targeted: [targeted/apply-change, targeted/missing-sections, targeted/violations]` becomes `apply-change: [targeted/apply-change]`.
- `.claude/skills/dev-build-astro/SKILL.md`: the `targeted:` block at ~:293-296 (`- targeted/apply-change`, `- targeted/missing-fields`, `- targeted/failing-checks`) is deleted. The `apply-change: [targeted/apply-change]` route at ~:291-292 stays. `site-annotations` and every other route untouched.
- No other edit in these files: the `targeted/*` rows in the subroutines tables, `context_loading.targets.subroutines` keys, and prose mentioning `targeted/apply-change` as a subroutine ID all stay.
- `git grep -nE "^\s+targeted:" .claude/skills/design-create-compositions/SKILL.md .claude/skills/write-content/SKILL.md .claude/skills/dev-build-astro/SKILL.md` is empty afterward.

## 3. Read-first

- `.claude/skills/design-create-compositions/SKILL.md` routes block ~:78-91
- `.claude/skills/write-content/SKILL.md` routes block ~:199-204
- `.claude/skills/dev-build-astro/SKILL.md` routes block ~:250-301
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: `dev-build-astro`'s existing `apply-change:` entry (key matching one subroutine).

## 4. Change list and interfaces

Three files, frontmatter `routes:` maps only:

- `design-create-compositions/SKILL.md`: rename key, drop `targeted/missing-slots` from the list.
- `write-content/SKILL.md`: rename key, drop `targeted/missing-sections` and `targeted/violations` from the list.
- `dev-build-astro/SKILL.md`: delete the 4-line `targeted:` block.

Interfaces: `inject-context.ts` resolves `route:` keys to entry lists; unknown route → non-zero exit naming the route. `validate-handoff-schema` emits `phase-route-unknown` for `route: "targeted"`. Subroutine inputs manifests (each `subroutines/targeted/*.md` frontmatter) drive per-route required-input union — unchanged.

## 5. Do-not

- Do not rename or delete `subroutines/targeted/` files or their `name: targeted/…` frontmatter — the `targeted/` partition prefix stays; only the `targeted` route key retires. No exception.
- Do not touch `context_loading.targets.subroutines` keys (they are subroutine IDs, not routes).
- Do not touch `design-create-mockup`, `arch-*`, `design-create-components`, `design-create-design-system`, `write-draft-landing-copy` route maps — their single-entry `targeted:` routes are out of scope.
- Do not change subroutine table rows or prose; if a prose line implies the `targeted` route name must be called, return a mismatch instead of editing it.
- Reason for each: the brief retires only the mixed bundle route in these three skills; everything else keeps working identically.

## 6. Ordered steps

1. Edit `design-create-compositions/SKILL.md` routes → `apply-change: [targeted/apply-change]` (criterion 1).
2. Edit `write-content/SKILL.md` route line (criterion 2).
3. Delete the `targeted:` block in `dev-build-astro/SKILL.md` (criterion 3).
4. Run the changed-tests command; paste results.

Advisory size: 3 files, under 15 turns.

## 7. Commands

`: "09f8b8047c826a5cc98d1d02b925427b3afcc062 is required" && bun run hooks:parity && bun run contracts:verify` — set AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 first (i.e. `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`).

## 8. Done-when, evidence and report

Done when the four acceptance criteria hold and the command exits 0. Commit one commit on your worktree HEAD with message `apply-change-routes: replace targeted route key with apply-change in three skills`, return the commit ID, and fill the report lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief 2 — dev-build-astro route split + offer-reservation subroutine repair (plan D1, D3, D5 part 1)

## 1. Goal

Split `data-extraction-prep` into plain + `offer-data-extraction-prep` routes in `dev-build-astro/SKILL.md`, and repair `subroutines/prep/offer-reservation.md` so frontmatter, body and `scripts/reserve-offer.ts` agree. Implements plan decisions D1, D3 and the skill-side of D5.

## 2. Acceptance criteria

1. `SKILL.md` routes map: `data-extraction-prep` is the current list minus `prep/offer-reservation` (7 entries); new key `offer-data-extraction-prep` is the full 8-entry list with `prep/offer-reservation` in its current position (between `phases/content-collections` and `prep/shared-data-prepass`). No other route changes.
2. `offer-reservation.md` frontmatter: `inputs.required` is exactly `workspace` (string), `offer_slug` (string), `output_path` (path with `path_class: workspace-artifact-root`), `form_intake_path` (path), `variants` (array). No `slug` key remains anywhere in the file; `optional` holds none of the five.
3. `offer-reservation.md` body: the input table names `offer_slug` (not `slug`); the "no slug → end this entry and log it" early-exit is removed (the route guarantees a bound offer); the invocation sentence names route `offer-data-extraction-prep` (not `data-extraction-prep`) after `phases/environment-check` and before `prep/shared-data-prepass`; the Process section spells out the exact `bun scripts/reserve-offer.ts` call mapping: `--workspace-root /.spec/workspaces/<workspace>` (resolved repo-relative dir from the `workspace` name), `--slug <offer_slug>`, `--variants` as a comma-joined list from `variants`, `--intake <form_intake_path>` (resolved path), `--project-root <output_path>` (resolved path). Match `parseArgs` in `scripts/reserve-offer.ts` (:163-179) — all five flags are required there.
4. `kit/ownership-record.md` (:31): `prep/offer-reservation` row's owner column names the offer route (`development-data-extraction-prep` → the offer variant; state the new route name plainly, e.g. `development-data-extraction-prep (offer route)` or `offer-data-extraction-prep` — match the column's existing style of naming the phase) and the "no slug → self-end" evidence cell is updated to reflect the bound-only contract.
5. `SKILL.md` catalog row for `prep/offer-reservation` (:366): key inputs read `workspace, offer_slug, output_path, form_intake_path, variants`; "use when" still describes join-mode (a bound `offer_slug` on the offer route).
6. `bun run contracts:verify` passes over these files (run it — it's the changed-check anyway).
7. Grep: `git grep -n 'slug' -- .claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` shows only `offer_slug` or `formsKeyEnvFor`/`FORM_ACCESS_KEY` occurrences; `git grep -n 'data-extraction-prep' .claude/skills/dev-build-astro/` shows offer-reservation no longer claims the plain route.

## 3. Read-first list

- `.claude/skills/dev-build-astro/SKILL.md` — frontmatter routes (:255-301) and catalog table (:330-370)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — whole file
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — `parseArgs` (:163-179), `ReserveOfferInput`, `formsKeyEnvFor`
- `.claude/skills/dev-build-astro/kit/ownership-record.md` — header (:1-5) and row :31
- A sibling subroutine for frontmatter style: `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own (all under `.claude/skills/dev-build-astro/`):
- `SKILL.md` — routes map + catalog row
- `subroutines/prep/offer-reservation.md` — frontmatter + body
- `kit/ownership-record.md` — one row

Interfaces consumed unchanged: `reserveOffer(ReserveOfferInput)` and `parseArgs` in `scripts/reserve-offer.ts`; `loadSubroutineInputs` reads your frontmatter `inputs:` block verbatim; `resolveEffectiveInputManifest` flat-maps them onto the route's effective manifest — required keys here become `Missing required input: <key>` on `offer-data-extraction-prep` handoffs and (critically) no longer pollute `data-extraction-prep`.

## 5. Do-not

- Do not edit `scripts/reserve-offer.ts`, its fixtures, or `test/offer-reservation/*` — the script contract is correct; only the doc/manifest drifted. Reason: locked design. Exception: a revised brief.
- Do not touch any other route's entries or other subroutine docs (e.g. `phases/setup`, `tailwind-setup` still legitimately name `data-extraction-prep` for their own position). Reason: they are accurate for the plain route which keeps them. Exception: a line that is actually wrong after the split — report it, don't fix silently.
- Do not rename the route, reorder entries, or add entries. Reason: the operator-locked design pins the name `offer-data-extraction-prep` and the list. Exception: none.
- Do not leave `slug` as a manifest or table key: the handoff binding materializes as `inputs.offer_slug`, so a `slug` key would never resolve. Reason: handoff-resolver project_binding writes `offer_slug` only. Exception: none.
- If a constraint here conflicts with the code, return a mismatch with evidence instead of improvising. Exception: a revised brief authorizes it.

Reasons and exceptions restated: script contract locked, other routes/routes-map untouched, route name and order locked, key name follows the binding mechanism; deviations need a revised brief.

## 6. Ordered steps

1. Read the read-first files.
2. Edit `offer-reservation.md` frontmatter + body (criteria 2-3).
3. Edit `SKILL.md` routes map + catalog row (criteria 1, 5).
4. Edit `kit/ownership-record.md` row (criterion 4).
5. Run `bun run contracts:verify` and the greps (criteria 6-7); run `bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` to confirm the script fixtures still pass.

Advisory size: ~3 files, under 15 turns.

## 7. Commands

```bash
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
```

Plus targeted: `bun .claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts`

## 8. Done-when, evidence and report

Done when routes are split, the subroutine agrees with the script contract, contracts:verify exits 0, and the greps are clean. Commit only your files on this worktree's HEAD; no `Test-Change:` trailer needed (no `.claude/hooks/tests` or `src/test-files.ts`-matched file touched — verify with `git diff --name-only`). Report the commit SHA and any red cases you expect in the sibling unit's file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

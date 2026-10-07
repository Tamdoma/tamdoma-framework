# Brief 4 — blueprint caller + caller grep (plan D4, D5 part 2)

## 1. Goal

Repoint `advertising-landing-page.md`'s `development-data-extraction-prep` phase to `offer-data-extraction-prep`, and audit every `.claude/` caller so none sends a bound offer to the plain route. Implements plan D4 and the caller side of D5.

## 2. Acceptance criteria

1. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` phase `development-data-extraction-prep` (~:99-103) declares `route: offer-data-extraction-prep`. Only that `route:` value changes on the phase; `name`, `skill`, `checkpoint`, `scope` stay.
2. `git grep -n 'route: data-extraction-prep' -- .claude/` shows only non-offer callers: the website blueprints (local-business, ecommerce, national-brand), the `_template.md` phase example, and test fixtures/tests that exercise the plain route. Every hit is listed in your report with a one-line verdict (non-offer caller / fixture / test).
3. `git grep -rn 'offer_slug' -- .claude/workspaces/ .claude/skills/ .claude/workflow/` confirms no second blueprint or orchestrator path binds `offer_slug` into a `data-extraction-prep` phase — `advertising-landing-page.md` is the only `project_binding: offer_slug` blueprint (verify: `grep -l 'project_binding' .claude/workspaces/*/blueprints/*.md`).
4. Any other doc line found stale by the split (e.g., a doc claiming `prep/offer-reservation` runs on `data-extraction-prep`) is either fixed in this unit when it lives in `.claude/workspaces/` or reported back as a finding when it lives elsewhere. Known already-covered files (SKILL.md catalog, ownership-record, offer-reservation.md) belong to the sibling unit — do not touch them.
5. `bun run contracts:verify` exits 0.

## 3. Read-first list

- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — frontmatter (:1-15), target phase (:99-103), `project_binding` (:12)
- `.claude/workspaces/global/blueprints/_template.md` (:72-110) — template mentions of the plain route
- `.claude/skills/dev-build-astro/SKILL.md` — routes map (:255-275) for the new route name
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- Owns: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; optionally other `.claude/workspaces/**` files per criterion 4.
- The offer route `offer-data-extraction-prep` already exists in `dev-build-astro`'s routes map on this worktree's HEAD (wave 1 landed it).

## 5. Do-not

- Do not change any other phase's route in the blueprint, and do not touch the website blueprints — they are non-offer callers by design. Reason: locked design pins only ALP's repoint. Exception: a revised brief.
- Do not edit files outside `.claude/workspaces/` — SKILL.md, hooks, tests belong to sibling units. Reason: disjoint ownership. Exception: none.
- Do not add `inputs:` entries for `form_intake_path`/`variants` to the phase. Reason: the design's "missing one fact is refused" criterion requires the validator to refuse them; if a real resolver path produces them (check `skill-dependencies.yaml` — `variants`/`form_intake_path` are not registered there), report it rather than wiring something the plan didn't name. Exception: a revised brief.
- Return a mismatch if the ALP phase shape differs from :99-103. Exception: a revised brief.

Reasons and exceptions restated: one route value changes, scope stays inside `.claude/workspaces/`, missing-fact refusals are a feature not a gap; deviations need a revised brief.

## 6. Ordered steps

1. Read the read-first files.
2. Flip the `route:` value on `development-data-extraction-prep` in `advertising-landing-page.md` (criterion 1).
3. Run the three greps (criteria 2-3), record hits and verdicts.
4. Fix `.claude/workspaces/**` stale lines if any (criterion 4); report everything else.
5. Run `bun run contracts:verify` (criterion 5).

Advisory size: 1-3 files, under 10 turns.

## 7. Commands

```bash
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when ALP names the offer route, the grep audit is recorded, and contracts:verify is clean. Commit your file(s) on this worktree's HEAD (no `Test-Change:` trailer — verify with `git diff --name-only`). Report the commit SHA, the full grep verdict list, and any stale doc lines found outside `.claude/workspaces/`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Report scope C

## Q1 · Who owns #85?

Facts: no anonymizer chart exists yet (`issues/chart/` has none; #85 is only `issues/seeds/85-dev-anonymize-dom-fails-or-silently.md`). The shapes rule (`shapes.md:162`): one completion owner per report, every leaf beneath it carries its identity in `sources`, and one identity is never spread across unrelated owners. So a leaf here cannot list #85 while an anonymizer owner also does.

- O1 (recommended): split the report. File one new GitHub issue for the three hook items (via `seed-issue`, body pointing at #85), and this chart's leaf lists #67, #71 and the new issue in `sources`. #85 stays whole for the anonymizer chart, which closes it when items 1-5 land. Why: each owner's identity matches its work exactly, nothing has to be remembered across charts, and #85 does not close with four fifths of it undone. Cost: one issue. Pitfall: the split is an operator step before handoff, since filing on GitHub is outward-facing.
- O2: the anonymizer chart owns #85. This chart's leaf fixes the hook items with #85 in intake provenance only, not in `sources`. Pitfall: the owner does not exist yet, so a note has to survive until that chart is drawn, and the hook fix is invisible to #85's closure trail.
- O3: this chart owns #85. Pitfall: #85 would close on the hook items while the anonymizer defects, the bulk of the report, are still open, or stay open with a foreign owner. Rejected.

## Q2 · `logs/dev/`

- O1 (recommended): off route, no action. The validator is right (`validate-spec-path.ts:288,616-622`), `development` stays canonical, and no origin skill or doc writes `logs/dev/` (`git grep logs/dev/` over `.claude/skills`, `.claude/workflow`, README: no hit). The producer is a consumer-side handoff, which this repo does not own. Record it in the intake as a non-defect.
- O2: fix the producer inside this chart (B). Pitfall: there is nothing in this repo to fix, so the leaf would have no owned surface and no done-criterion that a test can hold.
- O3: alias `dev` → `development` in the logs lane. Pitfall: two spellings for one lane, and every path consumer needs the alias. Rejected.

Sources: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md:162,166`; origin/main d0e9191a4 `validate-spec-path.ts`; `issues/chart/` and `issues/seeds/` listing on 2026-09-27.

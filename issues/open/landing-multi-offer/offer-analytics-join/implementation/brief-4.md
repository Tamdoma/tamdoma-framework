# Brief 4: offer rule mapping docs (C1)

## 1. Goal

State the offer rule once in each model-read mapping doc, citing the landed rules module.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` states: with `offer_slug` bound, every non-shared resource name ends with ` - <offer_slug>`, every non-shared trigger carries a `{{Page Path}}` matches-regex condition `^/<offer_slug>(/|$)`, every offer event tag carries parameters `offer_slug` and `variant`, each resource carries `scope: shared` or `scope: offer`, and the shared base is exactly the landed `SHARED_RESOURCE_NAMES`. The rule cites `scripts/gtm-import-rules.js` as its single source.
2. `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` states the same rule with the same cite (short section; no duplicated long prose beyond what the doc needs to be self-contained for its step).
3. Shared names in both docs match the landed `SHARED_RESOURCE_NAMES` verbatim (read them from the worktree; do not guess).

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D1, D3, steps 6-7)
- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js` (landed U1: read `SHARED_RESOURCE_NAMES`, `OFFER_NAME_SUFFIX`, `offerPathRegex`)
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` (baseline trigger/tag sections)
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` (mapping invocation step)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `goal-to-gtm.md`: one offer-rule section.
- `generate-desired-state.md`: one offer-rule section.
- Chunks that must land first: U1 (rules module with fixed `SHARED_RESOURCE_NAMES`). Paths owned this wave: the two docs.

## 5. Do-not, reasons and exceptions

- Do not restate the rule a third time anywhere; exception: none.
- Do not change code, fixtures, or other docs; exception: none.
- Do not paraphrase the shared names; copy verbatim from the module; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: two sections only, verbatim names, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Read landed `SHARED_RESOURCE_NAMES` + helpers (criterion 3 ground).
2. Write the `goal-to-gtm.md` section (criterion 1).
3. Write the `generate-desired-state.md` section (criterion 2).
4. Grep-verify: rule cite present in both, names verbatim, no other doc touched.
5. Run section 7 command.

Advisory size: about 2 files, under 8 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted grep + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

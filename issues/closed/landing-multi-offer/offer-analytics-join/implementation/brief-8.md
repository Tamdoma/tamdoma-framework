# Brief 8: consent accept marker (C9)

## 1. Goal

Implement plan D7: the `data-consent-accept` contract for `simple_banner` in the consent lifecycle doc and verifier.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` adds to the `simple_banner` contract that the accept control carries `data-consent-accept`.
2. `scripts/verify-consent-lifecycle.js` fails a `simple_banner` page without that marker (new `CONSENT_*` finding naming the marker).
3. Its self-test gains that failing fixture while its existing `simple_banner` pass fixtures gain the marker; `verify-consent-lifecycle.js --self-test` passes.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D7, step 12)
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (Dispatch Mode Closure, `simple_banner` row ~l.167)
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (simple_banner block ~l.243, self-test ~l.289)
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/simple_banner-denied-pass/` (fixture shape to copy)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `consent-lifecycle.md`: one contract line in the `simple_banner` row/section.
- `verify-consent-lifecycle.js`: marker check in the `simple_banner` branch + self-test case entry.
- `fixtures/consent-lifecycle/`: marker added to existing `simple_banner` pass fixtures; one new `simple_banner-*-fail` fixture lacking the marker.
- Chunks that must land first: none. Paths owned this wave: the three above.

## 5. Do-not, reasons and exceptions

- Do not change `none`/`external_cmp` behavior; exception: none.
- Do not touch the tracking checker (U9 consumes this marker); exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: simple_banner only, no checker edits, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. Doc contract line (criterion 1).
2. New failing fixture first; show red (passes today, must fail) — fail-first evidence (criterion 2).
3. Verifier marker check; fixture goes green-meaning-fails-correctly, i.e. self-test case expects exit 1.
4. Add marker to existing pass fixtures; full self-test green (criterion 3).
5. Run section 7 command.

Advisory size: about 3 files, under 12 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold with pasted self-test + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

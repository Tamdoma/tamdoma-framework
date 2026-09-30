# Brief 2: gtm-import verifier offer checks (C3)

## 1. Goal

Implement plan D8 (verifier half) and N4: offer rule checks on written import files in `verify-gtm-import.js`, plus `offer-import` branch acceptance.

## 2. Numbered acceptance criteria

1. `verify-gtm-import.js` checks the offer rules on a written import file through `gtm-import-rules.js` (landed U1: name suffix, path-regex condition on offer triggers, `offer_slug`+`variant` params on offer event tags): violations fail with codes naming the resource.
2. Its self-test gains fixtures from criterion 2 as gate cases under `scripts/fixtures/offer-import/` with prefix `gate-*` (offer trigger without path condition fails, offer resource without suffix fails, drifted shared resource fails, clean offer import passes).
3. `decision: "offer-import"` in `analytics-apply-branch.json` is accepted (no longer `GTM_IMPORT_BRANCH_INVALID`); the offer rule checks of criterion 1 run for it. `declined`/`apply-elected`/`ga4-direct` behavior unchanged; all pre-existing self-test cases still pass.
4. U1's `serialize-*` runner wiring still passes.

## 3. Read-first list

- `issues/open/landing-multi-offer/offer-analytics-join/plan.md` (D1, D8, N1, N2, N4)
- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js` (landed U1 exports)
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (`resolveApplicability`, `validateFidelity`, self-test)
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/serialize-*` (landed U1 fixture shapes to mirror)
- `implement-issue` skill folder `ponytail.md`

## 4. Change list and needed interfaces

- `scripts/verify-gtm-import.js`: offer-check validators + branch acceptance + self-test cases. Slug source: branch artifact `offer_slug` (N1); fall back to desired-state `project_slug` when absent.
- `scripts/fixtures/offer-import/gate-*`: one dir per case in criterion 2.
- Chunks that must land first: U1 (rules module, serializer, `serialize-*` fixtures + runner). Paths owned this wave: the two above.

## 5. Do-not, reasons and exceptions

- Do not change the serializer or rules module (landed); exception: none — mismatch with evidence if they block you.
- Do not touch `verify-analytics-apply.js` (U5); exception: none.
- Do not weaken any existing gate case; exception: none.
- Do not change scope or interfaces on conflict; return a mismatch with evidence instead. Exception: a revised brief from A authorizing the change.
- Restated: verifier-only edits, no landed-file changes, no weakening, mismatch-not-drift unless A revises.

## 6. Ordered steps

1. `gate-*` fixtures first; show red (clean offer import passes today without checks is fine — show the fail-cases passing today, i.e. undetected).
2. Branch acceptance for `offer-import` (criterion 3).
3. Offer-check validators via the rules module (criterion 1); fail-cases now fail naming the resource.
4. Self-test wiring; full self-test green (criteria 2, 4).
5. Run section 7 command.

Advisory size: about 2 files plus fixtures, under 14 turns.

## 7. Commands

```bash
export AKROGON_BASE=73a9111abcc9bb23309232d33373bb1632b6281f
node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree before tests.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted self-test + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

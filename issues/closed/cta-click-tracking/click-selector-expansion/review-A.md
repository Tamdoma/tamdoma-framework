# Review A: click-selector-expansion

- Base reviewed: `d476a2acf` (origin/main at implement refresh)
- Head reviewed: `6221d26dd`
- Diff scope: new `click-selector.js`, transform in `serialize-gtm-import.js` (both build paths), `validateClickTriggerSelectors` in `verify-gtm-import.js`, regenerated `structural-pass` import fixture, two mapping docs, new criterion test file + one Test-Change trailer commit.

## Verification evidence

- `check gtm-selftest: 0` — `implementation/check-gtm-selftest-1792919399061-586598.log` (whole fixture self-test incl. serializer determinism byte-compare, offer serializer/gate fixtures: all green on the reviewed head).
- `check click-selector: 0` — `implementation/check-click-selector-1792919324475-520181.log` (10/10 criterion proofs green; red-first run on `7a86d2be8` recorded at `check-click-selector-1792919217839-488219.log`).
- `akrogon verify` green on `d4d74e2a` — `implementation/check-cheap-1792919361241-520727.log`.
- `git status` clean.

## Judgment

- Criteria 1–5 all have live, passing proof on the reviewed head; drift-negative cases (`MISMATCH` on raw and on different selector) run in-test.
- Design exclusions honored: `execute-api-sequence.md` untouched, no new dependency (parser already installed at 7.1.1), `verify-offer-tracking.ts`/`verify-analytics-apply.js`/`prepare-offer-import.js`/`verify-offer-import.js` correctly left alone per D7's reader classing.
- Expansion semantics verified against real parser behavior (v7.1.1): `a,`/`a,b,` rejected via `root.trailingComma`, interior/leading empties via empty node check, `a >` via trailing combinator, `a[` via caught throw; partner-skip rule makes the emitted form idempotent.
- Shared-trigger retention path checked: transformed desired triggers feed `partitionOfferResources`, so a shared trigger previously serialized (expanded `arg1`, flags `false`) compares equal; a shared linkClick on a pre-change before-export now reports `SHARED_BASE_DRIFT` — intended semantics (before export must match live), not a defect.
- Docs: the only changed-behavior docs are the two templates, updated exactly as criterion 5 names; no other page documents these flags or selector text (searched).

## Nits

- N1. `linkClick` flag drift intent→import is not compared by the verifier (only `arg1` equality); criterion 3 is enforced at serialization, and no user-facing path mutates the import between serialization and verify. Would promote if a real drifted `waitForTags`/`checkValidation` is shown reachable.
- N2. Rare selector `a *, a` expands to `a *, a, a * *` (a partner listed before its root is not counted as partnering). Semantically correct for the goal; not the idempotent form the serializer emits. Deferred: no authored selector produces this ordering today.

## Verdict

`ready`

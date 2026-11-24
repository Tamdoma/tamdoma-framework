# Implementation report: thin-state-in-capture

Pass: implement, slot A, delegated (config `implement: subagents`; plan wave 1 = 3 units, disjoint paths, no shared test resource).

Base: `c22ca5805e994a3355b53950187d9ad7534c0d7b` (origin/main, unchanged through both refreshes — fetch+rebase returned "up to date" at pass start and at implement end).
Head: `86cbc37b12` on `thin-state-in-capture`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs` — `EXPR_STRUCTURE` emits `state` on each `sections[]` entry only for a non-empty `data-state` (plan D1; brief criterion 1). Commit `9d0513db0e` (worker u1).
- `.claude/skills/_shared/libraries/page-measure.d.mts` — `LightMeasurement.structure_signature.sections[]` gains `state?: string` (plan D2). Same commit.
- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` — `minimalCover`'s `namesOf` keys on `section` or `section\nstate` (plan D3; brief criteria 2–3); header + `minimalCover` comment reworded to (section, declared state) pairs (D5). Commit `86cbc37b12` (worker u2).
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — header wording to (section name, declared state) pairs (D5). Same commit.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` — `routes[]` description reworded (D5). Commit `e509947aab` (worker u3).
- Tests (planned, committed before product code at `3b12262d9d`): `site-capture-by-unit.test.ts` +3 cases, `site-capture-reuse.test.ts` +1 case. No test edits during implement.

## Worker returns

- U1 `b3f734e1e` → cherry-picked `9d0513db0e`: emit+type done; its check stayed red alone because the acceptance test also asserts U2's selection outcome (`/sb` unselectable under name-only keys) — mismatch M1 as planned composition; green when U2 landed. Diagnostic `check u1-measured-signature-u2diag: 0`.
- U2 `a66182d985718433c183a1f5b8013696072c5ce4` → cherry-picked `86cbc37b12`: `check u2-union-keys: 0`, `check u2-demote: 0`.
- U3 `a41bddfab16e780c2bd924c5a68aba03189728c5` → cherry-picked `e509947aab`: doc line only.
- Worker worktrees removed after picks.

## Criterion proofs (committed head `86cbc37b12`)

- Criterion 1+2 (measured signature; union cover): `bun test --isolate ./.claude/skills/test-verify/test/site-capture-by-unit.test.ts` — 12 pass / 0 fail, incl. "the measured signature" (state recorded; absent/empty → no key), "union keys" (both members looked at; no-attribute arm = pre-leaf set), "demotes the prior member". `check thin-state-by-unit-full: 0` — `implementation/check-thin-state-by-unit-full-1795428594560-2340695.log` (60 s wall).
- Criterion 3 (carry): `bun test --isolate ./.claude/skills/test-verify/test/site-capture-reuse.test.ts` — 9 pass / 0 fail, incl. the data-state-only carry flip. `check thin-state-reuse-full: 0` — `implementation/check-thin-state-reuse-full-1795428609536-2605693.log` (10 s wall). Plan verification: `check skills-typecheck: 0` — `implementation/check-skills-typecheck-1795428618314-2665936.log`.
- Configured checks: `akrogon verify` leaf `86cbc37b12c6714c865d8aa663796af80da688dd`: **green** — `verify cheap: 0`, `implementation/check-cheap-1795428655322-2740297.log` (few minutes wall).

## Kept runs (planning pass, this leaf's earlier red/green)

- `check thin-state-crit12-base-red: 1` — `check-thin-state-crit12-base-red-1795428208714-1370708.log` (base red for the missing union/emit behavior).
- `check thin-state-emit-break: 1` — `check-thin-state-emit-break-1795428219943-1394551.log` (deliberate `data-section`→`state` break, reverted).
- `check thin-state-crit3-carry-base: 0` — `check-thin-state-crit3-carry-base-1795428210622-1388157.log` (criterion 3 carry already green at base; kept as regression).

## Known limitations / unverified criteria

- None known. All three done-criteria green on the committed head; no `merge_checks` run (land-run owned); no credentials, grants or paid launches used; no refresh moved the branch (base stayed `c22ca5805e`, head advanced only through the wave commits).
- Deviation note for review: worker protocol asks for the changed-tests command after each cherry-pick; the three picks land as one wave and the resolved changed-tests ran once on the composed head (`thin-state-by-unit-full`/`thin-state-reuse-full`), since U1's acceptance test is green only after U2 lands (the M1 mismatch above).

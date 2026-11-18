# Implementation report — accepted-residue-close (seed #680)

Base: `08e322db25` (origin/main at final refresh). Committed head: `fe8ff5b40d`.
Branch: `accepted-residue-close` — 5 commits over base:

1. `a4ab09d941` test: criterion proofs (red at planning, carried `Test-Change:` trailers).
2. `87d6bcdacd` fix (U1): `skill-completion.ts` — `residueExcused` per D1.
3. `b69b7394fb` feat (U2): `record-residue-acceptance.ts` — `recheck_command` per D2.
4. `2994375e1a` docs (U3): the three agreement surfaces per D3.
5. `fe8ff5b40d` test repair: doc-test header regex + `advance-phase.ts` shebang restored.

## Refreshes

- Start of pass: `9ed11cb185` → `5dd899868d` (5 upstream commits, none touching leaf
  surfaces; test commit replayed clean).
- Post-wave: `5dd899868d` → `08e322db25` (1 upstream commit — page-map work, leaf surfaces
  untouched; proofs rerun on new head, all green).

## Changed files and reasons

- `.claude/hooks/posttool/skill-completion.ts` (+25/−3) — D1: `residueExcused` set after
  `recordLeftoverProblems` when the failure is `LOG_RESIDUE` and every coverage obligation
  maps to a live (non-retired) `leftover` problem attributed to this attempt
  (`dispatch === window_key`, normalized `location === logPath`) with
  `residueDisposition` accepted+current; the excuse drops the evidence from
  `gateSkipReason`/`failureEvidence` and bypasses only the `LOG_RESIDUE` result arm.
  `gateExcused` untouched — a fresh unaccepted gate finding still blocks (C3).
- `.claude/workflow/scripts/record-residue-acceptance.ts` (+29/−3) — D2: `recheck_command`
  field; selector form (`--session/--window/--opened_at`) when every recorded problem
  names one live dispatch, bare `--step <phase>` for a shared non-direct phase, `null`
  otherwise; header comment names the field.
- `.claude/workflow/scripts/advance-phase.ts` header (+4) — D3: bare `--from` scope and
  the recheck close; shebang preserved (see U3 note).
- `.claude/workflow/orchestrator/residue-triage.md`, `invoke-contract.md` — D3.
- `.claude/workflow/scripts/residue-close-docs.test.ts` — A's cited correction of one
  wrong expectation: the `/**` header follows the `#!` line; original regex anchored at
  offset 0. Own commit with `Test-Change:` trailer; commit also restores the shebang U3
  removed to satisfy that wrong regex.

## Worker returns (folded)

- U1 `331f4cf09b` → cherry-picked as `87d6bcdacd`. Reported 35/36 on its worktree; the one
  red was `recheck_command` being U2's field (mismatch flagged, correctly not fixed).
  Verified end-to-end with U2's spec scratch-applied. Full return: `implementation/return-u1.md`.
- U2 `4cfa98d772` → `b69b7394fb`. 11/11 green in isolation. Return: `implementation/return-u2.md`.
- U3 `bff9523525` → `2994375e1a`. 6/6 doc tests green, but removed the `advance-phase.ts`
  shebang — a scope error caused by A's wrong test regex. A repaired: shebang restored,
  regex fixed to `^(#!.*\n)?\/\*\*/`, committed as `fe8ff5b40d` with the `Test-Change:`
  citation. Return: `implementation/return-u3.md`.

## Grants / count lines

- No `grants[]` rows name this leaf; no paid or live external calls were made.
- Worker subagent launches: 3 (U1, U2, U3), devin/swe-2-max high — lifecycle workers,
  not grant-bound paid operations. Transcripts:
  `~/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-accepted-residue-close-u{1,2,3}--/`.

## Proofs (all on head `fe8ff5b40d` after final refresh)

- C1–C3 `akrogon run-check --name final-crit1-3 -- bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts`
  → `check final-crit1-3: 0 implementation/check-final-crit1-3-1794995304731-237809.log`
  36 pass 0 fail. Accepted residue closes: gates run, `tokens.yaml` promoted to the shared
  root, step commit, `promote → finish`, PARTIAL log bytes unchanged, unrun-check problem
  cleared. Blocking preserved for unaccepted, stale, FAILED, missing artifact, failing gate.
- D2 `akrogon run-check --name final-crit2-4 -- bun test --isolate
  ./.claude/workflow/scripts/check-residue-acceptance.test.ts ./.claude/workflow/scripts/residue-close-docs.test.ts`
  → `check final-crit2-4: 0 implementation/check-final-crit2-4-1794995299407-237808.log`
  17 pass 0 fail (11 CLI + 6 doc).
- `akrogon run-check --name impl-baseline-residue -- bun test --isolate
  residue-triage.test.ts phase-aware-residue.test.ts residue-verdicts.test.ts`
  → `check impl-baseline-residue: 0` 47 pass 0 fail (run pre-final-refresh on the same
  code; the refresh base touched none of the inputs — recorded as green, still valid).
- `akrogon run-check --name final-typecheck -- bun run hooks:typecheck`
  → `check final-typecheck: 0`.
- `akrogon verify` on `fe8ff5b40d` → `verify leaf fe8ff5b40d4a0d1c60d54b46ad203859523bf25e: green`
  (checks.cheap = bun install + own-modules guard + framework:verify:cheap, fresh checkout).

## Commands sized minutes/hours/unknown — wall time

- `akrogon verify`: ~2–4 min (multi-step cheap suite; seconds-tier by the plan's sizing,
  recorded anyway: the receipt log is under implementation/verify-*).

## Known limitations / unverified criteria

- None. All four done-criteria proven green on the committed head.
- Carried note: `residueExcused` also requires `problem.retired_at === undefined` — a
  leftover retired by a newer gate run cannot satisfy the excuse (stricter than the
  letter of D1, consistent with "live leftover problem").

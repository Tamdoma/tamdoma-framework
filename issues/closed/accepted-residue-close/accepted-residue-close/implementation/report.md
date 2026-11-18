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

## check.fix pass (2026-11-18)

Reviewed base `08e322db25`, reviewed head `fe8ff5b40d`; repair diff reviewed against the
handed-off head `a35244bf58` (rebase onto `d5f0d61912`, one upstream commit touching no
leaf surface) plus my repair commit `1fe40e46b5`. Handed-off base `d5f0d61912`,
handed-off head `1fe40e46b5`.

B's check.repair repaired A-F1 (`1c1788a044`, repro `4076c21816`) and B-F1 (`a35244bf58`,
repro `8791b55170`) before the handoff; their reds/greens are recorded in review-B.md.
A repaired the two `Handed to A` items:

### B-F2 — criterion 1 step-commit case (repaired in `1fe40e46b5`)

New case in `promotion-recheck.test.ts`: "the accepted-residue close commits the step
when a declared output is commit-eligible" — handoff gains
`work.items: [{ unit_id: 'unit-a', output_path: 'site/output/' }]` and the seeded record
gains the admission baseline `roots: ['site/output']`, so `freezeStepOutputs` classifies
the new `site/output/pack.json` as a commit candidate. Asserts the close creates a commit
(`rev-parse HEAD` changes), its subject names `promote`, `git show HEAD:site/output/pack.json`
returns the worker output bytes, and the phase still advances.
- Green on head: `check bf2-commit-case: 0 implementation/check-bf2-commit-case-1794996265111-768599.log`.
- Disabled-commit red (temporary fixture line writing `git-config.yaml` with
  `enabled: false`, reverted after the run): `check bf2-commit-disabled-red: 1
  implementation/check-bf2-commit-disabled-red-1794996270884-771036.log` — "the close
  created a step commit" fails, proving the case observes a real commit.
- Full file after revert: `check bf2-full-file: 0 implementation/check-bf2-full-file-1794996282266-772573.log` (39 pass).

### B-F3 — criterion-4 prose correction (repaired in `1fe40e46b5`)

`residue-close-docs.test.ts` no longer asserts the authored-English phrases
`route-bound verification gates` / `shared promotion`; it keeps the literal command
references `recheck-completion.ts` and `advance-phase.ts --from` per check-issue's
literal-only rule. plan.md's C4 proof text records the corrected reading (the semantic
statement is judged by the reviewing seat against the code). Correction record under the
proof-command rule: old observation = three phrase assertions per surface; new = two
literal-command assertions per surface; equivalence guard — every doc surface still must
name the recheck command and the bare close (both statements still verified by run, and a
doc that dropped either command reference still goes red).
`check bf3-docs: 0 implementation/check-bf3-docs-1794996307868-782350.log` (6 pass).

### Proofs on handed-off head `1fe40e46b5`

- `check fix-crit1-3: 0 implementation/check-fix-crit1-3-1794996327807-793637.log` — 39 pass.
- `check fix-crit2-4: 0 implementation/check-fix-crit2-4-1794996322024-793639.log` — 17 pass.
- `check fix-baseline: 0 implementation/check-fix-baseline-1794996331262-797545.log` — 47 pass.
- `check fix-typecheck: 0 implementation/check-fix-typecheck-1794996334356-797547.log`.
- `akrogon verify` → `verify leaf 1fe40e46b51c41bcb606d337703c6f9d0ac875dc: green`,
  `check cheap: 0 implementation/check-cheap-1794996359131-803732.log`.

## Known limitations / unverified criteria

- None. All four done-criteria proven green on the committed head.
- Carried note: `residueExcused` also requires `problem.retired_at === undefined` — a
  leftover retired by a newer gate run cannot satisfy the excuse (stricter than the
  letter of D1, consistent with "live leftover problem"). B's A-F1 repair replaced the
  obligation-name scan with the exact problems `recordLeftoverProblems` saved, which
  covers the same requirement more precisely.

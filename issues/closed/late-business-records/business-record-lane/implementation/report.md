# Implementation report — business-record-lane

## Base and head

- Base after refresh: `905eb1491` (origin/main; leaf rebased from `f963877cc`)
- Committed head: `54b8dd155`

## Changed files and reasons

- `.claude/skills/admin-add-business-records/SKILL.md` — new collection skill: `context: fork`, `model: claude-opus-5-5`/`effort: medium`, `argument-kind: handoff`, `output-type: log`, `workspace: admin`, `inputs.required: records`, no routes/produces/Bash (P1, commit `81b05affe`, worker U1).
- `.claude/workflow/orchestrator/halt.md` — `MISSING_BUSINESS_DATA`/`PRODUCT_RECORD_MISSING` codes + `### Missing Business Records` procedure: facts-with-source → direct-mode lane handoff → dispatch → rerun prep; create-only, batches split across dispatches (P3, commit `5b11cb455`, worker U2).
- `.claude/workflow/orchestrator/handoff-schema.md` — `business_paths` row names the lane's any-exact-file exception (same commit).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `BUSINESS_RECORD_LANE_SKILL` const; `DeclaredOutputWindow` gains `create_only_business_paths` + `claimed_business_paths`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `buildDeclaredOutputAuthority` routes the lane's `business_paths` to `create_only_business_paths`; `matchCreateOnlyBusinessOutput` + `claimCreateOnlyBusinessOutput` (claim stamps the admitted create since a pretool allow never materializes the file).
- `.claude/hooks/infrastructure/hook-state.ts` — re-exports.
- `.claude/hooks/validation/business-write-gate.ts` — `classifyDeclaredBusinessPath` third param `skillName` (lane bypass after invalid refusals); `decideRecordLaneWrite` branch before the exact-produce check: agent-scoped, Write to missing + claim → allow, else `user-phase-write` deny.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateBusinessPaths` passes `h.skill`.
- `.claude/hooks/tests/business-record-lane.test.ts`, `business-record-lane-resume.test.ts` — authored acceptance committed red in `60460aaab`, repaired to green.
- `plan.md` (registered checkout) — `## Implementation notes`: D3 refined to Write + `!exists` + claim; classifier does not resolve produces from skillName.

## Commands run and results

- `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` — 10 pass / 0 fail on head.
- `bun test --isolate ./.claude/hooks/tests/business-record-lane-resume.test.ts` — 1 pass / 0 fail on head (criterion 1: halted prep → lane → state byte-identical → rerun admitted).
- `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts ./.claude/hooks/tests/business-read-guard.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/user-phase-gate.test.ts` — 74 pass / 0 fail.
- `bun run hooks:typecheck` — clean.
- Deliberate break: removing `!exists` from the lane branch turns "create-only lane" red (pre-existing declared path case); restored, all green.
- `akrogon verify` on `54b8dd155` — `verify leaf …: green`; receipt `implementation/check-cheap-1792579591842-737527.log`.

## Proof per done-criterion

- **C1** (halted prep → lane → unchanged state → rerun): `business-record-lane-resume.test.ts` green — seeded `write-content`/`content-writing-prep` fixture, HALT posttool → `blocked`, lane dispatch admitted, records created, `completion_outcome: passed`, root/workspace state.md + prior dispatch record byte-identical, no live windows, rerun admitted.
- **C2** (six refusal shapes): "create-only lane" + "window closes" tests — missing Writes pass; existing/pre-existing Write, Edit, undeclared sibling, from-client, main-session, closed-window all exit 2.
- **C3** (other skills unchanged): classifier + schema tests — `handoff-business-path-undeclared` stands for non-lane skills; exact producer still overwrites.
- **C4** (registry + instructions + procedure): registry tests assert fork/pin/log/admin/no-produces; doc tests assert `halt.md`/`handoff-schema.md` content.

## Worker returns

- U1 (`sa-1`): SKILL.md, commit `165430f5c`. Flagged two fixture defects (category value, bare blueprint name) — both corrected by A with `Test-Change:` trailers.
- U2 (`sa-2`): docs, commit `06181e2c`.
- U3 (`sa-3`): gate + classifier + schema, commit `511cd8f9`. Two additions beyond the brief handled by A: classifier registry fallback removed (test now passes resolved produces); the window claim kept — it is load-bearing (pretool allow never materializes the file).

## Test-Change trailers

`a21f1e3fe` (category `'administration'`), `b42cbbb13` (qualified blueprint name), `e1304f2ff` (`.spec/config.md` seed + resolved produces), `9451eb3ed` (fork transcript shape + materialized records), `54b8dd155` (pre-existing declared path case).

## Known limitations

- The claim records the admitted create on the window; if the real Write tool then fails, the path stays claimed for the window's life (~60 min). Acceptable: the orchestrator re-dispatches a fresh handoff on failure.
- Pre-existing (R1): the window is not bound to the dispatching agent; unchanged per design.

## Unverified criteria

None — all four criteria green on `54b8dd155`.

## check.repair — 2026-10-21

Review B found that the actual new skill lacked host context injection, despite the synthetic resume transcript passing. Reproduction commit `a89130353` adds `business-record-lane-delivery.test.ts`, which expands the actual skill's host commands and checks the resulting prompt. It failed before the fix with `context-delivery incomplete (expected 10, found 0)`. Fix commit `0881b012f` adds the ten standard context-injection calls. The reproduction now passes, as do the unchanged planned lane and resume commands (10 + 1 tests).

Kept evidence and exact commands are in review-B.md's dated check.repair entry. Base remains `905eb1491c7a01939c14ec6bca249b14a524d0f7`; repaired head is `0881b012f8c042e5d87464edd604e289a103cf80`. No branch refresh occurred during repair.

Criterion 1 is not yet fully proven: A must add the missing checkpoint/approval/timestamp preservation case and correct the resume transcript to use the actual skill's injected context. A also needs the retained create-only deliberate-break recording and planned hook selftest before merge. The earlier “Unverified criteria: None” claim is superseded by these review findings.

`akrogon verify` on repaired committed head `0881b012f8c042e5d87464edd604e289a103cf80` is green. Receipt: `implementation/check-cheap-1792579907383-918721.log`. This pass ran no merge checks.

## check.fix append (head `e61392082`, prior head `54b8dd155`)

B's check.repair landed F1's product fix (`0881b012f`: ten inject-context lines in SKILL.md) plus reproduction test `a89130353` (`business-record-lane-delivery.test.ts`). A repaired the handed-off proof items:

- **F2** — commit `e61392082`: resume test seeds `phase_entered_at` on the workspace state and a prior `'approved'` `checkpoint_outcomes` entry, asserts the seed is present in `before`, and compares `checkpointOutcomes` byte-identical after the lane run.
- **F1 proof portion** — same commit: the synthetic transcript's first prompt is the skill's own ten injector pages expanded against its real handoff via `spawnSync` on the SKILL.md `!` lines (matching host delivery), replacing the generic `forkPromptEntry` build.
- **Retained proof** — deliberate break rerun: `check checkfix-break-red: 1 implementation/check-checkfix-break-red-1792580042898-941477.log` (removing `!exists` reds the pre-existing-record case), restored and `check checkfix-break-green: 0 implementation/check-checkfix-break-green-1792580045470-941719.log`.
- `check checkfix-resume: 0 implementation/check-checkfix-resume-1792580050890-942335.log`, `check checkfix-delivery: 0 implementation/check-checkfix-delivery-1792580051172-942671.log`.
- `bun run hooks:selftest`: 4486 pass / 0 fail — `check checkfix-selftest: 0 implementation/check-checkfix-selftest-1792580101581-942885.log`.
- `akrogon verify` on `e61392082`: green — `verify cheap: 0 implementation/check-cheap-1792580132665-1000071.log`.

Repair commits `e61392082` (A, Test-Change trailer) on top of B's `a89130353` + `0881b012f`.

---
slug: review-pin-test
slot: A
phase: plan.synthesis
base: 31b108679c04f3e5c63d38e3ae99b5d59b5b7d20
test_commit: aed2aaf886
run: serial-solo
---

# Plan: review-pin-test

## Read first

- `brief.md`, `design.md` (this folder); `readiness.yaml` grant (the only paid authority).
- Operator rule: `issues/chart/client-voice-writing/forks/writer-model.md:25` (Q2-2a).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` (`PIN_TESTS` :114-118, `LaneResult` :336-350, `runPinTest` :501-523, `runRecord` :546-567).
- `.claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts` (packet shape `LanePlants` :34-40, `parseLanePlants` :486, checkers :378-470).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts:135-171` (`runSession` checks the child tier against the declared pin and fails on mismatch).
- `.claude/workflow/scripts/contracts-verify.ts` (`EFFORT_ORACLE` row :463, frozen list :496-499, basis checks :660-686).
- `.claude/skills/write-review-copy/SKILL.md` (frontmatter :7-8; approved text defined for website, landing, pitch only :127).
- `.claude/hooks/tests/client-voice-spine-adaptations.test.ts` (holds post-capture adaptations of `review/satellite`).
- `learnings/LESSONS.md:19` (plants must target state a reviewer can verify), `:173` (child-model evidence comes from the child transcript).
- Gap: `docs/reference-index.md` has no client-voice-spine entry; nothing invented.

## Decisions

- **D1 Candidates.** `PIN_TESTS` gains `{ model: 'claude-sonnet-5-5', effort: 'high' }` as the fourth row. The module header comment's pin list gains it too.
- **D2 Tokens.** `LaneResult` gains `model_usage: review.model_usage` (the session's `modelUsage`, per model). Cost stays `total_cost_usd`, wall time stays `wall_ms`. Limitation kept in the record: the parent session runs on claude-sonnet-5-5/high, so for Sonnet candidates the parent's tokens share the `claude-sonnet-5-5` key. The Opus rows show the parent's own share under that key as a baseline.
- **D3 Packet.** A writes a fresh packet `<scratch>/packet/<lane>.json` (never committed, deleted after the run). Each lane carries one `unsupported_claim`, one `source_context`, one within-page `repeated_passage` and, on website/landing/pitch, one `approved_defect` with its `extra_files` approved copy, plus the lane's clean passage (`acceptable_file`/`acceptable_section`). Plant texts are new, not the committed `REVIEW_PLANTS` texts, because the consumer archives HEAD and a reviewer could grep `review-plants.ts`. Each plant follows lesson :19: the defect must be checkable against a business record or approved copy the lane reads. Before any paid launch A runs a free dry check in scratch: `parseLanePlants` on every file, then `applyReviewPlants` against `stage4Files(lane)` must change every plant's file and each `find` must occur exactly once.
- **D4 Satellite approved text.** The satellite lane gets no approved-text conflict. SKILL.md:127 defines approved text for website, landing and pitch only, so a satellite plant has no approved source to conflict with. Note for review: the brief says "per lane"; the live process has no satellite approved text, so the test file's satellite lane asserts the other three kinds only.
- **D5 Run.** One invocation: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts --case pin-test --packet <scratch>/packet --evidence-root <scratch>/pin-evidence`. A second invocation, if needed, reruns only failed lanes with `--lanes` (all four pins on those lanes). That is the grant's bound of 2.
- **D6 Record.** `.claude/workflow/effort-pins/write-review-copy.md`: short prose (packet summary by kind and lane, without the plant texts; the D2 limitation; the evidence root path), then one ```json block `{ "runs": [...], "chosen": {model, effort}, "reason": "..." }`. `runs` is the verbatim `PinTestRun[]` from `pin-test/results-*.json`. When a second invocation ran, its `ran: true` rows replace the failed ones. Rows are copied from the results files, never retyped.
- **D7 Choice.** A picks per Q2-2a: the cheapest candidate (summed `total_cost_usd` over the four lanes) whose rows catch the planted defects (plants ok), keep clean text (`acceptable_unchanged`) and keep and flag approved text (`approved` ok, approved plant ok), with `check_exit` 0. This is the model-choice reading. Tests check only the record's function. The reviewing seat reads the choice against the rows. When no candidate passes every lane, A keeps Opus medium and the reason states which rows failed.
- **D8 Pin move.** When the choice is not Opus medium, one commit changes the `SKILL.md` `model`/`effort` lines, changes `EFFORT_ORACLE['write-review-copy']` to `{ model, effort, basis: { kind: 'paired_check', record: '.claude/workflow/effort-pins/write-review-copy.md' } }` and adds the record. `OPERATOR_2026_10_07` (:496-499) and `unknown-operator-basis` stay. When Opus medium stays, the record alone is committed and the row keeps its basis.
- **D9 Re-record set (pin moves only).** Every recording holding a write-review-copy session, found by walking `client-voice-spine` for `NN-*/session.json` dispatching the skill:
  - `review/{website,landing,pitch,satellite}`: `capture-review.ts --case record` (one invocation, four lanes; it also records the landing/website verify sessions and satellite verify-network).
  - `verify/website`: `capture-verify.ts --case record`, after review/website (it reads `review/website/after`).
  - `website/rewrite`: `capture-website.ts --case rewrite` (whole chain, 06-review and its consumer 07-extract-rewrite-1).
  - `local/recording`: not re-recorded by this leaf (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/capture-local-wipe/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (local re-record order)`)). local-recording-tie-rerecord, blocked by this leaf, re-records it at the live pin under its grant N4.
  - **Also, listed under the design's "the plan lists any other":** `ecommerce/{good,omit-fact,contradict-fact,equivalent-fact}` (03-review each): `capture-website.ts --case ecommerce [--page-variant <v>]`, four invocations. **The grant does not name this operation** (it names the rewrite case only). See Blockers.
- **D10 Order.** Every unit runs alone. Each capture archives the committed HEAD of a clean worktree and writes fixtures into it, so no two captures can share a wave. Run order: U1 → U2 → U3 → (pin moved: blocker check, then U4 → U5 → U6 → U7 → U8). Restart boundaries: each capture invocation is one boundary, committed before the next starts.
- **D11 Satellite adaptations.** A fresh `review/satellite` capture replaces `original/`, `README.md` and `meta.post_capture`. The `review/satellite` half of `client-voice-spine-adaptations.test.ts` then describes a layer that no longer exists. A deletes that half (keeping `satellite-write/recording`) with the reason "fresh capture at the new pin carries no post-capture adaptation", after confirming the fresh briefs already carry the direction fields. Any other replay expectation the new recordings make false is handled the same way (standing design): deleted with its reason, never hand-patched data.

## Blockers

- **B1 (conditional, pin moves only): ecommerce re-record is outside the grant.** Operation: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case ecommerce` plus `--page-variant omit-fact|contradict-fact|equivalent-fact` (4 invocations, about $1.6 each at recorded cost). Identity: the operator's `claude -p` login on this host. Grant `readiness.yaml grants[0].operations` lists `capture-website.ts rewrite case` only. Owner: operator. Next action, if the pin moves: before any record-side launch, A writes this blocker into `implementation/report.md` and runs `akrogon phase review-pin-test failed --reason "pin moved to <pin>; ecommerce re-record (capture-website.ts --case ecommerce x4) is outside grants[0]; see plan.md B1" --slot A`. The operator adds the operation to the grant, or rules the ecommerce recordings out of criterion 3. No record-side launch runs before that answer, so the leaf never sits half re-recorded.
- Credentials: the design names no credential variable. `akrogon status` shows no `Missing:` line.

## Units (serial-solo; every wave holds one unit)

| Wave | Unit | Owns | Shared resource | After |
|---|---|---|---|---|
| W1 | U1 capture-review.ts: D1 + D2 | `capture-review.ts` | none | test commit |
| W2 | U2 pin-test run (paid) + packet dry check | scratch only | Claude account | U1 committed |
| W3 | U3 record + choice (+ pin move per D8) | record file, `SKILL.md` frontmatter, `contracts-verify.ts` :463 | none | U2 |
| W4 | U4 review record (paid, pin moved, B1 cleared) | `fixtures/.../review/*`, adaptations test (D11) | Claude account | U3 |
| W5 | U5 capture-verify (paid) | `fixtures/.../verify/website` | Claude account | U4 |
| W6 | U6 capture-website rewrite (paid) | `fixtures/.../website/rewrite` | Claude account | U3 |
| W7 | U7 dropped (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/capture-local-wipe/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (local re-record order)`)): no capture-local run in this leaf | none | none | none |
| W8 | U8 capture-website ecommerce x4 (paid, needs B1 grant) | `fixtures/.../ecommerce/*` | Claude account | U3 |

Docs: no agent or human doc is affected. The pin record is the paired_check basis file, and the SKILL.md change is frontmatter only.

## Grant count lines (before each launch; complete after)

Grant `readiness.yaml grants[0]`, bound: at most 2 invocations per command, counting every invocation that reaches a paid session. Prior use in earlier artifacts: none (no earlier `plan.md` or `implementation/` count lines; charting ran no pin-test, per `proofs[0].limits`).

- `capture-review.ts --case pin-test`: 0/2 used at plan.
- `capture-review.ts --case record`, `capture-verify.ts`, `capture-website.ts` rewrite case: 0/2 each, launched only when the pin moves.
- `capture-local.ts`: not launched by this leaf (grant operation removed, operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/capture-local-wipe/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (local re-record order)`)).

## Criteria → observation

### C1: the pin record lists each candidate's results, tokens, wall time, choice and reason

- Boundary: the committed record file read by `.claude/hooks/tests/write-review-copy-pin.test.ts` (describe "criterion 1").
- Before: the file is absent. After: 16 `ran: true` rows (4 candidates × 4 lanes), each with the planted kinds, plant/approved ok booleans, `acceptable_unchanged`, `check_exit`, cost > 0, `wall_ms` > 0, and `model_usage[candidate model]` tokens > 0. `chosen` is a candidate and `reason` is non-blank.
- Catches: a candidate or lane missing (the Sonnet high row never added), a run without tokens, a blank reason.
- Command: `akrogon run-check --name c1 -- bun test --isolate ./.claude/hooks/tests/write-review-copy-pin.test.ts`. Size: seconds. Rerun trigger: record or `capture-review.ts` result shape changes.
- Model-choice reading (D7): which pin is cheapest-passing is not asserted. The run that proves it is U2's pin-test, whose model-facing inputs are the packet, the lane recordings and the candidate pin. The reviewing seat reads the record's rows, `<scratch>/pin-evidence/pin-test/<pin>/<lane>/{diff.txt,log.md,result.json}` (kept until review, then deleted with the packet) and the chosen pin. Unproven by test: that the choice follows the rows.
- Conditions checked:
  - Every candidate is present, including Sonnet high (D1). Case: the per-candidate×lane `toBe(1)`. Red at plan with a synthetic record missing sonnet-high: `check pin-test-red-missing-candidate: 1 …/implementation/check-pin-test-red-missing-candidate-1795185682110-1517838.log` (`claude-sonnet-5-5/high website Expected: 1 Received: 0`).
  - Tokens are recorded per run (D2). Case: the `model_usage[pin.model]` assertion. It is red today because the record is absent (initial red below). A record built from today's `LaneResult` (no `model_usage`) would fail at `toBeDefined`.
  - Each row's pin is observed, not declared: `runSession` fails a session whose child transcript is not at the rewritten pin (`capture-shared.ts:156-157`), and a failed session is `ran: false`, which the test rejects. Traced reason, no new case.
- Initial red: `check pin-test-red-initial: 1 …/implementation/check-pin-test-red-initial-1795185748533-1521629.log` (ENOENT on the record, 3 fail / 2 pass).

### C2: the live pin equals the choice and contracts pass; a moved pin uses paired_check

- Boundary: `declaredPin(ROOT, 'write-review-copy')` and `EFFORT_ORACLE` in the same test (describe "criterion 2"), plus `bun run contracts:verify` (the brief names it).
- Before: Opus medium, basis operator-2026-10-07, no record. After: frontmatter = row = chosen. Basis is operator-2026-10-07 for Opus medium, else `{ kind: 'paired_check', record: '.claude/workflow/effort-pins/write-review-copy.md' }`.
- Catches: the pin moved in SKILL.md but not in the oracle (or the reverse), a stale operator basis on a moved pin, a record naming one pin while the skill runs another.
- Commands: the C1 test command, and `akrogon run-check --name contracts -- bun run contracts:verify`. Size: seconds. Rerun trigger: SKILL.md frontmatter, oracle row or record changes.
- Conditions checked:
  - Live pin equals the choice. Red at plan with chosen sonnet-high and the live pin unchanged: `check pin-test-red-live-pin: 1 …/implementation/check-pin-test-red-live-pin-1795185682312-1517930.log`.
  - A moved pin moves its basis (D8). Red at plan with SKILL.md and the oracle moved to sonnet-high and the basis left operator-2026-10-07: `check pin-test-red-basis: 1 …/implementation/check-pin-test-red-basis-1795185682501-1518022.log` (expected `paired_check`/record, received `operator-2026-10-07`).
  - The frozen list stays unedited: `unknown-operator-basis` fires in contracts:verify if the row keeps operator-2026-10-07 with a moved pin. That is the existing guard, and D8 avoids it.
- Green proof at plan: a synthetic Opus-medium record passes every case (`check pin-test-synth-green: 0 …/implementation/check-pin-test-synth-green-1795185681916-1517751.log`). The synthetic record was deleted afterwards.

### C3: when the pin moves, every write-review-copy recording and its consumers are re-recorded, and the spine passes

- Boundary: the committed recordings' child transcripts (describe "criterion 3" in the same test). It walks every `NN-*/session.json` under `client-voice-spine` whose dispatch is write-review-copy and runs `checkChildTier` against the live pin. It holds no exemption (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/review-copy-cost/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (pin revert, B2)`)): with the pin at claude-opus-5-5 medium, local/recording's S6 already ran at the live pin. It also checks that `verify/website` `recorded_at` ≥ `review/website` `recorded_at`.
- Before (pin moved, not yet re-recorded): red. After: every session's child ran at the live pin, and the consumer is newer than its producer. When the pin stays, it stays green unchanged.
- Catches: a recording left at the old pin (ecommerce included, since the walk finds it), a hand-patched meta.json (the transcript decides), a verify recording made from the old review output.
- Commands: the C1 test command, then the replayed spine's existing checks on the re-recorded fixtures: `akrogon run-check --name spine -- bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`. Size: the test is seconds, the spine minutes, the re-records hours. Rerun trigger: any re-record. Model-facing inputs per recording: the new pin plus the unchanged lane inputs. Recording: the fixture dirs in D9. Real consumers that replay them: `client-voice-spine.test.ts` (review lanes, verify, rewrite, local, ecommerce describes) and the adaptations test.
- Conditions checked:
  - A recording left at the old pin. Red at plan with SKILL.md moved and no re-record: in the same `pin-test-red-basis` log, `ecommerce/contradict-fact/03-review` `model-mismatch`.
  - A consumer recorded before its producer. Red at plan with `verify/website` `recorded_at` set before `review/website`: `check pin-test-red-consumer-order: 1 …/implementation/check-pin-test-red-consumer-order-1795185699389-1518715.log`.
  - Chain consumers inside one capture (rewrite 07 after 06) are fresh by construction: one invocation records the whole chain. Traced reason, no case.
- Open limitation: the model output of re-recorded sessions is not judged by these tests. The spine's existing checks are the only proof.

## Verification at the end

1. `akrogon run-check --name c1 -- bun test --isolate ./.claude/hooks/tests/write-review-copy-pin.test.ts`: 5 pass.
2. `akrogon run-check --name contracts -- bun run contracts:verify`: `contracts: ok`.
3. Pin moved: the spine command above passes.
4. The configured `cheap` check.
5. The packet and the evidence root are deleted with `capture-review.ts --case cleanup --evidence-root <scratch>/pin-evidence`, and `implementation/report.md` records the deletion.

## Risks

- R1 `area-facts-rerecord/local-recording-tie-rerecord` re-records `local/recording` and is blocked by this leaf (operator decision relayed by watch t1xw into door t1xr, 2026-11-20 (issues/chart/capture-local-wipe/INTAKE.md `## Source: operator relay t1xw 2026-11-20 (local re-record order)`)). This leaf does not write `local/recording`.
- R2 A packet plant the reviewer cannot verify wastes a paid invocation (lesson :19). D3's dry check and record-backed plants guard this, and the second invocation is the only retry.
- R3 Cost: the pin-test is 16 review sessions, about $10-20 and 1-1.5 h wall at recorded per-session cost (website $1.00/214 s, others $0.5-0.7/70-100 s). The record side, when the pin moves, is roughly $15-20 more.

## Implementation notes (2026-11-20)

- Satellite driver: the pin-test satellite lane's pre-review `verify-network` call is removed (`bad82b6cc3`). It refines D3/D5. verify-network needs a content-verify phase entry and a copy verdict the planted network has before review, so the call failed every satellite lane before its session. No locked decision changes.
- Model-choice reading of D7: `acceptable_unchanged` false on satellite marks a removed sentence that `page-kind-contact.md:23,36` forbids, so it counts as a correct fix, not damage. The choice, sonnet-5-5/medium, is the same under the literal and the corrected reading. The reviewing seat judges it from `implementation/report.md` Choice and `implementation/pin-evidence/`.
- The pin moved, so B1 is live. See `implementation/report.md` Blocker B1.
- 2026-11-20 pass 2: the review re-record at the moved pin fails C3's spine replay on a missed planted brief miss (website summit hours). Blocker B2 in `implementation/report.md` asks the operator to pick O1 revert, O2 keep and rule out, or O3 Sonnet high.
- 2026-11-20 pass 3: B2 answered O1. The pin stays claude-opus-5-5 medium and the record's reason names F2. The Sonnet re-record and D11 edit are reverted, the C3 exemption is removed, and no record-side capture runs.

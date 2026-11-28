# Implementation report: mockup-content-syncs-every-string

Slot A, implement, 2026-11-24. Base 6efc2e8d47 (origin/main). Committed head cb5bd8c84c. Mode: delegated wave 1 (3 workers), wave 2 by A (paid).

## Refreshes

| When | Prior base | New base | Prior head | New head |
|---|---|---|---|---|
| Implement start | 4055186fd7 | 6efc2e8d47 | 402a27f7d4 | 0a80daf92a (test commit rebased, clean) |
| Implement end | 6efc2e8d47 | 6efc2e8d47 | cb5bd8c84c | cb5bd8c84c (up to date, no move) |

The 32 main commits between bases touched none of the owned surfaces or replayed recordings.

## Commits

- 30cc3e4cdf `feat(lens)`: U1, `integrations/lens/closure-proof.ts`. D1–D3: round-level mockup detection by rendered `touched_files`, `replacements` required and each pair checked against `present`/`absent`, single pair refused, built-site single pair kept. Worker u1 (from `plan-sketch.patch`).
- 1abd691ccb `feat(mockup-refine)`: U2, `verify-refine-fixtures.ts`. D4: old keys refused, every pair checked, parity per `applied_text`. Worker u2.
- 3c74d8d6ee `docs(refine)`: U3. D5 in `whole-skill-mockup-refine.md` (per-string pairs, text-only literals, `replacements` JSON, paths relative to own dir and `content_path`, per-pair parse and widening rules, old shape refused). D6 in both `apply-change.md` Refine sync sections and the four blueprints' Writer sync line. Worker u3.
- a849d15af1 `fix(apply-change)`: in-branch fix after the first refine launch (see Slow runs).
- cbed1338d4 refine recording, 31875c9291 repair recording, 648e61b149 write-content recording, each with one `Test-Change:` trailer per changed fixture file citing its run label and log.
- cb5bd8c84c fixture README: three annotations (human doc, U4).

## Grant and paid launches

Grant: readiness.yaml `grants[0]`, `by: standing`, bounds none. Each launch matched the grant's operations (the capture command, wrapped in run-check), its target (the fixture recordings) and its identity (claude CLI login on this host). The driver's `--evidence-root` points at the session scratchpad and is a local evidence path only. No consumer-repo capture, no hand-patched recording, no paid API. Budgets: neither driver takes a session or minute limit parameter, so none was passed (plan.md Credentials and grant).

| # | Label | Result | Wall | Cost | Sessions |
|---|---|---|---|---|---|
| 1 | capture-website-refine | exit 0, consumer replay red (sync wrote via Bash) | 146 s | $0.83 + $0.29 | sync 3e64bb84-81e4-464b-af29-285d242eb669 (evidence in `red-refine-1/`) |
| 2 | capture-website-refine-2 | exit 0, replay green | 160 s | $0.78 + $0.28 | refine bb4086f7-8e92-4d42-97ac-021fa1c21768, sync d015ed56-d79c-4322-9596-d684b66623ac |
| 3 | capture-website-repair | exit 0, replay green | 39 s | $0.25 | a075d542-86cf-4d24-82e7-aeab2f696b68 |
| 4 | capture-write-content | exit 0, replay green | 20 s | not printed by the driver | a3b47638-f13a-41fc-959a-78e74458e8e6 |

- Run-check lines: `check capture-website-refine: 0 …/check-capture-website-refine-1795546707041-441427.log`, `check capture-website-refine-2: 0 …/check-capture-website-refine-2-1795546962438-465222.log`, `check capture-website-repair: 0 …/check-capture-website-repair-1795547022981-480228.log`, `check capture-write-content: 0 …/check-capture-write-content-1795547064768-487232.log`. Each driver printed `absence check: case dir absent=true evidence root absent=true`.
- Launch 2 was a live-only diagnostic under the grant-reuse rule. Its new observation was whether the sync writes the page through `Edit` under the added line, which no earlier run could show, and no free run can reproduce a model's tool choice. It used Edit 17 times and Bash only for reads and log setup.

## Slow runs

- In-branch fix: a849d15af1. Launch 1's sync wrote `core-pages/homepage.md` with a Bash python script and its log with a Bash heredoc (0 Edit, 0 Write; the previous recording used 7 Edit and 4 Write). Bash writes skip `preWriteValidation` (`.claude/hooks/index.ts:141`: content-structure and section-contract validators), and `website-writer-voice.test.ts` "mockup-refine never writes the writer page; the writer sync does" went red. Cause: this leaf's model-facing change (6 pairs, per-pair loop). Fix: both Refine sync sections now say to use `Edit`/`Write`, never Bash. This feeds the refine-sync stage and, through it, repair.
- Reused stages: none. Happy is the committed seed. Repair was seeded from the new refine commit cbed1338d4.
- D8 record: `bun <scratchpad>/stage-recorded-cases.ts` staged compositions and write-content-no-change with the `stageEvidence` mapping. Then `check record-write-content: 0 …/check-record-write-content-1795547071509-491106.log` (PASS for all three cases), and `git diff --exit-code` on `recordings/compositions` and `recordings/write-content-no-change` exited 0. Only `write-content/{child-transcript.jsonl,meta.json,worker.log.md}` changed. The staging script was deleted after use.
- D9: write-content-no-change was not re-recorded (its handoff has no `applied_annotations_path`, so the Refine sync text cannot reach it).
- Blocked checks: none.

## Criterion proofs (head cb5bd8c84c)

1. Criterion 1: `akrogon run-check --name criterion-1 -- sh -c 'bun test ./integrations/tests/lens-closure-proof.test.ts && bun run test:mockup-refine'` gave `check criterion-1: 0 …/check-criterion-1-1795547112320-496036.log` (70 pass, fixture PASS). Red first at planning: plan.md Criterion 1.
2. Criterion 2: `akrogon run-check --name criterion-2-isolate -- bun test --isolate <the five files>` gave `check criterion-2-isolate: 0 …/check-criterion-2-isolate-1795547202524-509608.log` (259 pass, 0 fail). The extra consumers also passed: `check replay-apply-change: 0 …/check-replay-apply-change-1795547083031-491531.log` (adds scratch-writer-isolation and family-membership-spine, 78 pass).
3. Criterion 3: read by the reviewing seat in `.claude/skills/write-draft-landing-copy/subroutines/targeted/apply-change.md` `## Refine sync` (per-pair loop, not-on-page note, Edit-only line). No run proves it.

### Criterion 2 proof-command correction

- Old: `bun test ./.claude/hooks/tests/website-writer-voice.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/apply-change-recordings.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/apply-change-routes.test.ts`
- New: the same with `bun test --isolate`.
- Reason: the old command shares one bun process across the files. `client-voice-spine.test.ts` and `apply-change-routes.test.ts` collide there: `requiredKeys(manifest)` comes back `[]` at `apply-change-routes.test.ts:121`. This is red on the base too: `check base-criterion-2-combo: 1 …/check-base-criterion-2-combo-1795547156779-502392.log` (8 fail at 6efc2e8d47), and those two files alone give `check base-cvs-routes: 1 …/check-base-cvs-routes-1795547168771-505588.log` (5 fail). Head without `--isolate`: `check criterion-2: 1 …/check-criterion-2-1795547123723-496145.log` (the same 8). Every repo test script runs `bun test --isolate` (package.json `hooks:selftest`, `test:integrations`, …), so the old command departed from the configured runner semantics. That is why this is not filed as a base defect.
- Equivalence guard: the same five files and the same tests run (259 = 253 + 6). A deliberate break still fails: the test commit 0a80daf92a with the old recordings gives `check break-criterion-2-isolate: 1 …/check-break-criterion-2-isolate-1795547234349-519791.log`, with the 6 planned writer-voice cases red (hb-a1/hb-a2 `replacements`, hb-a3 pairs, headings, resolve loader, repair seed). The base 6efc2e8d47, which lacks the new tests, is green: `check base-criterion-2-isolate: 0 …/check-base-criterion-2-isolate-1795547215010-512948.log`.

## Checks

- `cheap` before the paid runs: `check cheap: 0 …/check-cheap-1795546549473-429750.log` (20 s).
- `akrogon verify` on cb5bd8c84c: `verify leaf cb5bd8c84c19d247fb2fd3b0dd961677547619d2: green` (24 s).
- Worker targeted runs: u1-closure, u1-typecheck, u2-mockup-refine, u2-typecheck, u3-contracts, u3-skills-scan, all exit 0 (logs in this folder). Post-pick: pick-u1, pick-u2, pick-u3, all exit 0.

## Docs

The refine subroutine, both apply-change files and the four blueprints' Writer sync line are in U3. The fixture README is in cb5bd8c84c. `apply-site-annotations.md` was excluded by design. `integrations/lens/README.md` is unaffected.

## Known limitations

- `"approved": true` stays per entry. An entry mixing approved and derived pairs has no per-pair approval (worker u3 note). The hb-a3 input is all approved literals.
- The text-only literal rule is in Step 7 (content). `applied_design` literals are not bound by it.
- plan.md L1–L3 still hold. L3: a newer happy recording landing first would need a refine and repair re-record.
- Test removals: none.

## Unverified criteria

- Criterion 3 (landing refine sync) is prose with no recording. The reviewing seat reads it.
- The approved-marker placement and the wording of derived edits in the recordings are model choices. The reviewing seat reads them in `website/refine/artifacts/.../core-pages/homepage.md`.

## check.fix A (2026-11-24)

Reviewed base `6efc2e8d47`, reviewed head `cb5bd8c84c`. Input is review-B `Handed to A`: B/F1 and F2. B's check.repair commits fa5ddb5d3e..b8e6cff139 stand. The opening refresh at b8e6cff139 and the refresh after the repairs did not move the branch (origin/main at base `6efc2e8d47`). Handed-off base `6efc2e8d47`, handed-off head `9cd6d90dc5` (an empty trailer-only commit on 203c3c883c citing the renamed pretool capture; `akrogon verify` reused receipt 493819e7 for the same tree).

| Commit | What |
|---|---|
| ecb482a314 | Reproduction test first, plus the fixture: the base refine capture's manifest copied verbatim. Red on b8e6cff139 because the refusal says "rerun refine" (`check fix-a-repro-red: 1 implementation/check-fix-a-repro-red-1795548737898-668388.log`) |
| 6524ef2442 | B/F1 fix: the parser refusal and `dev-lens-connector/.../resolve.md` name the round-1 restart |
| 700b6e10c3 | F2 instruction: `write-batch/SKILL.md:85` says nothing follows the last conflict line |
| 203c3c883c | F2 recording: website repair re-recorded, one Test-Change trailer per file (12) |

B/F1 recovery: an appended round cannot clear the refusal. Refine Step 4 marks known annotations `already_applied`, and the parser refuses the whole manifest. The restart starts from the same chosen variant (`variant-01-plain.html`) as the committed round-1 refine recording. That recording is the restart's output, and it parses and closes under criterion 2. Neither `resolve.md` nor the refusal text appears in any recording, so no re-record follows.

F2 paid launch, grant `readiness.yaml grants[0]` (standing, no bounds; capture command plan.md W3 step 2):

| Launch | Head | Wall | Cost | Session | Result |
|---|---|---|---|---|---|
| repair diagnostic | 700b6e10c3 | 35 s | $0.2722 | f523833b-fa7f-4012-8946-0f44f2eb0291 | `check fix-a-capture-website-repair: 0`; absence check case dir and evidence root absent, 0 trust entries |

- Why a launch was allowed: B's repair recording on b8e6cff139 was rejected by the replay. This launch is a live-only diagnostic. Its named observation was whether the worker writes nothing after the conflict line under the amended instruction, which no earlier run saw. Observed: the reply ends at `APPROVED_TEXT_CONFLICT homepage`.
- Refine seed kept (41f1137b5e). The write-batch sentence applies only when the log has approved-text conflicts. Among the recordings that load write-batch, only website repair replies with a conflict line, checked by grep across `.claude/hooks/tests/fixtures`; the review/* conflict replies come from write-review-copy, which has its own line. So the change cannot reach the property any other recording proves, refine and refine-sync included, and they are not re-recorded.

Proofs:

| Criterion | Command | Head | Result |
|---|---|---|---|
| 1 | `sh -c 'bun test ./integrations/tests/lens-closure-proof.test.ts && bun run test:mockup-refine'` | 6524ef2442 (inputs unchanged after) | `check fix-a-criterion-1: 0 implementation/check-fix-a-criterion-1-1795548758562-669677.log`, 71 pass, fixture PASS |
| 2 | `bun test --isolate` on the five planned files | 203c3c883c | `check fix-a-criterion-2-isolate: 0 implementation/check-fix-a-criterion-2-isolate-1795548850671-685992.log`, 259 pass |
| checks | `akrogon verify` | 203c3c883c | `verify leaf 203c3c883c…: green`, 25 s |

Docs: `dev-lens-connector/subroutines/connectors/resolve.md` gains the `LENS_CLOSURE_PROOF_INVALID` remedy. No AREA.md is affected.

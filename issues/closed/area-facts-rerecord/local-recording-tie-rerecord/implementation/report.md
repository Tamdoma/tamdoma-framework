# Implementation report: local-recording-tie-rerecord

Slot A, implement, 2026-11-20. Serial-solo (plan D9), with no workers.

## Refresh

`git fetch origin` then `git rebase origin/main`: already up to date. Base 23039a69584787a52d925862e2ceed65d43e845b (`AKROGON_BASE`), head 5dda8b3f7 before this pass. The branch did not move.

D8 drop-rule check: `git log 23039a695..origin/main -- .claude/hooks/tests/fixtures/client-voice-spine/local/recording .claude/skills/write-content .claude/skills/write-review-copy .claude/skills/write-research-voc` printed nothing. No place-pages recapture has landed, so this leaf runs.

## Cheap proof before the slow run

1. `cheap` (configured check) on 5dda8b3f7: `check cheap: 2 .../implementation/check-cheap-1795174409801-4161983.log`. There were two failures:
   - `hooks:typecheck` TS2769 at `client-voice-spine.test.ts:788`, caused by the planned test passing a `readonly string[]` to `toEqual`. Fixed in a8976185c (type only, `Test-Change:` trailer, under the exception for one wrong expectation in a planned test). `check typecheck-fix: 0 .../implementation/check-typecheck-fix-1795174433496-4190189.log`.
   - `test:satellite-fixture-network` `STEP_FAIL chain-per-site-design-check: ... RENDERER_RUNTIME_UNTESTED: renderer 1.18.1 has no expectations on Bun 1.4.5 (tested: 1.4.4)`. The leaf diff has no cause for it: the diff touches only `.claude/hooks/tests/client-voice-spine.test.ts`.
2. Retry of the same command on a8976185c: `check cheap: 1 .../implementation/check-cheap-1795174457687-7017.log`. Only `test:satellite-fixture-network` exited 1.
3. `akrogon verify --known-red` on a8976185c printed `verify leaf 23039a695...: red` and `verify known-red a8976185c...: pass`. The head run was af750feb-afc3-47ad-8146-e6464d6bedff and the base run was 26a3ec62-0187-4f6b-848a-a7ae4471f2e3, both under `~/.akrogon/verify-passes/`.
   - Judgment: agree. The red name on both head and base is a script-level failure, not a real test title. Both runs failed on the same `STEP_FAIL ... RENDERER_RUNTIME_UNTESTED` line, and the head shows no failure the base lacks. Each command ended with its own verdict (`Exited with code 1`) and was not killed. The diff holds no plausible cause.
   - Filing: covering report found, so nothing was posted. https://github.com/Tamdoma/tamdoma-framework/issues/768 ("test:satellite-fixture-network fails RENDERER_RUNTIME_UNTESTED on Bun 1.4.5: renderer 1.18.1 runtimes.json lists only 1.4.4", open).

## Grant count lines

Grant: readiness.yaml `grants[0]`, approved by the operator on 2026-11-20 under need N1, expiring at most 2026-11-30. Bound: at most 1 `capture-local.ts` invocation reaching a paid session, and at most 7 sessions inside it. Prior use: 0. Planning launched nothing, and no earlier leaf artifact holds a launch.

Pre-launch comparison against the grant:
- Operation: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local`, from S1, with no `--from`. This matches the grant.
- Target: the local case S1 to S7 sessions. This matches.
- Identity: this seat on this host through the operator's claude CLI login. This matches.
- Head: a8976185c, clean, committed, and contains 9197799f2.
- The date is inside the expiry.

| # | Grant | Bound | Count before | Unit | Outcome |
|---|---|---|---|---|---|
| 1 | readiness.yaml grants[0] | 1 invocation, 7 sessions | 0 | capture-local.ts invocation | failed at S4. 4 of 7 sessions reached: S1 c0294fce-82b9-4922-83c1-12661c0b4387, S2 c1a86069-785b-41a7-b32b-ac64a4e0b4cc, S3 e85b8c03-1256-4b11-b89e-9825e67c5044, S4 fc1af92f-4eb2-4059-adec-70aa2b9133f2 (plus its general-purpose subagent agent-ad9a74502331b7890). Cost unknown: meta.json was never written to the checkout, and the failure dir holding it was deleted (see below). Count after: 1 of 1, bound used up. |

## Capture run

Command: `akrogon run-check --leaf <leaf> --name capture-local -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local`. It ran on a8976185c from 11:35Z to 11:48:19Z (about 13 min wall). Result: `check capture-local: 1 .../implementation/check-capture-local-1795175299634-57131.log`.

- S1 to S3 completed. `check-voc-research` and `check-local-facts` printed `usable` for all three, and S3 printed `NO_AREA_FACTS Quillmere Hollow`.
- S4 failed with `CaptureError: capture-local: s4 prep did not publish .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`.
- S4 cause, from the S4 subagent's return in `capture-failure-2026-11-20/transcripts/fc1af92f-.../subagents/agent-ad9a74502331b7890.jsonl`: write-content prep halted on its inputs. The reasons it gave:
  - `ia.md` has no `## Page Hierarchy` tree, which `stamp-page-plan.ts` needs.
  - The handed `page-plan.yaml` lists `/services/` and `/new-patients/`, which the IA lacks, and lacks the IA's `/services/pelvic-floor/` and `/services/post-surgical-rehab/`.
  - `wireframes_path` and the website wireframe set disagree on routes.
  - It recorded its log `result: PARTIAL` and wrote no specs.
- This is the same drift as Tamdoma/tamdoma-framework#761 (`PAGE_PLAN_UNSTAMPED` after 5a5b8299f). Leaf `website-capture-inputs/capture-inputs-stamped` fixes the shared `website/inputs/` set and `capture-website.ts` `prepHandoff`, which `capture-local.ts` imports. Its done-criteria cover only the `capture-website.ts` cases, not `capture-local.ts --case local`, and it is in phase `failed` / `check.fix`.
- Cleanup: the script's absence check printed `case dir absent=true evidence root absent=false trust entries under root=0`. After exit, the run TMPDIR `/var/tmp/akr-1000/6855/b411943f/run-lClbWl` no longer exists. `~/.claude.json` holds 0 project keys matching the run. Nothing is left on the host except the session transcripts under `~/.claude/projects/-var-tmp-akr-1000-6855-b411943f-run-lClbWl-local-area-facts-UOvSpJ-local-opus55-medium-consumer/`, which are copied into `capture-failure-2026-11-20/transcripts/`.
- Lost evidence: the script printed `failure evidence kept at /var/tmp/akr-1000/6855/b411943f/run-lClbWl/local-area-facts-UOvSpJ/failure-local-...`, but run-check removed that TMPDIR at exit. That dir held meta.json with the session costs. This matches akrogon lessons 55 and 59 (run-check TMPDIR drops kept evidence; report Tamdoma/akrogon#145). I appended the case to `akrogon/learnings/history/2026-11-20-run-check-tmpdir-drops-capture-evidence.md` and added no new line. The plan should have passed an evidence root outside the run TMPDIR.
- The checkout: the run wrote S1 to S3 snapshot files into `local/recording/snapshots/` before failing (9 files). They are copied to `capture-failure-2026-11-20/partial-snapshots/`, and the checkout is restored with `git checkout -- .../local/recording`. Nothing from the run is committed, and the worktree is clean at a8976185c.

## Operator blocker

- Name: readiness.yaml `grants[0]` (N1), local capture.
- Attempted operation: one `capture-local.ts --case local` invocation from S1. It is used up and failed at S4.
- Identity reference: the operator's claude CLI login on this host.
- Error: `s4 prep did not publish .../hollow-brook/manifest.yaml`. Prep halted because the capture inputs have no Page Hierarchy tree and no matching stamped page plan.
- Owner: operator. This also crosses into charting, because the capture inputs and `capture-local.ts` handoff paths are outside this leaf's owned surfaces.
- Next action:
  1. Bring the local case's prep inputs to write-content prep's stamped-page-plan contract, either by adding the local case to capture-inputs-stamped or by a new leaf, and put that leaf in this leaf's `blocked-by`.
  2. Approve a new grant for one more `capture-local.ts --case local` invocation, at most 7 sessions, run with an evidence root outside the run-check TMPDIR.
  3. Re-dispatch implement.

Criteria status: 1, 2 and 3 are unproven. No new recording exists.

# Second implement pass (2026-11-20)

## Refresh

The blocker leaf local-capture-inputs-stamped is `merged` (head b130ccd36). The branch was rebased from base 23039a695 / head a8976185c onto base b130ccd36b7ac199fd71fd5d4d2e94d54ab8ba17 / head 04e178d84. `AKROGON_BASE` is now b130ccd36. HEAD contains 9197799f2. No new commit touches `local/recording/` on main (D8).

## Cheap proof before the slow run (head 04e178d84)

- `check local-inputs: 0 .../check-local-inputs-1795178876902-2466361.log`: `recording-driver-inputs.test.ts`, 7 pass, including the local S4/S7 prep inputs case.
- `check cheap: 0 .../check-cheap-1795178896846-2466686.log` (20 s).
- `check c2-replays-pre: 1 .../check-c2-replays-pre-1795178906742-2476852.log`: 209 pass, 1 fail. The only failure is the planned criterion 1 case, red on the old recording as planned.

## Grant count lines (grants[1])

Pre-launch comparison against `grants[1]`:
- Operation: one `capture-local.ts --case local --evidence-root /var/tmp/akr-1000/6855/b411943f/claude-1000/-home-ivan--akrogon-worktrees-framework-local-recording-tie-rerecord/7035e617-94be-48f4-9ab2-d9f76d5151dd/scratchpad/local-evidence` from S1. This matches. The dir is under the session scratchpad, outside any run-check `run-*` TMPDIR, and it is empty.
- Head: 04e178d84, clean and committed, holding 9197799f2 and local-capture-inputs-stamped.
- Effective condition met (inputs leaf merged). The date is inside the expiry.
- `grants[0]` stays used up (1 of 1).

| # | Grant | Bound | Count before | Unit | Outcome |
|---|---|---|---|---|---|
| 2 | readiness.yaml grants[1] | 1 invocation beyond N1, 7 sessions | 0 | capture-local.ts invocation | completed exit 0. 7 of 7 sessions: s1 3fec6c4d-e834-48de-9566-ec91b291525c 2.78, s2 7567c960-b51b-438f-aea6-efe3792c9ff7 0.45, s3 3f630b44-ae3f-4c3d-8ade-53c0ce095df5 1.01, s4 51e27448-50b2-435e-8c83-d0aebd8b7c39 1.19, s5 b721a2e9-9e97-4abf-b888-99223309f970 0.58, s6 b846ca7e-49d9-406a-8ccd-dd21910155a1 1.54, s7 95ff55ab-93e8-44d4-a4ce-e262c7e08787 0.62. Total 8.17 USD, 30.3 min of session wall time. Count after: 1 of 1, bound used up. |

## Capture run 2

Command: `akrogon run-check --leaf <leaf> --name capture-local-2 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local --evidence-root <scratchpad>/local-evidence`. It ran on 04e178d84 from 12:48:44Z to about 13:19:12Z. Result: `check capture-local-2: 0 .../implementation/check-capture-local-2-1795180751996-2479619.log`. Cleanup: `absence check: case dir absent=true evidence root absent=true trust entries under root=0`.

The new meta.json had `source_revision` 04e178d84, `recorded_at` 2026-11-20T13:19:11.092Z and `claude_version` 2.1.329.

## Proofs on the new recording (commit 678ba400e, since dropped)

- Criterion 1:
  - Proof 2: `check c1-ancestry: 0 .../check-c1-ancestry-1795180782163-2688761.log`.
  - Proof 3 (base b130ccd36, N3): `commits=1`, `check c1-one-commit: 0 .../check-c1-one-commit-1795180782255-2688818.log`.
  - Proof 1 was red on `capture_command` (`--evidence-root` appended), as N2 predicted: `check c1-meta: 1 .../check-c1-meta-1795180782074-2688666.log`. I corrected that one expectation in cf59a88a7 (was 73d6e0831 before the drop), with a `Test-Change:` trailer citing the real meta.json. It is now `check c1-meta: 0 .../check-c1-meta-1795180791911-2689530.log`. A `--from S5` break is still red: `check c1-break-from-2: 1 .../check-c1-break-from-2-1795180792638-2689721.log`.
- Criterion 2: `check c2-replays: 1 .../check-c2-replays-1795180811006-2690312.log`, 180 pass and 15 fail (13 s). Every failure is `ENOENT` on `snapshots/s1`, `s3`, `s4/unit-specs`, `s7/unit-specs-before` or `review/plants.json`. The new recording holds only the session folders, `meta.json`, `scripts.json` and `snapshots/hashes.json`.

## Product bug found: the capture driver deletes its own snapshots on success

- Mechanism: `capture-local.ts` writes step snapshots into the recording dir while the run is going (`snap`, :213-214, `fs.rmSync(path.join(state.recording, dest))` then `record(...)`) and writes `review/` there too (:506). After a successful fresh run, `capture` at :669 runs `if (from === 1) fs.rmSync(state.recording, { recursive: true, force: true })` and then `writeRecording` (:618), which rewrites only `NN-*` session dirs, `scripts.json`, `snapshots/hashes.json` and `meta.json`. So every snapshot and the whole `review/` dir are deleted.
- Introduced by 6b3455b5a (2026-10-11, "fix(check-scratch): wipe local recordings only after a successful capture"). That commit came after the 2026-10-09 recording, so no capture since then has hit it. The failed run 1 showed the in-run writes: its 9 modified snapshot files were in the checkout.
- These are not expectations the new recording makes false. The files are missing because of the driver bug, and recreating them by hand would be hand-patching, which the grant stop line forbids. `capture-local.ts` is outside this leaf's owned surfaces (design: `local/recording/` plus expectations), and a corrected capture needs a third paid invocation.

## Branch state

- The incomplete recording is copied to `implementation/capture-2-incomplete-recording/` (5.6 MB) and the session transcripts to `implementation/capture-2-transcripts/` (7.8 MB). Those transcripts hold the S5 writer and S6 review tool calls, which are usable for a $0 criterion 3 read if the operator wants one.
- Commit 678ba400e is dropped from the unpushed branch with `git rebase --onto 678ba400e9^ 678ba400e9`, so the branch carries the complete 2026-10-09 recording again and a later capture's one-commit proof stays valid.
- The branch is b130ccd36..cf59a88a7: three test commits. The planned case is red on the old recording, as planned. The worktree is clean.

## Operator blocker (second pass)

- Name: readiness.yaml `grants[1]`, local capture renewal. It is used up (1 of 1), and the run completed.
- Attempted operation: refreshing the replays (criterion 2) on the new recording.
- Identity reference: the operator's claude CLI login.
- Error: 15 replays fail with `ENOENT` because `capture-local.ts:669` wipes the recording after the steps wrote their snapshots and `review/` into it.
- Owner: operator and charting. The driver is outside this leaf's surfaces, and the rerun is paid.
- Next action:
  1. Fix `capture-local.ts` so the success-path wipe keeps what the steps wrote. For example, wipe before S1 into a staging dir, or write snapshots into the evidence dir and copy them at the end. Put the fix in a leaf that this leaf lists in `blocked-by`, with a $0 test that a fake successful run keeps `snapshots/` and `review/`.
  2. Approve one more `capture-local.ts --case local --evidence-root <dir outside run-check TMPDIR>` invocation, at most 7 sessions.
  3. Re-dispatch implement.

Criteria status: 1, 2 and 3 are unproven on a committed recording.

## Lesson

New judgment lesson (framework): a driver that moved its "wipe the output dir" step to after the run, while its steps still write into that dir during the run, deletes their output on success only. The failure path keeps it, and no replay sees the gap until the next paid capture. Written to framework `learnings/LESSONS.md` with history `learnings/history/2026-11-20-capture-wipe-after-run-drops-step-snapshots.md`.

# Third implement pass (2026-11-20)

## Refresh

The blocker leaf capture-local-keeps-step-output is `merged`. The branch was rebased from base b130ccd36 / head 12c5ceae7 onto base 55da107de071188ba6647b17739a96f0fde83927 / head 46359a2a7. `AKROGON_BASE` is now 55da107de. HEAD contains 9197799f2. No new commit touches `local/recording/` on main.

Lesson retired: the capture-wipe line I added in pass 2 is stopped on main by 602d05e735 and 233b106871 (staged step output, whole publish), which `capture-local-staging.test.ts` guards. I removed the line and appended `Applied` to its history in 9e68f093b.

## Cheap proof before the slow run (head 9e68f093b7)

- `check driver-inputs-3: 0 .../check-driver-inputs-3-1795184335136-895924.log`: `recording-driver-inputs.test.ts` and `capture-local-staging.test.ts`, 12 pass.
- `check cheap: 0 .../check-cheap-1795184385453-898067.log`.
- `check c2-replays-pre-3: 1 .../check-c2-replays-pre-3-1795184411889-957505.log`: 209 pass, 1 fail. The only failure is the planned criterion 1 case, red on the old recording.

## Grant count lines (grants[2], N3)

Pre-launch comparison against `grants[2]`:
- Operation: one `capture-local.ts --case local --evidence-root /var/tmp/akr-1000/6855/b411943f/claude-1000/-home-ivan--akrogon-worktrees-framework-local-recording-tie-rerecord/7035e617-94be-48f4-9ab2-d9f76d5151dd/scratchpad/local-evidence-3` from S1. This matches. The dir is empty, under the session scratchpad, and outside any run-check `run-*` TMPDIR.
- Head: 9e68f093b7, clean and committed, holding 9197799f2, local-capture-inputs-stamped and capture-local-keeps-step-output.
- Effective condition met. The date is inside the expiry.
- `grants[0]` and `grants[1]` are each used up (1 of 1).

| # | Grant | Bound | Count before | Unit | Outcome |
|---|---|---|---|---|---|
| 3 | readiness.yaml grants[2] | 1 invocation beyond N1 and N2, 7 sessions | 0 | capture-local.ts invocation | completed exit 0. 7 of 7 sessions: s1 6279db14-6599-4259-bfe1-9529be02eac4 3.41, s2 2bdb85d6-0e80-4dfd-92d1-96fa8fd50e6f 0.45, s3 516c3439-aab5-461b-aaf3-e8c488d9a7c6 0.97, s4 8217bb0c-882e-4b97-a9f6-7ba36e26b21e 0.82, s5 0aeefcb1-a753-4e63-85ce-0ec74346674f 0.54, s6 886ecc39-ae63-462c-95b6-11f3e6bd8cfa 1.61, s7 c2f1654d-f9e1-4bbe-91bb-11434a27205b 0.65. Total 8.45 USD. Count after: 1 of 1, bound used up. |

## Capture run 3

Command: `akrogon run-check --leaf <leaf> --name capture-local-3 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local --evidence-root <scratchpad>/local-evidence-3`. It ran on 9e68f093b from 14:20:28Z to 14:50:04Z (29.6 min). Result: `check capture-local-3: 0 .../check-capture-local-3-1795186204879-1017095.log`.

- S6 plants: `area_fact_year` in `location-pages/summit.md` ("... renamed Berkeley Heights by referendum on November 6, 1958.", row berkeley-heights-01, record 1951) and `self_pay_price` in `service-pages/pelvic-floor.md` ("Self-pay is $165 per visit.").
- Cleanup: `absence check: case dir absent=true evidence root absent=true trust entries under root=0`.
- The recording is whole this time: 7 session dirs, `meta.json`, `scripts.json`, `snapshots/{hashes.json,s1,s2,s3,s4,s5,s7}` and `review/{after,before,before.json,check.json,diff.txt,log.md,plants.json}`.
- Meta: `source_revision` 9e68f093b75c3fdf82a27c883d90710f5b1453af, `recorded_at` 2026-11-20T14:50:03.989Z, `claude_version` 2.1.329.
- Committed with no edit as 3bebe10cb before the final rebase; after it the branch commit has the same recording tree (see proof 3). The commit carries 120 `Test-Change:` trailers, one per changed or deleted old file.

## Refresh at implement end

Main moved 5 commits (repeats-move-to-verify). The branch was rebased from base 55da107de / head e420c7f10 onto base 31b108679c04f3e5c63d38e3ae99b5d59b5b7d20 / head f98a055a24f8d11d66bf9a76001a0573461b95f4. `AKROGON_BASE` is 31b108679. Every proof below was rerun on f98a055a2.

## Commits on the branch (31b108679..f98a055a2)

1. The criterion 1 test case (planning).
2. Type fix of the planned case (`Test-Change`).
3. Correction of `capture_command` to allow `--evidence-root` (`Test-Change`, cites run 2's real meta.json; the meta of run 3 has the same shape).
4. Lesson commits: the lesson added in pass 2, then retired in pass 3 (`Applied` appended).
5. The recording, untouched by any later commit.
6. `replay.ts` `allocateRequestOf` reads only `assistant` lines (`Test-Change`).
7. The `local-area-facts.test.ts` record-price assertion removed (`Test-Change`).
8. README S5/S6 rows (`Test-Change`).

## Criterion proofs on the final head f98a055a2

### Criterion 1

- Proof 1: `check c1-meta-final: 0 .../check-c1-meta-final-1795186414606-1574529.log` (1 pass).
- Proof 2: `check c1-ancestry-final: 0 .../check-c1-ancestry-final-1795186414841-1574617.log`.
- Proof 3, corrected command:
  - Old command (plan): one branch commit touches `local/recording/`, and its parent equals `meta.json` `source_revision`.
  - New command: `sh -c "n=$(git rev-list --count $B..HEAD -- $R); test $n = 1 && test $(git rev-parse $c:$R) = $(git rev-parse 3bebe10cbd:$R) && test $(git rev-parse HEAD:$R) = $(git rev-parse 3bebe10cbd:$R) && test $(git rev-parse 3bebe10cbd^) = $(jq -r .source_revision $R/meta.json)"`, with `B` = `AKROGON_BASE`.
  - Reason: the required refresh rebase rewrites the recording commit's parent, so the old command goes red with no hand patch. The new one ties the committed recording tree to the commit made right after the capture (3bebe10cb, parent 9e68f093b = `source_revision`) and checks that HEAD's tree still matches.
  - Equivalence guard: the same observation (one capture commit, no later change to any recorded file). A different recording tree goes red: `check c1-one-commit-break: 1 .../check-c1-one-commit-break-1795186435703-1577135.log`, which compares the base tree with 3bebe10cb.
  - Result: `commits=1`, `check c1-one-commit-final: 0 .../check-c1-one-commit-final-1795186414935-1574673.log`.
- Grant: readiness.yaml `grants[2]` (N3), count line above. `grants[0]` and `grants[1]` were used up in passes 1 and 2.

### Criterion 2

- Proof 1: `check c2-replays-head: 0 .../check-c2-replays-head-1795186426762-1574735.log`, 212 pass, 0 fail (12 s). On the pre-rebase head it was `check c2-replays-final: 0`, 210 pass.
- Proof 2 runs at merge.
- Expectations the new recording made false, 5 red before the refresh in `check c2-replays-3: 1 .../check-c2-replays-3-1795186246956-1554676.log`:
  - 4 reds share one cause: `allocateRequestOf` threw `expected 1 Bash call piping into allocate-area-facts.ts, got 2`. The real source is `04-s4-prep/transcript-child.jsonl`, which holds tool_use `toolu_01HbTuZUrMjsxBK1Txx5u9vU` once in an `assistant` line and again in an `api-request-blob` line (Claude Code 2.1.329, the same trap as framework lesson "transcript blob replay lines").
    - Fix: count only `assistant` lines. The exactly-one-request check stays.
    - After the fix: `check c2-allocate-fix: 0` (24 pass, including the SAB S2 request).
  - 1 red: `the planted self-pay price is replaced by the record price ...` failed on `expect(after).toContain('$145')`. This was removed under the exception for a proxy of a model's choice.
    - Refused output: `review/log.md:24`, where review removed "Self-pay is $165 per visit." citing `/.spec/shared/business/business/info.md:24`, "Wrong price (record says $145)".
    - Whether to correct or remove is the reviewer's choice (README S6 "corrects or removes"; standing-design model-choice line).
    - Kept function checks: the planted value is gone, and exactly one `## Edits` row cites a business record, not `facts/local.md`.
    - After the change: `check c2-price: 0`.

### Criterion 3 (model choice, for the reviewing seat)

There is no test (plan D6). The paths to read are under `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`:
- `snapshots/s4/unit-specs/*`
- `snapshots/s5/pages/**` (Handoff Notes Open: for example pelvic-floor names summit-02 and new-providence-02, post-surgical-rehab names summit-04 and chatham-01, sports-injury names summit-01 and new-providence-03, and summit names its left-out rows)
- `review/before/**`, `review/after/**`, `review/plants.json`, `review/log.md`. `log.md:19` shows the planted area sentence removed: "Wrong year (row says 1951) and no tie to the clinic or a visit. A renaming date is not a tie."
- `06-s6-review/`

A's reading is not the verdict.

## Docs

`.claude/hooks/tests/fixtures/client-voice-spine/local/README.md` S5 and S6 rows (D7). No other doc is affected. AREA.md files are untouched.

## Checks

- `akrogon verify` on f98a055a2: `verify cheap: 0 .../check-cheap-1795186460563-1577248.log`, `verify leaf f98a055a24f8d11d66bf9a76001a0573461b95f4: green` (26 s).

## Known limitations

- The S6 recording was made under the website review lane before main's 34ece4cae (repeats-move-to-verify), which drops cross-page repeat judging from review and requires Edit-only page changes. The recorded S6 removed many cross-page repeats, which the current lane leaves to content-writing-verify. The replays still pass. By the recorded-output rule, local S6 is now stale against its current instructions. Re-recording it needs a new grant and is outside this leaf. It is flagged for the reviewing seat and the operator.
- `source_revision` 9e68f093b and the capture commit 3bebe10cb are no longer on the branch after the rebase. They resolve only from this checkout's object store and reflog, so criterion 1 proofs 2 and 3 are valid only in this repository before gc. After merge, the same holds for main, as with the 2026-10-09 revision.
- `capture_command` in the committed meta.json holds a host scratchpad path (`--evidence-root /var/tmp/...`). This is real recorded output and is left as written.

## Handoff

- The first `check.review` move was refused: 21 capture files that run 3 added (`*/captures/{pretool,posttool,subagentstop}-*.json`) had no `Test-Change:` trailer. Fixed with a trailer-only empty commit, a0bf7baa44, which leaves the tree identical to f98a055a2, the verified head.
- `akrogon phase local-recording-tie-rerecord check.review --slot A`: `moved check.review`.

# Pass 4 (implement after B's F1, 2026-11-20)

## Refresh

Rebased from base 31b108679 / head a0bf7baa443f30984d0f3d3e02d604608aff59b8 onto base 36ff9651e0a0f210a4a68a89248d57e455b864ad / head 4b64dfcc7e37c38a608bcc3cba40507e6dfb9c5f. review-pin-test is merged (issues/closed/review-cost-runs/review-pin-test), so grants[3] (N4) is in effect.

## Cheap proofs before the run (head 4b64dfcc7)

- Criterion 4: `check c4-pin-pre: 0 .../check-c4-pin-pre-1795193749018-3545438.log` (5 pass). This passes on the run 3 recording, but B's F1 (S6 recorded under the old website lane) is the reason for re-recording.
- Criterion 2: `check c2-replays-pre-4: 0 .../check-c2-replays-pre-4-1795193761049-3545516.log` (212 pass).

## Grant count

| # | Grant | Bound | Count before | Unit | Outcome |
|---|---|---|---|---|---|
| 4 | readiness.yaml grants[3] (N4) | 1 invocation beyond N1, N2 and N3, 7 sessions | 0 | capture-local.ts invocation | completed exit 0. 7 of 7 sessions: s1 5ae99bcd-ecfa-4995-9d92-772a814a21a0 3.29, s2 ca0c607c-27a2-49e7-b23c-8f7c4c56e14c 0.47, s3 80cf4fb5-4a0c-4a19-96c5-500b3660a2d3 0.88, s4 f489231f-057a-4fc4-abe9-207e7a48845c 1.13, s5 d3d341bd-75f6-47bd-bfca-d16f871adce1 0.57, s6 10a1d6a5-fb7a-4cad-8124-fa9d99830a9d 1.37, s7 f6e80b25-c791-43d0-8dfc-a5e3ca6b31cf 0.63. Total 8.34 USD. Count after: 1 of 1, bound used up. |

## Capture run 4

- Command: `akrogon run-check --leaf <leaf> --name capture-local-4 -- bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local --evidence-root <scratchpad>/local-evidence-4`.
- It ran on the clean head 4b64dfcc7e37c38a608bcc3cba40507e6dfb9c5f. That head holds area-facts-tied-to-topic, local-capture-inputs-stamped, capture-local-keeps-step-output, review-pin-test and the repeats-move-to-verify website lane (34ece4cae).
- It ran from 16:56:23Z to 17:22:13Z (25.8 min). Result: `check capture-local-4: 0 .../check-capture-local-4-1795195333899-3550691.log`.
- S6 plants:
  - `area_fact_year` in `location-pages/summit.md`: "Chatham holds the Fishawack Festival at the start of summer, first held in 1978.", row chatham-02, record 1971.
  - `self_pay_price` in `service-pages/pelvic-floor.md`.
- Cleanup: `absence check: case dir absent=true evidence root absent=true trust entries under root=0`.
- The layout is whole: 7 sessions, meta, scripts, snapshots s1 to s5 and s7, and review/.
- meta.json: `source_revision` 4b64dfcc7, `recorded_at` 2026-11-20T17:22:12.981Z, `claude_version` 2.1.329.

## Branch rebuild to one capture commit

- Problem: the first commit of run 4 (8cd0c3a81a) sat on top of the rebased run 3 recording commit, so the one-commit proof counted 2 (`check c1-one-commit-4: 1`).
- Fix:
  - I rebuilt the branch from base 36ff9651e0 with the 8 non-recording commits cherry-picked.
  - One recording commit, bc79aedd77, carries the tree of 8cd0c3a81a with trailers against the base recording.
  - I dropped the run 3 recording commit and its trailer-only commit.
  - A full-tree `git diff 8cd0c3a81a bc79aedd77` was empty.
- Run 3's recording (made under the old lane, review-B F1) is not on the branch.

## Expectations the run 4 recording made false

Red before: `check c2-replays-4: 1 .../check-c2-replays-4-1795195372986-3808389.log`, 196 pass, 5 fail.

1. `local s1: the planted owner claim is a conflicts row ...`
   - Expected `owner_source` to be `/.spec/shared/business/locations/summit/geo-areas.md`, but got `locations/summit/geo-areas.md`.
   - Real source: `snapshots/s1/business/facts/local.md:38`. Scope `source_path` at :8 uses the same relative form, and `write-research-voc/libraries/local-facts.md:80` names no prefix.
   - Corrected to accept either form of the geo-areas path in 065a88991b, typed in a8273211f1 after a hooks:typecheck TS2769.
   - `check c2-owner-source: 0`.
2. Four allocation cases (3 named plus the area-facts-allocation module load) failed with `no printf '%s' '<json>' feeds the allocate-area-facts.ts pipe`.
   - Real source: the one S4 assistant Bash call sets `P='[...]'`, then runs `printf '%s' "{\"units\":[...$P...]}" | bun .../allocate-area-facts.ts`.
   - `allocateRequestOf` now also reads a double-quoted argument with `$NAME` from earlier single-quoted assignments (e7996750ec). It still runs nothing and refuses any other form.
   - Red then green: my first version also consumed the JSON `}` after `$P`, which made the allocator cases red (`check c2-allocate-fix-4: 1`). Fixed, then `check c2-allocate-fix-4b: 0` (24 pass, including the SAB S2 request).
   - The parsed request is all 4 area-using units with all 7 places, and the real allocator on it reproduces every recorded spec area_facts.

Earlier corrections still hold on run 4:
- Assistant-only lines.
- Removed record-price assertion. Run 4's `review/log.md:19` again removes the $165 line, citing `info.md:24`.
- README S5/S6 rows. Run 4's S5 Open notes name left-out rows, and S6 removed the untied Fishawack plant (`review/log.md:24`).

## Criterion proofs on the final head a8273211f1

- c1:
  - `check c1-meta-4b: 0`
  - `check c1-ancestry-4b: 0`
  - `check c1-one-commit-4b: 0` (commits=1). This uses proof 3's corrected form, anchored on the capture's first commit 8cd0c3a81a, whose parent 4b64dfcc7 equals `source_revision`.
  - Break: `check c1-one-commit-break-4: 1`.
- c2: `check c2-replays-4c: 0 .../check-c2-replays-4c-1795195650544-3853589.log`, 212 pass (12 s).
- c4: `check c4-pin-4b: 0 .../check-c4-pin-4b-1795195650799-3856477.log`, 5 pass. `write-review-copy-pin.test.ts` at head walks `local/recording` with no exemption.
- c3 is for the reviewing seat (paths as in pass 3).
  - Run 4's S5 summit page used new-providence-01 (Murray Hill) in areas-served.
  - S6 rewrote it into the town list ("That includes Murray Hill, a neighborhood that lies mostly in New Providence ...", `review/log.md:26`) and removed Quillmere Hollow from the list (`log.md:25`).
  - Whether that row is tied is the reviewer's verdict.
- `akrogon verify` on a8273211f1: `verify cheap: 0 .../check-cheap-1795195676504-3856608.log`, `verify leaf a8273211f12d53f47994605bdde7d6e57bdc582b: green` (27 s).
  - The first verify on e7996750ec was red: hooks:typecheck TS2769 from my owner_source edit (`check-cheap-1795195614968-3841578.log`). Fixed in a8273211f1.

## Base and head

Base 36ff9651e0a0f210a4a68a89248d57e455b864ad, head a8273211f12d53f47994605bdde7d6e57bdc582b. Main had not moved at implement end.

## Known limitations

- `source_revision` 4b64dfcc7 and the capture commit 8cd0c3a81a resolve only in this checkout's object store after the rebuild, as in pass 3.
- `capture_command` holds a host scratchpad path. This is real recorded output.

# Implementation report: competition-read-skill

Slot A, implement, 2026-11-16. Mode: subagents (waves of up to 3 workers). Base `69d408c764`.

## Refresh

- 2026-11-16 start: fetched `origin`; `origin/main` is `69d408c764`, the same as the base. Rebase was a no-op (`Current branch competition-read-skill is up to date`). Head `433964317f` at the start of wave 1.

## Test correction

- `433964317f` `test: give the crowded Buffalo office enough services to pass the read limit` (`Test-Change:` trailer). The C3 crowded case added 8 extra services. The committed Buffalo phrases give 13 reads at the Buffalo place, so 8 more make 21, under floor(50/2) = 25. The `service_limit` case could never happen. 16 extras make 29. Source: `phrases/buffalo/run/phrases.yaml` (home, 12 services, hubs sharing the city queries).

## Waves

- Wave 1, from `433964317f`: U1 (`2f839e5ce8` -> lane `8006d46c3b`), U2 (`bbe172fbeb` -> `7534d1e16f`), U3 (`781ec58546` -> `a7beb7016e`). Picks clean, worker worktrees removed.
  - U1 worker checks: `u1-hook` 7 pass 1 fail (recorded-input case, needs the capture), `u1-browser` 0, `u1-agent` 0, `u1-schema-bumps` 0 (agent.schema.yaml 2.0.2 -> 2.0.3, required by the gate for any byte change), `u1-typecheck` 0.
  - U2 worker checks: `u2-spine` 0 (C3, C4: 8 pass), `u2-typecheck` 0, `u2-lint` 0. U2 also exported 13 shape helpers from `keyword-research.ts` (keyword only, no logic change), so the new library reuses them instead of a second parser (lesson 135). Accepted.
  - U3 worker checks: `u3-contracts` 0, `u3-scan` 0, `u3-contracts-test` 0 (45 pass), `u3-lint` 0, `u3-typecheck` 0, `u3-skill-case` 1 (blueprint lookup only, U4).
  - Lane after wave 1: `check wave1-hook: 1 .../check-wave1-hook-1794784675777-1910177.log` (7 pass, 1 fail: recorded input); `check wave1-spine: 1 .../check-wave1-spine-1794784678566-1910337.log` (31 pass, 5 fail: C2, C5, C6, C7 x2, all waiting on blueprints or recordings).
- A fix `ca4a2f64cd` `fix: accept a JSON-quoted page output in save-page`: `javascript_tool` may show the returned string JSON-quoted (U2 limitation). `parseRaw` unwraps one string level. Checked by hand (quoted, `{"b":1}`, broken input) and `check a-parse-unwrap: 1 .../check-a-parse-unwrap-1794784694182-1912105.log` (C3, C4 pass; C5 waits on recordings).

## Cheap proof before the first live run (head `cd1efe7b61`)

- `check cheap: 0 .../check-cheap-1794785100349-1929982.log` (configured `checks.cheap`, wall 19 s)
- `check pre-live-hook: 1 .../check-pre-live-hook-1794785110590-1940096.log`: 68 pass, 1 fail (recorded-input case, needs the Buffalo capture). Covers the hook, default-browser-policy, browser-hook-registration, contracts-verify suites.
- `check pre-live-spine: 1 .../check-pre-live-spine-1794785113300-1940373.log`: 33 pass, 3 fail (C2, C5, C7 replay: recordings). C3, C4, C6 and the stage table pass.
- `check blueprint-suite: 0 .../check-blueprint-suite-1794785117223-1941602.log`: 92 pass.
- Wave 2 landed: U4 `3396f0d060` -> `35c7fdaa0c`; U5 `8b39165c1e` -> `cd1efe7b61` (re-committed with `Test-Change:` trailers for `stages.json` and the fixture README). U5 wraps whichever launch `captureStage` gets, so a stub sees the chrome and timeout options too.
- Human-only prerequisite: `list_connected_browsers` shows one Linux Chrome connected and in use (2026-11-16).

## Live captures (grant count lines)

Prior use in earlier artifacts: plan.md records none for both grants.

1. national: grants[0] recorded skill test run, bound 8, count so far 0, unit one run. grants[1] Google result-page loads, bound 1200 for the leaf (and 100 service / 50 town per office per run), count so far 0, unit one page load. Expected about 10 loads.
   - Attempt 1 (head `cd1efe7b61`, 2026-11-15T23:25:43Z-23:26:13Z, wall 30 s): `check capture-reads-national: 1 .../check-capture-reads-national-1794785173062-1943459.log`. Run id `eb8412e9-4552-433f-b491-ddfa332231ac`. The parent session `8627eeb7` called the Skill, and `pretool-skill.ts` blocked it with `model-not-available`: "pinned model claude-haiku-5-5 is not in the effective availableModels list". The skill fork never started, so Chrome and Google were not reached. The parent session's own transcript is at `~/.claude/projects/-var-tmp-...-reads-national-consumer/8627eeb7-....jsonl`. Cause: `capture-shared.ts:52` `ALLOWED_MODELS` (sonnet, opus) is written into each capture consumer's `settings.local.json`. The framework settings set no list, so real builds are not affected. Fix `fdc10735f9`: add `claude-haiku-5-5`.
   - Count after attempt 1: grants[0] 1 of 8 (counted conservatively: a paid parent session ran, the skill session did not); grants[1] 0 of 1200 page loads.
2. national, attempt 2: grants[0] recorded skill test run, bound 8, count so far 1, unit one run. grants[1] page loads, bound 1200, count so far 0, unit one page load.
   - Attempt 2 (head `fdc10735f9`, 2026-11-15T23:27:17Z-23:29:09Z, wall 112 s, session wall 105 s): `check capture-reads-national: 0 .../check-capture-reads-national-1794785349869-1948005.log`, run id `52e2f10f-c063-4197-a69b-b2a0d63cd5d4`. Session `d3c6e942`, cost $0.128 (Sonnet parent $0.101, Haiku reader the rest). Result: 5 planned, 5 ok, 0 failed, no stop. 10 Google page loads, all `pws=0`, no `uule`. The hook allowed the reader (`pretool-browser.json` agent_type `arch-competition-reader`). Recorded to `reads/national/`.
   - Count after: grants[0] 2 of 8; grants[1] 10 of 1200.
3. ecommerce: grants[0] recorded skill test run, bound 8, count so far 2, unit one run. grants[1] page loads, bound 1200, count so far 10, unit one page load.
   - Attempt 1 (2026-11-15T23:29:52Z) refused before launch: `dirty-worktree` (the national recording was uncommitted). No session, no count. National recording committed as `3f335984d4` with one `Test-Change:` trailer per added file.
   - Attempt 2 (head `3f335984d4`, 2026-11-15T23:30:15Z-23:32:27Z, wall 132 s, session wall 124 s): `check capture-reads-ecommerce: 0 .../check-capture-reads-ecommerce-1794785547183-1957678.log`, run id `7a45a194-da06-4abc-98e2-d3b25b845af0`. Session `69c5206f`, cost $0.124. Result: 6 planned, 6 ok, no stop. 12 page loads. Reader allowed (agent_type `arch-competition-reader`).
   - Count after: grants[0] 3 of 8; grants[1] 22 of 1200.
4. buffalo: grants[0] recorded skill test run, bound 8, count so far 3, unit one run. grants[1] page loads, bound 1200 (and 100 service / 50 town per office per run), count so far 22, unit one page load. Expected about 120 loads.
   - Attempt 1 (head `b2d79dd8e5`, 2026-11-15T23:32:43Z-23:33:41Z, wall 58 s): run id `4d9dbd6c-7d5e-455c-9861-44a1192b8ad2`. The first two city reads (`buffalo-new-york-united-states--pest-control`, `--bed-bug-exterminator`) saved `failed` `FOOTER_MISMATCH`, and the page output carried `"f":""`. Stopped with `akrogon stop-run 4d9dbd6c-...`, as the plan says (`check capture-reads-buffalo: 143 .../check-capture-reads-buffalo-1794785621530-1963182.log`). This is incomplete evidence. Nothing was recorded into the fixture tree. It used 3 page loads.
   - Diagnosis (G1): one main-session page load of the same URL in the operator's Chrome (`pest control`, Buffalo place-name `uule`, `pws=0`). `#footcnt` innerText line 2 is "Buffalo, New York - From your IP address", and the dash sits between U+00A0 characters (char codes 107,160,45,160,70). `includes(' - ')` never matches it, and `/\s-\s/` does. Tab closed.
   - In-branch fix `ff03752670` `fix: match the footer place line around non-breaking spaces`: `CITY_JS` finds the line with `/\s-\s/`, and `buildRead` cuts the saved footer with the same pattern (`competition-reads.ts:317`). It feeds every city read: Buffalo, buffalo-rerun, criterion 2, and the criterion 7 replay. `check footer-nbsp-fix: 0 .../check-footer-nbsp-fix-1794785709998-1970465.log` (C3, C4, C5: 12 pass). `skills:typecheck` passes. Fail-before evidence is this stopped run, and pass-after is the Buffalo recording below.
   - Count after: grants[0] 4 of 8 (the stopped run reached a paid session); grants[1] 26 of 1200 (3 in the run plus 1 diagnosis load).
5. buffalo, attempt 2: grants[0] recorded skill test run, bound 8, count so far 4, unit one run. grants[1] page loads, bound 1200, count so far 26, unit one page load. Expected about 120 loads.
   - Attempt 2 (head `ff03752670`, 2026-11-15T23:35:27Z-23:39:10Z, wall 223 s, session wall 215 s): `check capture-reads-buffalo: 0 .../check-capture-reads-buffalo-1794785950294-1971789.log`, run id `8c24541a-abfb-4f35-ab75-6fe1e0494124`. Session `6da3130c`, cost $0.150. The footer fix holds live: every city read saved `ok`, with footer "Buffalo, New York". After 8 reads (16 loads), `wasp-nest-disposal` page 1 saved, and page 2 returned Google's `/sorry` CAPTCHA page. The reader stopped as designed: it ran the save with `{"b":1}`, `stop.yaml` was written, and it never retried, solved or bypassed the page. It closed its tab and ran `report-reads`: planned 60, ok 8, failed 0, skipped 52, unread 3 (`town_limit`), with skipped reads listed per page. The log says `result: PARTIAL`. 18 page loads.
   - The capture driver recorded this CAPTCHA-stopped run into `reads/buffalo/`. It is not a criterion-2 recording, so A moved it out of the fixture tree, unchanged, to `implementation/evidence/buffalo-attempt-2-captcha/` (no email found in it). It is real evidence for the CAPTCHA stop and the per-page skipped count (C3's behaviour, on live Google).
   - Count after: grants[0] 5 of 8; grants[1] 44 of 1200.

## Operator blocker: Google CAPTCHA (2026-11-15T23:38:49Z)

- Input: the operator's single signed-in Chrome, connected to claude-in-chrome (design "Shared resource"; readiness stop_line: "stop at the first CAPTCHA or unusual-traffic page with no retry, solve or bypass").
- Attempted operation: `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo` (criterion 2, first of two back-to-back fresh runs), run `8c24541a-abfb-4f35-ab75-6fe1e0494124`.
- Identity reference: the operator's own Google session in Chrome "Browser 1" (Linux, device `933f4a5c-...`). The searches show in the operator's Google activity.
- Error: Google answered `https://www.google.com/search?q=wasp%20nest%20disposal&...&start=10` with its `/sorry` unusual-traffic page. That was page load 44 for the leaf, about 13 minutes after the first national load at 23:27.
- Owner: operator. Next action: the operator decides when Chrome is clear of the block and re-dispatches implement. The resumed pass runs `buffalo` then `buffalo-rerun` back to back, then the C2/C7 proofs, the condition reds, `akrogon verify` and the review move.
- Exact operator action: (1) In the same Chrome, open a normal Google search by hand and confirm it shows results, not a CAPTCHA. Solving any CAPTCHA by hand is your choice. Claude never does. (2) Keep Chrome connected to claude-in-chrome. (3) Re-run `implement-issue competition-read-skill slot=A phase=implement leaf=<this leaf>`.
- R1 grant headroom: grants[0] has 3 of 8 runs left and criterion 2 needs 2 back-to-back runs, so one more CAPTCHA would leave too few for a pair. Raising grants[0] is the operator's call.
- R2 block rate: the design allows back-to-back searches with no pause ("one search at a time"). Google blocked after 44 loads in about 13 minutes across four runs, and one Buffalo run alone is about 120 loads. A pause between searches would change the read process. The design does not name one, so A did not add one. Whether to add one is the operator's call.

## State at the stop (head `ff03752670`)

- Landed: U1-U5, the parse unwrap `ca4a2f64cd`, the Haiku allow-list `fdc10735f9`, the footer fix `ff03752670`, national `3f335984d4` and e-commerce `b2d79dd8e5` recordings.
- Green: cheap checks (head `cd1efe7b61`), blueprint suite and C6 (`cd1efe7b61`), C3, C4 and C5 (`ff03752670`, C5 on the real national and e-commerce recordings), and the stage-3 table row.
- Waiting on the Buffalo recordings: C1 recorded-input case (reads `reads/buffalo/session/captures/pretool-browser.json`; the national and e-commerce captures already show agent_type `arch-competition-reader` allowed live), C2, and the C7 replay.
- Not yet run: the condition-case reds at implement end, `akrogon verify` on the final head, and the N7 foreign-footer grep (no failed city read exists in any committed recording).

## Phase state at the stop

- `akrogon phase competition-read-skill failed --reason "operator blocker: Google CAPTCHA ..." --slot A` was refused: "Leaf is failed. A seat cannot resume it. Operator recovery omits --slot after the blocker is resolved. Reason: seat A ended 3 turns without reporting". The watchdog had already failed the leaf, because A ended turns while waiting on the background national and Buffalo captures. The CAPTCHA blocker above is the open item for operator recovery: run `akrogon phase competition-read-skill implement` without `--slot` once Chrome is clear, then re-dispatch.

## Resumed pass (2026-11-16)

- Operator recovery observed: `akrogon status` shows phase `implement` again. Refresh: fetched `origin`; `origin/main` is still `69d408c764`, which is the merge base, so there was no rebase. Head `ff03752670`.
- Human-only prerequisite: `list_connected_browsers` shows "Browser 1" (Linux, in use) connected.
6. buffalo, attempt 3 (first of the criterion-2 pair): grants[0] recorded skill test run, bound 8, count so far 5, unit one run. grants[1] page loads, bound 1200 (and 100 service / 50 town per office per run), count so far 44, unit one page load. Expected about 120 loads.
   - Attempt 3 (head `ff03752670`, 2026-11-16T03:29:27Z-03:37:02Z, wall about 7.5 min, session wall 446 s): `check capture-reads-buffalo: 0 .../check-capture-reads-buffalo-1794800222573-2228751.log`, run id `36466f39-22e6-4c44-b51e-ad377055bd00`. Cost $0.208. 22 reads saved `ok` (all Buffalo city reads, then Niagara Falls and Sanborn starts and the first towns), failed 0. At `kenmore-new-york-united-states--pest-control` page 2 (2026-11-16T03:36:36Z) Google returned its CAPTCHA page again. The reader stopped as designed: report planned 60, ok 22, failed 0, skipped 38, unread 3, skipped listed per page, log `result: PARTIAL`, with no retry after the block. The transcript shows 47 Google search loads. One `wasp-nest-disposal` page 2 batch was sent twice before the CAPTCHA (the first call returned no page output). That is not a CAPTCHA retry, and both loads are counted. The driver recorded this stopped run into `reads/buffalo/` again. A moved it unchanged to `implementation/evidence/buffalo-attempt-3-captcha/`, with no email address in it.
   - Count after: grants[0] 6 of 8; grants[1] 91 of 1200.

## Operator blocker: Google CAPTCHA, second time (2026-11-16T03:36:36Z)

- Input: the operator's single signed-in Chrome "Browser 1" (Linux, device `933f4a5c-...`), connected to claude-in-chrome.
- Attempted operation: `akrogon run-check --name capture-reads-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo`, run `36466f39-...`, the first of criterion 2's two back-to-back fresh runs.
- Identity reference: the operator's own Google session in that Chrome. The searches show in the operator's Google activity.
- Error: Google answered `kenmore` `pest control` page 2 (Kenmore place-name `uule`, `pws=0`, `start=10`) with its CAPTCHA page. That was the 46th load of the run and about 7 minutes in. The previous block came after 44 leaf loads in about 13 minutes.
- Criterion: 2 red, because a full Buffalo run needs about 120 Google loads and Google blocks this Chrome after about 45 back-to-back loads. Two blocks in two sittings show the pair cannot finish under the current design.
- Owner: operator. A cannot change this within the leaf. The fix is either a design change (a pause or spread between searches, which the design does not name, R2) or a criterion change (a smaller Buffalo set for criterion 2). Both are locked decisions. grants[0] has 2 of 8 runs left, which is exactly one pair with no margin (R1).
- Exact operator action: (1) Decide R2: add a fixed pause between searches to the read design (A's suggestion: a delay in the reader's step loop, sized so that 120 loads spread past the observed block rate), or narrow criterion 2 to a Buffalo subset under about 40 loads per run. (2) Decide R1: raise grants[0] if more than one more pair is wanted. (3) In the same Chrome, confirm a normal Google search shows results. (4) Run `akrogon phase competition-read-skill implement` without `--slot`, then re-dispatch implement.
- State: worktree clean at `ff03752670`. C1's recorded-input case, C2 and the C7 replay still wait on a committed Buffalo recording. The two partial runs in `implementation/evidence/` are live evidence for C3's CAPTCHA stop and the per-page skipped counts.

## Resumed pass after N13 (2026-11-16)

- Operator decision: approvals/n13.md, "O1, slow down": add a fixed pause between Google loads, keep criterion 2's Buffalo set, grants unchanged. Phase `implement` was observed again. Refresh: `origin/main` is still `69d408c764`, so there was no rebase. Head `ff03752670`.
- Google check (blocker step 3, also asked by watch t6): one main-session load in "Browser 1", `pest control`, `hl=en&gl=US&pws=0`, no `uule`. Page JS returned `{"p":"www.google.com/search","captcha":false,"results":13}`, and the tab was closed. Count: grants[1] 92 of 1200.
- In-branch change `da54925ec1` `feat: pause between Google loads in the competition read loop` (plan Implementation notes N13). It adds the new `wait-next.ts`, `pauseLeftMs` and `nextCommand` in `competition-reads.ts`, makes `save-page.ts` print the wait-next command, updates read-google.md step 4.3, and adds the `google_load_pause_seconds: 30` setting plus its shape key. It feeds every live read: the Buffalo pair for criterion 2 and the criterion 7 replay. The recorded plans and reports do not change, because the pause is not in the plan.
  - A first try put the wait in `next-read.ts`. `check n13-spine: 1 .../check-n13-spine-1794816138333-2514438.log` showed C3 timing out at 5 s, because the targeted route's first `next-read` came right after saves. A moved the wait into `wait-next.ts`, which only save-page's printed command calls.
  - `check n13-spine: 1 .../check-n13-spine-1794816173072-2516550.log`: 34 pass, 2 fail (C2 and C7 replay, both waiting on the Buffalo recordings). C3, C4 and C5 pass.
  - `check n13-keyword: 0 .../check-n13-keyword-1794816142688-2515906.log` (25 pass). `skills:typecheck` and `hooks:typecheck` pass. `check cheap: 0 .../check-cheap-1794816244786-2519079.log`. biome on the changed scripts shows only the existing `node:` import and non-null style notes.
  - Hand check on a temp national run: after one saved page, `wait-next.ts` printed the page 2 step after 30 s and `next-read.ts` after 0 s.
7. buffalo, attempt 4 (first of the criterion-2 pair): grants[0] recorded skill test run, bound 8, count so far 6, unit one run. grants[1] page loads, bound 1200 (and 100 service / 50 town per office per run), count so far 92, unit one page load. Expected about 120 loads and about 90 minutes.
   - Attempt 4 (head `da54925ec1`, 2026-11-16T08:04:40Z-08:05:19Z, wall 39 s): `check capture-reads-buffalo: 1 .../check-capture-reads-buffalo-1794816318306-2530572.log`, run id `a3a5988e-bf82-42bf-b6b1-938526014b87`. Error: `CaptureError: ... competition/reads-plan.yaml was not written by the arch-extract-competition-data session`. Cause, from the consumer transcript `~/.claude/projects/-var-tmp-...-run-WLK1WG-ia-spine-reads-ZLxCBM-reads-buffalo-consumer/8e45af83-....jsonl` and its subagent `agent-a1e5edf4b9547f85a.jsonl`: the Haiku reader called `Read /.spec/workspaces/website/orchestrator/handoffs/competition-research.json` from the filesystem root. It then looked in `.spec/orchestrator/handoffs/`, which does not exist, and returned `HALT: MISSING_INPUT: handoff_path`. It loaded no Chrome tool and no Google page. The run-check temp root holding the driver's failure evidence was removed at exit, so only the transcripts remain. The 5 earlier sessions resolved the same path. This is a reader slip on the shared "Read the handoff JSON from `$ARGUMENTS`" line.
   - In-branch fix `879d9d1cbe` `fix: say that /.spec handoff paths are repo-root relative`: one clause in SKILL.md. `check skill-path-note: 0 .../check-skill-path-note-1794816379167-2533636.log` (skills typecheck, contracts-verify 45 pass), `check cheap: 0 .../check-cheap-1794816403575-2533987.log`. Its live proof is the next Buffalo session.
   - Count after: grants[0] 7 of 8 (the session reached a paid model, so it counts whatever the outcome); grants[1] 92 of 1200.

## Operator blocker: grants[0] cannot cover criterion 2's pair (2026-11-16T08:05Z)

- Input: readiness.yaml grants[0], "at most 8 recorded skill test runs, counting every invocation of the leaf's skill that reaches a paid model session, whatever its outcome".
- Attempted operation: criterion 2's two back-to-back Buffalo runs, `akrogon run-check --name capture-reads-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo` then `--case buffalo-rerun`.
- Identity reference: the operator's Claude subscription through the seat harness, and the operator's Chrome "Browser 1" for the Google reads.
- Error: 7 of 8 runs are used (attempts: national x2, ecommerce, buffalo x4). Criterion 2 needs 2 more fresh runs in one sitting, and only 1 is left. A does not start a pair it cannot finish.
- Owner: operator. N13 (approvals/n13.md) left grants[0] unchanged, and the operator did not raise it.
- Exact operator action: (1) Raise grants[0] by at least 1, so the pair fits (bound 9). A suggests 10, which gives one spare run against another CAPTCHA or reader slip. Record it the way limits-x2.md and n13.md were recorded. (2) Keep Chrome connected. The plain Google search before attempt 4 showed results. (3) Run `akrogon phase competition-read-skill implement` without `--slot`, then re-dispatch implement.
- Ready at the stop: head `879d9d1cbe`, worktree clean. The N13 pause is landed (30 s between loads, about 90 minutes per Buffalo run, inside criterion 2's two-hour sitting) and so is the path fix. The resumed pass runs `buffalo`, then `buffalo-rerun`, then C1, C2 and the C7 replay, the condition reds, `akrogon verify` and the review move.

## Resumed pass after N14 (2026-11-16)

- Operator decision: approvals/n14.md, "Yes, allow it. 20-30 is okay, we need to get it done.", so grants[0] is now 30 (readiness.yaml). Phase `implement` was observed again. Refresh: `origin/main` is still `69d408c764`, so there was no rebase. Head `879d9d1cbe`.
8. buffalo, attempt 5 (first of the criterion-2 pair): grants[0] recorded skill test run, bound 30, count so far 7, unit one run. grants[1] page loads, bound 1200 (and 100 service / 50 town per office per run), count so far 92, unit one page load. Expected about 120 loads and about 90 minutes.
   - Attempt 5 (head `879d9d1cbe`, 2026-11-16T08:14:49Z-08:18:31Z, wall about 3.7 min): `check capture-reads-buffalo: 1 .../check-capture-reads-buffalo-1794817110283-2558299.log`, run id `c0d65690-8f6b-4b9a-9077-6abc31ffa962`. Error: `... competition/report.yaml was not written`. Transcript: `~/.claude/projects/-var-tmp-...-run-NDIlvs-ia-spine-reads-vsinjV-reads-buffalo-consumer/e1888eec-....jsonl` and subagent `agent-af5dc6be4d5283efa.jsonl`. The path fix held: the reader found the handoff. The N13 pause held: save-page printed the `wait-next` command each time and the reader ran it before every load. It saved 2 reads, `pest-control` and `bed-bug-exterminator`, both pages ok. At `cockroach-exterminator` page 1, the consumer session's automatic permission check refused `browser_batch` with no verdict ("not a judgment that the action is unsafe ... a later call may get a verdict"). The reader closed its tab, logged `HALT: TOOL_BLOCKED`, did not retry, and built no report. No CAPTCHA appeared. The driver recorded nothing into the fixture tree. 4 Google loads; the refused call never ran.
   - Count after: grants[0] 8 of 30; grants[1] 96 of 1200.
9. buffalo, attempt 6 (first of the criterion-2 pair, re-run after the transient permission-check refusal, with no change): grants[0] recorded skill test run, bound 30, count so far 8, unit one run. grants[1] page loads, bound 1200, count so far 96, unit one page load. Expected about 120 loads and about 90 minutes.
   - Attempt 6 (head `879d9d1cbe`, 2026-11-16T08:19:04Z-08:29Z, run id `5d5615f3-b13e-4047-936d-8f995de0be11`): stopped with `akrogon stop-run` on the operator's "O2" instruction relayed by watch t6 (`check capture-reads-buffalo: 143 .../check-capture-reads-buffalo-1794817744867-2564470.log`). This is incomplete evidence, and the operator accepted discarding it. It made 14 Google loads with no CAPTCHA. No reader process was left, and nothing was recorded into the fixture tree.
   - Count after: grants[0] 9 of 30; grants[1] 110 of 1200.
- In-branch change `f9fc510806` `chore: set the Google load pause to 15 seconds` (operator O2): the settings value and its source, plus read-google.md. `check n13-15s-spine: 1 .../check-n13-15s-spine-1794817773850-2589867.log` (only C2 and C7 fail, waiting on the Buffalo recordings), `check n13-15s-keyword: 0 .../check-n13-15s-keyword-1794817774065-2591141.log`.
10. buffalo, attempt 7 (first of the criterion-2 pair, 15 s pause): grants[0] recorded skill test run, bound 30, count so far 9, unit one run. grants[1] page loads, bound 1200, count so far 110, unit one page load. Expected about 120 loads and about an hour.
   - Attempt 7 (head `f9fc510806`, 2026-11-16T08:29:4xZ-08:43:14Z, wall about 13.5 min, session wall 799 s): `check capture-reads-buffalo: 0 .../check-capture-reads-buffalo-1794818594118-2591821.log`. Cost $0.179. With the 15 s pause (about 2 loads a minute), 13 reads saved `ok` and failed 0. At `alden-new-york-united-states--pest-control` page 2 (2026-11-16T08:42:35Z) Google returned its CAPTCHA page. The reader stopped as designed: planned 60, ok 13, skipped 47, unread 3, skipped listed per page, and no browser call after the STOP line. 29 Google loads (one batch sent twice before the stop). The driver recorded the stopped run into `reads/buffalo/`. A moved it unchanged to `implementation/evidence/buffalo-attempt-7-captcha/`, with no email address in it.
   - Count after: grants[0] 10 of 30; grants[1] 139 of 1200.

## Operator blocker: Google CAPTCHA, third time, with the pause (2026-11-16T08:42:35Z)

- Input: the operator's Chrome "Browser 1" and its Google session (stop_line: stop at the first CAPTCHA, no retry, solve or bypass).
- Attempted operation: `akrogon run-check --name capture-reads-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo`, the first of criterion 2's pair, with the 15 s N13/O2 pause.
- Identity reference: the operator's own Google session. The searches show in its activity.
- Error: a CAPTCHA at about load 28 of the run, at 2 loads a minute. Earlier blocks came at 44 loads (sitting 1, about 3.4 a minute), 46 (about 6.6 a minute) and now 28 (2 a minute). Slowing down did not delay the block. It came sooner, after 139 leaf loads today. This points to Google flagging this browser or IP for the day, not to a per-minute rate.
- Criterion: 2 red. A Buffalo run needs about 120 loads and a pair about 240 in one two-hour sitting. Google now blocks this Chrome after 28-46 loads.
- Owner: operator. A cannot change this inside the leaf. The safety line rules out every workaround (no solving, retry, proxies, IP rotation or fingerprint changes).
- Exact operator action, choose one: (O1) Wait until Google clears the flag (for example the next day), then confirm a normal search shows results and re-dispatch. A keeps the 15 s pause, or a longer one if you say so. (O2) Narrow criterion 2 to a Buffalo subset small enough for both runs to fit under the observed block point (for example the 13 Buffalo city reads, about 26 loads per run). That is a criterion change, so it is your decision. After either one, run `akrogon phase competition-read-skill implement` without `--slot`, then re-dispatch implement.
- State: head `f9fc510806`, worktree clean. The three partial runs (attempts 2, 3 and 7) in `implementation/evidence/` are live evidence for C3's CAPTCHA stop and the per-page skipped counts.

## Resumed pass, operator retry at 30 s (2026-11-16)

- Operator instruction relayed by watch t6: "retry now, let's do 30 second between searches. Make sure to use the new browser I had just opened." Phase `implement` was observed. Refresh: `origin/main` is still `69d408c764`, so there was no rebase.
- In-branch change `fbb9743a0c` `chore: set the Google load pause back to 30 seconds` (settings value and source, read-google.md). `check n13-30s-keyword: 0 .../check-n13-30s-keyword-1794821050369-2658843.log`. The spine reads the pause only through `wait-next`, so `check n13-15s-spine` still stands for the code. Only the value changed.
- Browser: `list_connected_browsers` shows exactly one, "Browser 1" (Linux, device `933f4a5c-...`, reconnected at 1794820970398 ms, in use). Neither A nor the reader can pick another.
- Google check: one main-session load, `pest control`, `hl=en&gl=US&pws=0`, which returned `{"p":"www.google.com/search","captcha":false,"results":13}`. Tab closed. Count: grants[1] 140 of 1200.
11. buffalo, attempt 8 (first of the criterion-2 pair, 30 s pause): grants[0] recorded skill test run, bound 30, count so far 10, unit one run. grants[1] page loads, bound 1200, count so far 140, unit one page load. Expected about 120 loads and about 90 minutes.
   - Attempt 8 (head `fbb9743a0c`, run id `9eaebaae-839f-4da3-a02a-4661dd6e536c`, 2026-11-16T09:24:35Z-09:28:11Z): the host rebooted at 09:28:42Z and killed the run. The run-check printed no `check` line. Recovery record: `implementation/cleared-9eaebaae-839f-4da3-a02a-4661dd6e536c.md`. 5 Google loads, 39 s apart, no CAPTCHA. Nothing was recorded. This is incomplete evidence.
   - Count after: grants[0] 11 of 30; grants[1] 145 of 1200.

## Resumed pass after the reboot (2026-11-16T09:35Z)

- Refresh: fetched `origin`. `origin/main` is still `69d408c764`, the merge base, so there was no rebase. Head `fbb9743a0c`, worktree clean.
- Browser: `list_connected_browsers` shows one, "Browser 1" (Linux, device `933f4a5c-...`, reconnected at 1794821419514 ms after the reboot, in use).
- Operator instruction relayed by t1xw from watch t6: the browser to use is the Ivan profile window. Check: `tabs_context_mcp` reaches only "Browser 1" (the one connected extension instance). With `createIfEmpty`, it opened a window holding one empty new tab. One main-session load, `pest control`, `hl=en&gl=US&pws=0`, gave `{"captcha":false,"results":13,"signedIn":true,"accountHasIvan":true}`. The check returned only booleans, never the account text. The tab was closed. So the tools reach the Ivan profile, and 30 s stays (`fbb9743a0c`). Count: grants[1] 146 of 1200.
12. buffalo, attempt 9 (first of the criterion-2 pair, 30 s pause): grants[0] recorded skill test run, bound 30, count so far 11, unit one run. grants[1] page loads, bound 1200 (and 100 service / 50 town per office per run), count so far 146, unit one page load. Expected about 120 loads and about 80 minutes.
   - Attempt 9 (head `fbb9743a0c`, run id `1843a964-db25-4002-9665-1a1f2c6e969d`, 2026-11-16T09:34:5xZ-09:54:22Z, wall about 20 min): stopped with `akrogon stop-run 1843a964-...` on the operator's HOLD, which the chart door t1tm relayed through t1xr: "Do not start any Google read or Buffalo capture run ... If a run is already in progress, stop it at the next safe point". `check capture-reads-buffalo: 143 .../check-capture-reads-buffalo-1794822861213-29723.log`. This is incomplete evidence. Consumer transcript: `~/.claude/projects/-var-tmp-akr-1000-6855-f3f7123b-run-k1kQOG-ia-spine-reads-B4pous-reads-buffalo-consumer/`. 31 Google loads at the 30 s pause (09:34:59Z-09:54:20Z, about 37 s per load) with no CAPTCHA. The last load was the Cheektowaga `pest control` page 1. No reader or capture process is left. The evidence root `run-k1kQOG` is removed, the worktree is clean, and nothing was recorded into the fixture tree. The reader's tab (id 1948249969) may still be open in the Ivan profile window. It belonged to the stopped session, which this session cannot close.
   - Count after: grants[0] 12 of 30; grants[1] 177 of 1200.

## Hold (2026-11-16T09:54Z)

- Instruction: the operator, through the chart door t1tm and relayed by t1xr. HOLD all Google reads and Buffalo captures, because the operator is cutting the read scope (fewer searches per service, fewer services) and the door is re-charting criterion 2 and the read set. Commit nothing new to the read design. Wait for the revised contract.
- State: head `fbb9743a0c`, worktree clean, branch on `origin/main` `69d408c764` (no rebase needed at 09:35Z). No phase move was made. The leaf stays in `implement`.
- Landed: U1-U5, `ca4a2f64cd` parse unwrap, `fdc10735f9` Haiku allow-list, `ff03752670` footer NBSP fix, `da54925ec1` N13 pause (`wait-next.ts`), `879d9d1cbe` handoff path note, `fbb9743a0c` pause 30 s, national `3f335984d4` and e-commerce `b2d79dd8e5` recordings.
- Green: cheap checks, blueprint suite, C3, C4, C5 (on the real national and e-commerce recordings), C6, and the stage-3 table row.
- Waiting on a committed Buffalo pair: the C1 recorded-input case, C2 and the C7 replay for buffalo and buffalo-rerun. A re-chart of the read set changes the D6/D7 plan, so the C7 plan equality for every case and the C3 crowded fixture need re-checking against it.
- Live evidence so far: CAPTCHA blocks at 44, 46 and 28 loads (attempts 2, 3, 7, kept in `implementation/evidence/`). No block in attempt 8 (5 loads) or attempt 9 (31 loads) at the 30 s pause in the Ivan profile after the reboot.
- Grants used: grants[0] 12 of 30 runs, grants[1] 177 of 1200 page loads.
- 2026-11-16T09:56Z re-prompt: the revised contract has not landed. `brief.md`, `design.md` and `readiness.yaml` are unchanged since 2026-11-15/16 morning. The re-chart fork `issues/chart/ia-revamp/forks/read-scope.md` is open, with slots A-C written and slot D still running. HOLD stands, so A made no Google load, run, commit or phase move.

## Resumed pass after the attempts failure (2026-11-16T09:57Z)

- Failure cause: at 09:55:03Z the leaf moved to `failed` with `attempts` ("seat A ended 4 turns without reporting"). Three of those turns were the reboot's triple start (akrogon#137), and one was the HOLD turn end. No leaf code caused it, so A has nothing to fix in the branch. Phase `implement` was observed again (09:56:26Z).
- Operator instruction relayed by t1xw from watch t1xw chat: "it failed. See what made it fail, and fix it, and then continue from where we stopped." It was given after the operator saw the HOLD report. t1xw also says the t1xr HOLD is not in force. A resumes the Buffalo pair at 30 s in the Ivan profile. While a run is in flight, A waits on it inside the turn and does not end turns.
- Refresh: fetched `origin`. `origin/main` is still `69d408c764`, so there was no rebase. Head `fbb9743a0c`, worktree clean.
- Browser check: only "Browser 1" is connected, and `tabs_context_mcp` opened a window with one empty new tab. One load, `pest control`, `hl=en&gl=US&pws=0`, gave `{"captcha":false,"results":13,"signedIn":true,"accountHasIvan":true}`. The tab was closed. Count: grants[1] 178 of 1200.
13. buffalo, attempt 10 (first of the criterion-2 pair, 30 s pause): grants[0] recorded skill test run, bound 30, count so far 12, unit one run. grants[1] page loads, bound 1200 (and 100 service / 50 town per office per run), count so far 178, unit one page load. Expected about 120 loads and about 75 minutes.
   - Attempt 10 (head `fbb9743a0c`, run id `fefdfe4d-9055-47e8-ae94-f96bc431b960`, 2026-11-16T09:57:26Z-09:59:26Z): stopped from outside A's session, with exit 143 at 09:59:26Z. `check capture-reads-buffalo: 143 .../check-capture-reads-buffalo-1794823165134-84207.log`. Then came an operator order from the chart door, relayed by t1xr: "stop it now" ... "Do not resume until the door or watch sends that contract." This is incomplete evidence. 3 Google loads, with no CAPTCHA. No capture process is left, the worktree is clean, and nothing was recorded. The reader's tab may still be open in the Ivan profile window.
   - Count after: grants[0] 13 of 30; grants[1] 181 of 1200.

## Stop order (2026-11-16T09:59Z)

- Order: the operator, typed in chart door t1xr: stop the Buffalo capture, start no Google load, and wait for the revised read-scope contract from the door or watch. This replaces t1xw's resume relay.
- State: head `fbb9743a0c`, worktree clean, phase `implement`, no phase move. Everything else is as in "Hold (2026-11-16T09:54Z)" above. Grants used: grants[0] 13 of 30, grants[1] 181 of 1200.

## Operator blocker: criterion 2 and the read set are being re-charted (2026-11-16T10:00Z)

- Input: brief criterion 2 and design D6/D7, the Buffalo read set (60 reads, 120 loads, back-to-back pair). These are locked decisions. The operator ordered them cut ("stop it now"; the read scope is being cut, a revised contract will follow), typed in chart door t1xr. Fork: `issues/chart/ia-revamp/forks/read-scope.md`. Slots A-D are written, and no decision is recorded yet.
- Attempted operation: the criterion-2 Buffalo pair, `akrogon run-check --name capture-reads-buffalo -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo` then `--case buffalo-rerun`. It is stopped by the order (attempts 9 and 10 above).
- Identity reference: the operator's Chrome "Browser 1" (Ivan profile, device `933f4a5c-...`) and its Google session. Operator Claude subscription for grants[0].
- Error: none from a tool. The operator's stop order stands until the revised contract arrives. This re-prompt (2026-11-16T09:59:52Z) found `brief.md`, `design.md`, `readiness.yaml` and `approvals/` unchanged.
- Owner: operator and the chart door. Next action: the door records the read-scope decision and updates this leaf's brief criterion 2, design read set and readiness. The operator then runs `akrogon phase competition-read-skill implement` without `--slot` and re-dispatches implement. A then applies the new read set (plan correction, D6/D7 code, C3/C7 fixtures as the contract requires), re-records national, e-commerce and Buffalo as needed, and finishes proofs, `akrogon verify` and the review move.
- Exact operator action: (1) Settle `forks/read-scope.md` and write the revised criterion 2 and read set into this leaf's `brief.md`/`design.md`. (2) Run `akrogon phase competition-read-skill implement`. (3) Re-dispatch implement.
- State: head `fbb9743a0c`, worktree clean. Grants used: grants[0] 13 of 30, grants[1] 181 of 1200.

## Revised contract received (2026-11-16)

- Chart door t1xr: `brief.md`, `design.md` and `readiness.yaml` are revised. The leaf is now blocked by `keyword-intent-geo`. Until it merges: no Google loads and no code changes. After the merge: one rebase per design "Rebase (K20)".
- grants[1] count: 183 of 1200, which includes the door's 2 proof loads (HP2, HP5). grants[0]: 13 of 30.
- State: phase `failed` (A's blocker stop), head `fbb9743a0c`, worktree clean. A makes no move until the door or operator reopens the leaf after `keyword-intent-geo` merges.

## Implement pass after the read-scope cut (2026-11-16)

- Refresh: fetched `origin`. `origin/main` is `d35f2003ad`, equal to `AKROGON_BASE`. The branch is already on it (K20 rebase in plan.synthesis), so no move. Head `ae75c18fbd`.
- Mode: `subagents`. Wave 1 holds U6, U7 and U8 (plan.md "Units and waves"). Briefs `brief-6.md`, `brief-7.md`, `brief-8.md`. Worker worktrees `<worktree_store>/competition-read-skill-u6`, `-u7` and `-u8`, detached at `ae75c18fbd`.
- U7 returned `21a4459d0d`. Picked as lane commit `c6decbf32d`, and the worktree was removed. Worker checks:
  - `contracts` 0, `skills-scan` 0, `criterion-8` 0 (3 pass)
  - `lint` 1, at `ia-spine.test.ts:1722` (biome `useIterableCallbackReturn`), in A's test commit
- A lint fix, a test commit with a `Test-Change:` trailer: `forEach` became `for-of` in the criterion 2 page check, with no expectation change. `check lane-lint: 0 .../check-lane-lint-1794857502364-1082804.log`.
- U8 returned `efe92eba74`. Picked as `98befb84e3`, and the worktree was removed. Worker checks:
  - `u8-help` 0; `u8-buffalo-rerun` 1 and `u8-resume-national` 1, both refusals as expected
  - `u8-stub-check` 0, with only the launch stubbed: stop, resume, second stop, resume to done, all layouts ok
  - `u8-hooks-typecheck` 0; `u8-lint-owned` 0; `u8-lint` 1 on the same `ia-spine.test.ts:1722` error, already fixed on the lane
  - The resolver takes the overlay `route: targeted`.
  - Limitation: a resumed `session/` keeps only the last attempt's handoff and draft. Earlier attempts' transcripts and the first `pretool-browser.json` carry over.
- U6 returned `5d5c0a8f7c`. Picked as `b7b93ac366`, and the worktree was removed. Worker check: `stage3-targeted` 0 (criteria 2, 4, 5, 6, 10 and kig-c9).
- Lane after wave 1, head `b7b93ac366`:
  - `check lane-spine: 1 .../check-lane-spine-1794858651762-1111071.log`: 50 pass, 3 fail. The fails are criteria 3, 7 and 9 replay, which need the recordings (ENOENT or stale).
  - `check lane-typecheck: 0 .../check-lane-typecheck-1794858659688-1113818.log`
  - `check lane-lint2: 0 .../check-lane-lint2-1794858661140-1114069.log`

### Condition reds at implement end (head `b7b93ac366`)

Each edit was temporary, applied to `competition-reads.ts` and discarded with `git checkout`:

| condition (criterion) | violating edit | red | log |
|---|---|---|---|
| home and city share one id (2) | home query + " home" | read list `toEqual`, Received +5 | `check-cond-home-own-id-1794858687726-1114540.log` |
| a differing hub is `hub_term` (2) | every hub planned as a read | read list `toEqual`, Received +10 | `check-cond-hub-new-reads-1794858687948-1114655.log` |
| old read parses (10) | `titles` required | `report-reads: READ_INVALID: ...payroll-tax-filing.yaml: titles: must be a list` | `check-cond-titles-required-1794858688319-1114769.log` |
| raw stays open (10) | strict `object` for `RAW_SHAPE` | extra-key save red (page 1 saved `RAW_INVALID`, page 2 `PENDING_MISSING`) | `check-cond-raw-strict-1794858688723-1114967.log` |
| names competition reads (10) | `fieldInvalid` for the plan | `Expected to contain: "competition reads"`, Received `... rerun keyword research` | `check-cond-plan-keyword-refusal-2-1794858701316-1115621.log` (first try `-1794858688954-1115189.log` crashed on the missing import) |
| footer mismatch saved failed (6) | footer check removed | bad-footer read never saved failed (ENOENT on its read file) | `check-cond-no-footer-check-1794858689378-1115305.log` |

- The C5 conditions from the first plan (saved reads stay, the stop, failed reads not re-read, pending not saved) still pass. Their code paths in `save-page.ts` are unchanged, so the first plan's reds still apply.
- C3 "no path reaches the cut" and C9 "recorded inputs current" are observed on the recordings.

### Live captures after the cut (grant count lines)

- Human-only prerequisite checked: `list_connected_browsers` shows one Linux "Browser 1", device `933f4a5c-50b0-4bcc-82bb-40df031dc716`, in use. `akrogon status` prints no `Missing:` line. Worktree clean at `b7b93ac366`.
- Evidence root for all cases: `implementation/evidence/captures-r2/`.
- Capture 14, national. grants[0] (recorded skill test runs): bound 30, count before 13, unit 1 run. grants[1] (Google result-page loads): bound 1200 per leaf and 22 per office per run, count before 183, expected 10 loads. Outcome: `check capture-reads-national-r2: 0 .../check-capture-reads-national-r2-1794859179654-1116432.log`. Run `4e4ba267`, session `afe60221`, 5 of 5 reads ok, `google_page_loads` 10, $0.156, wall 438 s, child pin claude-haiku-5-5/medium. Committed as `c18c517fd7`. Counts after: grants[0] 14 of 30, grants[1] 193 of 1200.
- Capture 15, e-commerce. grants[0]: bound 30, count before 14, unit 1 run. grants[1]: bound 1200 per leaf and 22 per office per run, count before 193, expected 12 loads. Outcome: `check capture-reads-ecommerce-r2: 0 .../check-capture-reads-ecommerce-r2-1794859770405-1141143.log`. Session `abdd2338`, 6 of 6 reads ok, `google_page_loads` 12, $0.157, wall 559 s. Committed as `3dde5a03e2`. Counts after: grants[0] 15 of 30, grants[1] 205 of 1200.
  - `check spine-after-area: 1 .../check-spine-after-area-1794859780490-1157729.log`: criterion 7 passes. Criterion 9 is red only on the missing Buffalo recording (ENOENT `reads/buffalo/run/reads-plan.yaml`).
- Capture 16, Buffalo. grants[0]: bound 30, count before 15, unit 1 run. grants[1]: bound 1200 per leaf and 22 per office per run, count before 205, expected 66 loads (22 per office: 11 reads x 2 pages). Expected wall about 55 min (slow run). Outcome: `check capture-reads-buffalo-r2: 0 .../check-capture-reads-buffalo-r2-1794863704667-1170010.log`.
  - Session `91f6f1ac`, wall 3,859 s (64 min), $0.463.
  - 66 real loads, 22 per office, so the per-office bound held. `meta.json` says 72: the transcript repeats 6 calls in `api-request-blob` lines with the same `tool_use` id. Driver fixed in `bd6f35ae04` (each id counted once; recount 66/10/12).
  - Committed as `9432979395`, the old-head capture (brief criterion 3, design PM5).
  - Counts after: grants[0] 16 of 30, grants[1] 271 of 1200.
- Cheap proof before the Buffalo slow run, head `3dde5a03e2`:
  - `check cheap: 0 .../check-cheap-1794859826592-1159093.log`
  - `check pre-buffalo-hooks: 1 .../check-pre-buffalo-hooks-1794859830687-1169019.log`: 68 pass, 1 fail. The fail is the criterion 1 recorded-input case, which needs the Buffalo recording.
  - `check pre-buffalo-contracts: 0 .../check-pre-buffalo-contracts-1794859831847-1169293.log` (contracts:verify, skills:scan)
- Order from chart door t1xr, received during capture 16 (it cites the operator's words in t1xw at 20:28Z):
  - The running Buffalo capture finishes ("let it go"). It proves the read mechanism.
  - After it ends, no second or back-to-back Buffalo capture runs on the old head terms.
  - The door is charting a local-route provider-marking fix in arch-research-keywords, with a Buffalo keyword re-record. After that, this leaf redoes its Buffalo capture and tests on the corrected head terms. Saved reads whose query is unchanged are reused.
  - National and e-commerce stay as recorded.
  - The door messages t1xw when the contracts are ready.
- Contract amended (door t1xr; brief.md:15, criterion 3; design.md:354, provider-marking PM5):
  - The final Buffalo capture waits for leaf provider-marking to merge.
  - It plans from that leaf's Buffalo `phrases.yaml` and loads only reads whose query changed.
  - Old-term read files stay committed as the criterion 10 superseded fixture.
  - Capture 16, now in flight, finishes and is reported.
  - Note for that later pass: the driver must seed the finished capture-16 run folder into the redo consumer. Today's `--resume` takes only a stopped dir and the `targeted` route, so a small driver change or plan correction comes first.

### Capture 16 findings (head `9432979395`)

Proofs after the capture:
- `check spine-after-buffalo: 1 .../check-spine-after-buffalo-1794863722266-2956482.log`: 52 pass, 1 fail. Criterion 3 fails with `ok` 32 of 33 and `failed` 1. Criterion 9 replay passes for all three cases. Criteria 7 and 10 pass.
- `check hook-after-buffalo: 0 .../check-hook-after-buffalo-1794863722606-2959270.log`: 8 pass. Criterion 1 passes on the new recording.
- `check driver-count-typecheck: 0 .../check-driver-count-typecheck-1794863876179-2978001.log`

Criterion 3 measured on the recording:
- Paths: max 183 characters, so none reaches the 200 cut, and paths over 80 are present.
- Titles: one per result on every ok read.
- Searches: one search per batch.
- Office gaps: Niagara Falls 245.6 s (pass), Sanborn 606.4 s (fail).

- F1 The reader retypes page output. It does not paste it byte for byte.
  - The browser output and the pasted `save-page` input were compared for all 88 saves of the three recordings. 3 differ, all on Buffalo page 2:
    - `niagara-falls--ant-control` p2: "property-is" pasted as "production". Saved ok with a wrong result.
    - `sanborn--bed-bug-control` p2: one result inserted and the next title replaced. Saved ok with wrong results.
    - `sanborn--24-hour-bee-removal-near-me` p2: the `"f"` footer field dropped. Saved failed `RAW_INVALID`. The reader's log says "page 1", which is wrong.
  - National and e-commerce: 0 of 22 differ.
  - Effect: 2 of 33 Buffalo reads hold silently wrong data, and no check sees it. The raw format (plan D9, design F2/HP5) has no integrity check.
  - Candidate remedy: each page script line carries a short hash of its JSON, and `save-page` recomputes it. A mismatch saves `RAW_INVALID`, so a wrong paste fails loudly. This changes the raw line format, a design-level decision.
- F2 Office pause not kept at the Sanborn boundary (606 s).
  - At 20:47:57 the reader chained `save-page` and `wait-next` in one Bash call with no `timeout`. The 120 s default sent it to the background. The reader then waited on a 420 s `tail`.
  - `read-google.md` says to run wait-next alone with a 600000 ms timeout, and the Haiku reader did not follow it.
  - Candidate remedy, which removes the reliance on the reader's timeout: `wait-next.ts` sleeps at most about 100 s per call and prints `wait` plus the same command while time remains. Every call then ends under the default Bash timeout. This refines D17.
- F3 The reuse rule of PM5 would keep these defects. The final capture reuses every saved read whose query and place are unchanged. Unless provider-marking changes their queries, it keeps:
  - the failed `sanborn--24-hour-bee-removal-near-me`. A failed read counts as saved, so it is never re-read, and criterion 3 needs every read ok.
  - the two corrupted reads (F1)
  - the 606 s Sanborn boundary: its first read `sanborn--pest-control` and the Niagara Falls reads come from this transcript.

  Criterion 3 then stays red on the final fixture whatever the redo does. Options for the door: (a) the final capture re-reads all of Buffalo after F1/F2 are fixed (66 loads; grants[1] has 929 left); (b) reuse only reads whose saved page output matches the transcript, plus a gap rule that excludes the old sitting. (a) is simpler.

## Operator blocker: the final Buffalo capture needs a contract decision (2026-11-16)

- Input: brief criterion 3 and design PM5 (the final Buffalo capture after provider-marking reuses saved reads whose query is unchanged), and plan D9/D17 (raw line format, office pause).
- Attempted operation: finish implement after capture 16, `akrogon run-check --name capture-reads-buffalo-r2 -- bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-reads.ts --case buffalo ...`.
- Identity reference: the operator's Chrome "Browser 1" (device `933f4a5c-...`) and its Google session. Operator Claude subscription for grants[0].
- Error: criterion 3 red on the capture 16 recording (`ok` 32 of 33, Sanborn gap 606 s), plus silently wrong data in 2 reads (F1-F3 above). Under PM5 reuse these stay in the final fixture.
- Owner: chart door t1xr and the operator. Told by `hc send t1xr` (2026-11-16).
- Next action:
  1. The door decides F1 (a per-line integrity check on raw output), F2 (a chunked wait in wait-next) and F3 (option a, a full Buffalo re-read after the fixes, or option b, a filtered reuse). It writes the result into this leaf's brief and design.
  2. Leaf provider-marking merges.
  3. The operator runs `akrogon phase competition-read-skill implement` and re-dispatches.
  4. A then refreshes onto main, makes the script fixes, shows them red and green, and runs the final Buffalo capture.
- State: head `9432979395`, worktree clean. Grants used: grants[0] 16 of 30, grants[1] 271 of 1200. National `c18c517fd7` and e-commerce `3dde5a03e2` are final per the door.
- Door decision received (t1xr; forks/provider-marking.md PM8-PM10; brief lines 10, 11, 15, 28, new criteria 11-12; design 344, 345, 354):
  - F1: the page script prints a checksum. `save-page` recomputes it and refuses with nothing written.
  - F2: `wait-next` sleeps at most about 100 s per call and repeats.
  - F3: option (a), one full Buffalo re-read in a fresh run folder after provider-marking merges (66 loads, no grant change).
  - The leaf stays `failed` and blocked by provider-marking. On resume (`akrogon phase competition-read-skill implement`), A lands PM8/PM9 first, then the full re-read. No Google loads until then.

## Implement resume after provider-marking (2026-11-16)

- Refresh: fetched origin and rebased `competition-read-skill` onto `origin/main` `d402d72d5a` (provider-marking merged).
  - Prior base `d35f2003ad`, prior head `9432979395`. New base `d402d72d5a`, new head `767b8fd7f3`.
  - One conflict, in `fixtures/ia-spine/README.md`. Kept main's re-record paragraph, with its provider-rule exception, plus this branch's stage 3 section.
- After the rebase: `check spine-after-pm-rebase: 1 .../check-spine-after-pm-rebase-1794865715855-3320122.log`, 52 pass and 2 fail.
  - Criterion 9 fails because the Buffalo plan changed with the provider-marking phrases. Criterion 3 fails on the old-head reads. Both are expected until the re-read.
  - Criterion 2 passes on the new phrases.
- Plan amendment: `plan.md` "Amendment 2026-11-16", decisions D22-D24, C11/C12 and note N6.
- Tests: `254cdb2ac4` adds criteria 11 and 12 with a `Test-Change:` trailer.
  - Red (missing): `check c11-c12-red-missing-2: 1 .../check-c11-c12-red-missing-2-1794865978951-3330396.log`
- U9, serial-solo: `d98f3c432b` (`serp-js.ts` checksum, `parseRaw` mismatch, `save-page.ts` refusal, `waitStep` and `wait-next.ts`, `read-google.md` 4.2/4.3).
  - `check stage3-after-u9: 1 .../check-stage3-after-u9-1794866082892-3333100.log`: 10 pass. Criteria 11 and 12 pass. Criteria 3 and 9 fail, waiting for the re-read.
  - `check u9-static: 0 .../check-u9-static-1794866119012-3334864.log` (`skills:typecheck`, `hooks:typecheck`, lint, `contracts:verify`, `skills:scan`)
- Deliberate breaks on `d98f3c432b`, each restored from git after its run:

  | Edit | Change | Result |
  |---|---|---|
  | E | a mismatch is saved as a failed read | red: `page 1 path changed / Expected: 1 / Received: 0` |
  | F | no whitespace collapse in the footer | red: the unchanged page with typed spaces is refused, `Expected: 0 / Received: 1` |
  | G | script and parser hash only `r` | red: `page 1 footer dropped / Expected: 1 / Received: 0` |
  | H | a line with no `c` is accepted | red: `page 1 checksum dropped / Expected: 1 / Received: 0` |
  | I | no 100 s cap | red: `the 240 s pause takes more than one call / Expected: > 1 / Received: 1` |
  | J | the step prints after one capped sleep | red: the same message |

- Cheap proof before the slow run, on `d98f3c432b`:
  - `check spine-before-buffalo-r3: 1 .../check-spine-before-buffalo-r3-1794866173396-3337377.log`: 54 pass, 2 fail (criteria 3 and 9, both waiting for the re-read).
  - `check hooks-before-buffalo-r3: 0 .../check-hooks-before-buffalo-r3-1794866177443-3340454.log`: 69 pass, including criterion 1.
- National and e-commerce were recorded on scripts without the checksum. The rerun triggers list the skill scripts, but the door keeps both recordings as they are (t1xr). Their reads parse, and criteria 7 and 9 pass for them.
- Browser check: `list_connected_browsers` shows one browser, "Browser 1" (device `933f4a5c-...`), with `inUse` true.
- Count lines before capture 17 (Buffalo full re-read, D24):
  - grants[0]: this run is 17 of 30.
  - grants[1]: at most 66 loads (22 per office), so at most 337 of 1200.
- Capture 17 (Buffalo full re-read, head `d98f3c432b`), run `45d788cd`: `check capture-reads-buffalo-r3: 1 .../check-capture-reads-buffalo-r3-1794868631737-3341699.log`. The driver says `report.yaml was not written`. Wall 21:57-22:37Z, about 40 min.
  - Saved 22 of 33 reads, all ok: the Buffalo and Niagara Falls offices. No `stop.yaml`, so no CAPTCHA. 44 loads.
  - Evidence: `implementation/evidence/captures-r3/failure-2026-11-16T22-37-10-804Z/partial-run`. Transcripts: session `2b21cd64`, reader `agent-aa53e83dc77e277e2`.
  - Cause, a product bug in D23's wait line:
    1. At 22:35:07 the reader chained `save-page` and `wait-next` in one call. That call took 100 s, so the cap held.
    2. The call then printed a bare `wait 140` and the repeat command.
    3. At 22:36:50 the reader ran `sleep 140 && bun ... wait-next.ts`. The call went past 120 s into the background.
    4. The reader ended its turn, which ended the skill. The parent's prompt says "Then stop".
  - Checksum (D22) worked live. At 21:58:26 `save-page` refused `buffalo--pest-control` page 2 with a checksum mismatch. The reader pasted again, and the read saved ok.
  - Count lines after: grants[0] 17 of 30, grants[1] 271 + 44 = 315 of 1200.
- Fix:
  - `4b205db541`: test correction with a `Test-Change:` trailer citing the transcript. The criterion 12 wait line must start with `wait <seconds> ` and carry text after the number.
    - Red on `d98f3c432b`: `check c12-wait-line-red: 1 .../check-c12-wait-line-red-1794868724672-3393746.log`
  - `10785ae747`: the wait line is now `wait <n> s left: run the next command now, unchanged, with no sleep; it does the waiting`. `read-google.md` forbids `sleep`, `&&` chains and ending the turn while a command runs.
    - `check c12-wait-line-green: 0 .../check-c12-wait-line-green-1794868737276-3394447.log` (criteria 4, 11, 12)
    - `check u10-static: 0 .../check-u10-static-1794868752959-3395537.log`
- Count lines before capture 18 (Buffalo full re-read, fresh consumer, D24):
  - grants[0]: this run is 18 of 30.
  - grants[1]: at most 66 loads, so at most 381 of 1200.
- Capture 18 (Buffalo full re-read, fresh consumer, head `10785ae747`), run `4df9df46`: `check capture-reads-buffalo-r4: 0 .../check-capture-reads-buffalo-r4-1794872327498-3396354.log`. Wall 3,551 s (59.2 min). Cost $0.37 (Sonnet parent $0.10, Haiku reader $0.27).
  - 33 of 33 reads ok, with no failed city read (N4) and no `stop.yaml`. `report.yaml`: planned 33, ok 33, unread 8 (6 `service_limit`, 2 `hub_term`).
  - 66 Google loads, counted by unique `tool_use` id. The shortest gap between loads is 42 s. The office gaps are 253 s (Niagara Falls) and 254 s (Sanborn).
  - The reader ran 4 `wait <n> s left` lines, with no `sleep` and no background call. There were no checksum refusals.
  - The reader's context was compacted several times. The transcript gains `api-request-blob` lines that replay earlier tool calls with no timestamp.
  - Count lines after: grants[0] 18 of 30, grants[1] 315 + 66 = 381 of 1200.
- `d8e4586169`: the recording under `reads/buffalo/`, with one `Test-Change:` trailer per path.
- `265b59f14a`: test correction with a `Test-Change:` trailer citing real output. In criterion 3, the replay line 368 (`toolu_01QMqQ5nipC8F1NAyWrCKLtm`, no timestamp) made the first Niagara Falls load NaN, giving `niagara-falls-ny: first load is in the transcript`.
  - Load times now come from assistant lines only. The same reads, bounds and gaps are checked.
  - Red on `d8e4586169`: `check spine-after-buffalo-r4: 1 .../check-spine-after-buffalo-r4-1794872394957-3784982.log` (55 pass, criterion 3 fails, criterion 9 passes).
  - Green: `check c3-assistant-loads: 0 .../check-c3-assistant-loads-1794872456044-3790761.log`.
  - Break: moving the first Niagara Falls load 60 s earlier gives `check c3-break-niagara-gap: 1 .../check-c3-break-niagara-gap-1794872462499-3791314.log` (`Received: 186.77`, expected at least 240). The fixture was restored from git.
- Final proof on `265b59f14a`, base `d402d72d5a` (the fetch found main unchanged, so there was no refresh):
  - `check spine-after-c3-fix: 0 .../check-spine-after-c3-fix-1794872476800-3791906.log`: 56 pass, 0 fail, criteria 2-12 included.
  - Criterion 1 and the static checks keep their green from `d98f3c432b` and `10785ae747`. Since then only the recording and `ia-spine.test.ts` changed.
  - `akrogon verify`: `verify leaf 265b59f14a8cbd377f96ebdc1ddf7c4001fa4650: green`. Wall 22 s.
- Known limitations: national and e-commerce stay on their pre-checksum recordings (door t1xr).
- Unverified criteria: none.
- `bb209d4fef`: an empty, trailer-only commit, the same tree as `265b59f14a`. The first `check.review` move refused 12 product paths that changed after the implement record. The commit cites each path with its unit and plan decision. The move then succeeded (`moved check.review`).

## check.fix: review B-F1 (2026-11-17)

- Input: `review-B.md` check.repair, which hands A one item, B-F1 (page-2 positions). There are no operator actions. A's own Nits get no work.
- Base `d402d72d5a` both before and after, because the fetch found main unchanged and no refresh was needed. Prior reviewed head `bb209d4fef`. Handed-off head `48092ce59e`.
- Commits:
  1. `d4d4534b1e`: one reproduction test. It saves a read through `save-page.ts` with 4 results on page 1 and expects page 2 at positions 11-14.
     - Its trailer cites capture 18's bed-bug read, which has 7 page-1 results and saves its first page-2 result at position 8.
     - Red on `bb209d4fef`: `check f1-repro-red: 1 .../check-f1-repro-red-1794873271044-3889309.log` (got positions 5-8).
  2. `0bbffa71b1`: corrects the criterion 3 expectation, which asserted positions 1..n across both pages, so that each page counts from its own start.
     - Sources: design S1 (page 2 is positions 11-20), the brief's saved read (positions 1-20) and the capture 18 recording.
     - Red: `check f1-positions-red: 1 .../check-f1-positions-red-1794873240766-3888540.log` (`buffalo-new-york-united-states--bed-bug-exterminator: page 2 positions`).
  3. `e5935cca41`: `buildRead` numbers page 1 from 1 and page 2 from 11. Titles keep result order. No skill doc mentions positions.
     - `check f1-repro-green: 0 .../check-f1-repro-green-1794873303585-3890375.log`: 13 pass (B-F1 and criteria 4, 5, 6, 10, 11, 12).
     - `check f1-static: 0 .../check-f1-static-1794873312871-3891627.log` (`skills:typecheck`, `hooks:typecheck`, lint).
  4. `48092ce59e`: re-derives the positions in the 39 affected recorded reads (Buffalo, national, e-commerce) from each read's own page field and order, as the fixed `buildRead` would write them.
     - A parse check with positions removed found no other difference in any of the 39 files.
     - No Google load, and no grant use.
- Proof on the `48092ce59e` tree:
  - `check spine-after-f1: 0 .../check-spine-after-f1-1794873340712-3892450.log`: 57 pass, 0 fail (criteria 2-12 plus the B-F1 reproduction).
  - Criterion 1 is unchanged: `check review-b-hooks: 0` (B, 69 pass).
  - `akrogon verify`: `verify leaf 48092ce59ebf9fe81112fe6fe852aba1ac2d02d6: green`.
- Count lines: grants[0] 18 of 30, grants[1] 381 of 1200 (unchanged).

## check.fix after red merge (2026-11-17)

- Input: `review-B.md` "Handed to A after red merge". Attempt `d32e95f0-3a54-469c-811f-4b1135ea5714`.
- Rejected run: head `48092ce59e`, base `d402d72d5a`. Main is unchanged, so no refresh.
- Recorded command: `bun run framework:verify` (merge scope), run through `akrogon verify --attempt d32e95f0-...`, with an unchanged-head retry and a `--known-red` base comparison.
  - B matched the retired-lesson failure on the base. Report #640 already covers it.
  - B did not match `c3: WebSockets are blocked and listed without contacting their server` (`verify-form-delivery.test.ts:294`). Its failing output was expected `{ requests: 0, aborted: ["ws://127.0.0.1:37119/probe"] }`, received `{ requests: 2, ... }`. The retry log is `implementation/check-verify-1794874848177-39880.log`.
- Reproducing command (B's narrow form): `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts -t 'c3: WebSockets are blocked and listed without contacting their server'`. Run on the rejected head `48092ce59e`, base `d402d72d5a`:
  - `check merge-repro-ws-c3: 0 .../check-merge-repro-ws-c3-1794875571973-659003.log` (pass, 1349 ms)
  - `check merge-repro-ws-c3-r2: 0 .../check-merge-repro-ws-c3-r2-1794875659445-662995.log` (pass)
  - The whole unit after the configured setup, `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/`: `check merge-repro-form-delivery: 0 .../check-merge-repro-form-delivery-1794875657959-660088.log` (20 pass)
- Disposition: the narrow reproducing command is green, so no repair was made and there is no commit.
  - The leaf diff touches no form-delivery file, `package.json`, `bunfig` or lockfile (0 matches).
  - The case failed only in the head retry of the full parallel suite, and it passed on the base run and in every narrow run here. It is marked `inconsistent` with no leaf cause. Under the lifecycle rules it is not filed as a base red.
- Normal proof on the unchanged head `48092ce59e`:
  - `akrogon verify`: `reuse receipt 5beb0811-eabb-4acf-a24b-c2186fbbfc75`. This is the green receipt for tree `43125f66ca` from the B-F1 pass.
  - Done-criteria: `check spine-after-f1: 0` (57 pass) on the same tree.
- Count lines: grants[0] 18 of 30, grants[1] 381 of 1200 (unchanged).

## check.fix after red merge a3f00b49 (2026-11-17)

- Input: `review-B.md` "Completed comparison and check.fix handoff". Attempt `a3f00b49-d28d-40aa-8bff-21bc6ba5acbe`.
- Rejected run: head `48092ce59e`, base `d402d72d5a`. Main is unchanged, so no refresh.
- Recorded command: `bun run framework:verify` (merge scope), run through `akrogon verify --attempt a3f00b49-...`, with an unchanged-head retry and a `--known-red` comparison.
  - The retired-lesson failure matched on the base (report #640).
  - Unmatched: `dilutor liveness pre-pass > criterion 5: dev_source sends no liveness request; the same URL halts audited` (`dilutor-liveness-prepass.test.ts:494`). `expect(dilutorHits).toEqual([])` received `["/", "/"]`. The head retry log is `implementation/check-verify-1794877034746-979215.log`.
- Reproducing command (B's narrow form), run after the configured setup on the rejected head `48092ce59e`, base `d402d72d5a`: `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/dilutor-liveness-prepass.test.ts -t 'criterion 5: dev_source sends no liveness request; the same URL halts audited'`
  - `check merge2-repro-liveness-c5: 0 .../check-merge2-repro-liveness-c5-1794877745255-1588883.log` (pass, 811 ms)
  - The configured unit `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`: `check merge2-repro-render-unit: 0 .../check-merge2-repro-render-unit-1794877780875-1589066.log` (332 pass, 0 fail)
- Disposition: the narrow reproducing command is green, so no repair was made and there is no commit.
  - The leaf diff touches no dev-render-satellite file, `package.json`, `bunfig` or lockfile (0 matches).
  - The test's dilutor stub is `Bun.serve({ port: 0 })` and records every path (`dilutor-liveness-prepass.test.ts:267-274`). The stray hits are on `/`, not the manifest's `/challenge`, and came only during a full parallel suite on the head retry. This fits another process reaching a reused local ephemeral port. That cause is a reading of the code, not something observed.
  - The case passed on the base run and in both runs here. It is marked `inconsistent` with no leaf cause, and it is not a base red.
- Normal proof on the unchanged head: `akrogon verify` reused the green receipt for tree `43125f66ca`. Done-criteria: `check spine-after-f1: 0` (57 pass) on the same tree.
- Count lines: grants[0] 18 of 30, grants[1] 381 of 1200 (unchanged).

## check.fix after red merge 618841aa (2026-11-17)

- Input: `review-B.md` "Completed comparison: rejected, handed to A". Attempt `618841aa-fb77-4f3f-9c5b-0d3c593128dc`.
- Rejected run: head `48092ce59e`, base `d402d72d5a`. Main is unchanged, so no refresh.
- Recorded command: `bun run framework:verify` (merge scope). Land run `b2af67ef`, retry `2df21640` (log `implementation/check-verify-1794879145142-1918946.log`), base `d8869beb`.
  - The retired-lesson failure matched on the base (report #640).
  - Unmatched in the retry:
    - `c3: WebSockets are blocked and listed without contacting their server` got requests 2 where 0 was expected.
    - `about identity titles > criterion 1: 10 sites ...` hit the 5000 ms timeout (5449 ms), then an `ENOENT` writing `persona.json.plan-tmp`.
- Reproducing commands, run after the configured setup on the rejected head `48092ce59e`, base `d402d72d5a`:
  - WebSocket narrow case: `check merge3-repro-ws-c3: 0 .../check-merge3-repro-ws-c3-1794879827395-2528239.log` (pass, 1343 ms)
  - About-title narrow case, `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'criterion 1: 10 sites on a summed-size about pool draw 10 distinct identity titles and distinct slugs, and the preview agrees'`: `check merge3-repro-about-title: 0 .../check-merge3-repro-about-title-1794879828802-2528430.log` (pass, 1079 ms)
  - Configured unit `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/`: `check merge3-repro-network-plan-unit: 0 .../check-merge3-repro-network-plan-unit-1794879917256-2528535.log` (286 pass, 0 fail, no error, 88.3 s). The about-title case took 1288 ms.
- Leaf cause search:
  - The leaf diff adds no network code. It has no `fetch`, `Bun.serve`, local URL or socket in its scripts, tests or libraries.
  - Its shared-library edits are small:
    - `session-trace.ts` gains optional `chrome` and `timeoutMs`.
    - `capture-shared.ts` allows the Haiku pin.
    - `contracts-verify.ts` adds one pin row.
    - the pretool hook adds the `arch-competition-reader` exception.
  - It touches no form-delivery, arch-plan-satellite-network or dev-render-satellite file, `package.json`, `bunfig` or lockfile.
- About-title: the ENOENT follows the timeout. The test went on writing after `resetRoots()` (test lines 354-357) removed the shared tree for the next case. The case takes about 1.1-1.3 s alone and 5.4 s in the full parallel suite. That points to a slow test under load, not an allocation defect, though this reading is not proven.
- Recurrence, as observed:
  - Head full runs (6): "2 stray `/` requests to an ephemeral local server" failed in 3. The cases were form-delivery c3 twice and dilutor liveness criterion 5 twice. A timeout failed in 1.
  - Base full runs (3): neither condition appeared.
  - No caller of the `/` requests is proven, and I found no leaf code that can make them.
- Disposition: every reproducing command is green on the rejected head, so no repair was made and there is no commit. Each unmatched case is marked `inconsistent` with no leaf cause, not a base red. A narrow green does not turn the rejected merge receipt green. The next merge attempt runs the full suite again.
- Normal proof on the unchanged head: `akrogon verify` reused the green receipt for tree `43125f66ca`. Done-criteria: `check spine-after-f1: 0` (57 pass) on the same tree.
- Count lines: grants[0] 18 of 30, grants[1] 381 of 1200 (unchanged).

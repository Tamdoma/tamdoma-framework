# Implementation report: topic-facts-research

Pass: implement, slot A, delegated mode (`implement: subagents`), units U1+U2 (wave 1), U3 (wave 2).

Base and heads:

- Opening base (AKROGON_BASE at pass start): `2fea010578747fcdcb273524262d362b71e4e785`; pass opened on `af90c6479` (red proofs only).
- Refresh after last unit: fetched `origin`, rebased onto `origin/main` `5b14c62dffaefbcfa532974cae9e33034c1a3093` (one unrelated learnings commit landed; clean rebase, no conflicts). New AKROGON_BASE: `5b14c62d`.
- Committed head (verified): `a298b04f5`.

## Changed files and reasons

Branch commits (rebased ids shown):

- `a897dedf7` → fixture `00-network/citations.json` frozen to `citations.schema.json` shape (see plan Implementation notes 2026-10-23, third entry; C3 stages this file through `build-pools --check`'s pool validator).
- `e4c7c4827` (U1, worker `c8d86d32b` cherry-picked): `scripts/topic-facts.ts` (624 lines: `--capture`/`--preview`/`--freeze`/`--check`, `normalizeCaptureText`, `CAPTURE_MIN_CHARS`, `TOPIC_PAGE_KINDS`, `boundFactsInput`, `buildTopicFactsFile`, `loadTopicFacts`, `factsStaleAxis`), `schemas/topic-facts.schema.json`, `artifact-contract.ts` `TOPIC_FACTS` prefix, `fit-helpers.ts` bound-facts seeding (D8), `SKILL.md` + `kit/quickref.md` (D13).
- `b5f22fcd2` (U2, worker `726f41fe6` cherry-picked): `build-pools.ts` parityGate facts verdicts with exit 4 (D6), `run-fixture-network.ts` `execTopicFacts` + step row (D7), committed fixture captures (11) + `topic-facts-judgments.json`, `subroutines/finalize/topic-facts.md`, `build-pools-file.md` exit-4 text, `fixture-network/README.md`.
- `81c5f9e62`: reproduction test for the WebSearch-ban bug (red first: `check repro-objective: 1`, log `check-repro-objective-1792764848361-2858698.log`).
- `5f860bb98`: fix — `researchFinalizeObjective` scopes the WebSearch ban outside `finalize/topic-facts` when the route declares it (plan D11(a) corrected; see plan Implementation notes, fourth entry).
- `0973ea0b7` (U3, worker `89a222345` cherry-picked): re-recorded pilot-trials snapshot (recorder output only) + REVIEWED constants in `topic-facts-snapshot.test.ts`.
- `a298b04f5`: `skill-dependencies.yaml` regenerated (`topic_facts_path`, `captures_dir` produces entries).

## Commands run with results

Criterion proofs (each via `akrogon run-check`; logs under `implementation/`):

- C1–C5 `bun test ./.claude/skills/arch-discover-providers/test/topic-facts.test.ts` — `check lane-facts2: 0` (`check-lane-facts2-1792765718503-4080965.log`), 6 pass on rebased head `0973ea0b7` parent. Earlier green on `b5f22fcd2`: `check lane-facts: 0`.
- C6 `bun test run-fixture-network.test.ts` — `check lane-fixture2: 0` on rebased head; `check lane-fixture-test: 0` pre-rebase (staged-facts case passes).
- C6 real run `bun run-fixture-network.ts` — `check lane-fixture-run: 0` (`check-lane-fixture-run-1792764034432-2789455.log`), wall time ~4.5 min; `network-plan` step pass ("completed, 32 deliverables"), determinism compare 328 files / 0 mismatches. Ran on `b5f22fcd2`; inputs unchanged since (rebase + snapshot + consumer.ts + deps yaml touch none of its inputs: fixture tree, run-fixture-network.ts, producers unchanged post-pick).
- C7 `bun test topic-facts-snapshot.test.ts` — `check lane-snapshot: 0` on rebased head (`check-lane-snapshot-1792765718903-4086700.log`), 3 pass; earlier `check u3-snapshot: 0` in worker worktree.
- Reproduction test `satellite-live-replay-cases.test.ts -t 'WebSearch ban'` — red `check repro-objective: 1`, green `check repro-objective3: 0`.
- `bun test satellite-live-replay-cases.test.ts` (full) — `check lane-cases3: 0`, 8 pass including `print-plan` (earlier red was the dirty-worktree guard only).
- `bun test dilutor-fit.test.ts` — `check lane-dilutor: 0`; `build-pools.test.ts` — `check lane-pools: 0`; `pool-parity.test.ts` — `check lane-parity: 0`.
- checks cheap gate — first run `check cheap: 1` (stale `skill-dependencies.yaml`, regenerated and committed `a298b04f5`), rerun `check cheap2: 0` (`check-cheap2-1792765813713-24405.log`), wall time ~7 min including bun install.
- `akrogon verify` on `a298b04f5` — `verify leaf a298b04f5f6f84da4fa19ea58b30fa2f19754688: green` (fresh-checkout receipt `check-cheap-1792765850979-64814.log`).

## Slow runs

- `trial --record-snapshot` (U3): attempt 1 at `b5f22fcd2`-equivalent (`e3e0d5033` in worker worktree) exited 1 — the recorded session obeyed the objective's blanket WebSearch ban and halted `TOPIC_FACTS_UNCOVERED` (13 then 12 of 40 pages uncovered). Diagnosed as a product bug in `satellite-replay-consumer.ts`; fixed in-branch per the slow-run rule with a fail-first test (see above). Attempt 1 at the fixed head `e3e0d5033` (same diff as `5f860bb98`) exited 0: one real session `6b69d0a5-2517-4193-a3f0-b08ac0a449fc`, ~8 min, $2.96; evidence dir `.temp/pilot-trials/e3e0d5033149-snapshot-20261023T141534722Z-752ff4`. The finalize worker ran 21 WebSearch calls including the targeted searches. Snapshot rewritten: 194 files, 40 drawn topic pages all with facts, 78 captures. Grant used: 2 attempts total (1 rejected-commit attempt + 1 final-commit attempt), inside the 3-per-commit bound.
- In-branch fixes made during the slow run: the objective scoping fix + reproduction test above; no stages reused beyond the recorded search-step outputs the recorder seeds itself; no checks blocked.

## Criterion 7 review (D10)

Reviewed page: `site-1` / `roto-rooter-jingle-turns-67` ("Roto Rooter Jingle Turns 67").

- REVIEWED_ANSWERING (recorded fact excerpt, verbatim): `the Roto-Rooter jingle is the oldest continuously-used jingle in advertising history and it turned 67 years old this year.`
- REVIEWED_OFFTOPIC (verbatim span from the same capture `https://www.rotorooter.com/blog/plumbing/roto-rooter-jingle-turns-67/`, an unrelated related-articles rail entry): `What Is the Statue of Liberty Worth in Scrap Metal?`

Both verified against `captures/fcd4b81ef6207661a8e5a83d82ea40e873eaef82c459f3122c5d4ddea89a0a9e.json`. Recording carries revision/date/command via the snapshot manifest; no hand-edits.

Stays unproven (per plan): other pages' excerpt quality and judgment soundness beyond the reviewed page. The targeted-search path ran (21 WebSearch calls in the forked finalize transcript), so it is no longer in the unproven list.

## Known limitations and unverified criteria

- None unverified: all seven done-criteria carry green proof on the committed head; `merge_checks` left to the merge slot per plan Verification.
- The snapshot test deliberately does not prove other pages' excerpt quality; the fixture facts stage proves machinery, not judgment soundness.
- Plan Implementation notes (appended 2026-10-23) record three refinements: fact id without the excerpt term, `usable` publisher exception below the floor, and the frozen fixture-citations requirement, plus the D11(a) correction.

## Worker log

- U1: prior worker died mid-unit with edits uncommitted; resumed as brief-u1r → commit `c8d86d32b` cherry-picked (`e4c7c4827`). Its only red was C3's `runPools` calls pending U2's gate — expected per brief, green after both landed.
- U2: prior pass committed `726f41fe6` (reds were missing-U1-export only) → cherry-picked `b5f22fcd2`.
- U3: attempt-1 mismatch returned (product bug, correctly unfixed by the worker); after A's in-branch fix the resumed worker recorded and committed `89a222345` → cherry-picked `0973ea0b7`.
- All worker worktrees removed; lane worktree clean.

## Repair round (check.fix, head 2ee1aa616)

Review findings F1 (B: empty facts accepted; A: duplicate fact ids) and F2 (B: publisher lifts the floor) repaired in three commits:

1. `1602c73e0` test-first — C5's capture raised above the floor (`.repeat(80)`), C2 gains the publisher-present unusable case, C4 treats `facts: []` as uncovered naming all three pages. Red before production: the new C2 publisher case and C4 empty page failed; C5 stays green under the bypass until production removes it (its capture is now genuinely above the floor).
2. `dfc517c37` — `usable` is `2xx && chars >= CAPTURE_MIN_CHARS` only; uncovered covers absent AND `facts.length === 0` entries; schema `minItems: 1` on facts; `writeSeededFacts` seeds one real capture bound to `citations[0].url` plus one fact per topic page (throws if pages exist without citations); subroutine step 4 corrected (`--publisher` records credit, floor unchanged).
3. `2ee1aa616` — `factId` gains the judgments index term so two facts from one source get distinct ids (A's F1, evidenced by duplicate `5b23cf3ddd6eddac` in the recorded artifact); C4 gains the distinct-ids assertion. Plan notes corrected for D8, the floor exception (retracted), and the id derivation.

Proofs on `2ee1aa616`: `check r2-facts: 0` (6/6), `check r2-snapshot: 0`, `check r2-dilutor/r2-pools/r2-parity: 0`, `check r2-fixture: 0`, `check r2-fixture-run: 0` (real fixture run, determinism PASS), `check r2-cases: 0` (8/8), `check r2-tsc: 0`, `check r2-e2e: 0` (page-records-e2e seed consumer), `check cheap3: 0`, `verify leaf 2ee1aa616: green`.

Leftover: the committed recorded `topic-facts.json` still carries the pre-fix colliding ids — it is raw session output frozen as recorded; the new formula applies to future freezes. (Resolved below: the re-recorded artifact carries distinct ids.)

## Repair round 2 (check.fix, head e9f206f55)

B's handoff (`review-B.md` check.repair, F3 disposition) required only one item: refresh the research recording on the repaired prompt/tool contract, review the answering/off-topic expectations from the new session, keep revision/date/command and grant evidence, rerun affected proofs and `akrogon verify`. Serial-solo repair; no workers.

Refreshes: `git fetch origin` ran at pass open and after the repair commits; `origin/main` stayed `5b14c62dffaefbcfa532974cae9e33034c1a3093` (AKROGON_BASE unchanged), merge-base equals it, so no rebase occurred and no branch move is recorded. Prior reviewed base/head: `5b14c62d` / `2ee1aa616`; handed-off head: `e9f206f55`.

Commits this round:

1. `732010638` — re-recorded snapshot + REVIEWED_ANSWERING refresh from session `80d0735b-b9c9-480f-a8da-6396fc362d86` (see attempt A below).
2. `a3a1bf129` — `runCapture` exported with an injectable fetch (behavior unchanged) + red reproduction test for the session-reported PDF bug.
3. `0f99ae080` — fix: only textual content-types normalize; a non-text body (PDF, image, ...) records `usable: false` with empty text; subroutine step 2 states the rule.
4. `56a671b69` — re-recorded snapshot from session `385a96d0-1949-42da-aae1-5075343e176a` on `0f99ae080`; REVIEWED constants verified unchanged (same answering excerpt; off-topic span still in the same capture, still not a fact).
5. `e9f206f55` — regenerated `plumbing-plan-baseline.json` (see below).

Slow runs (grant: readiness grant recorded at `issues/chart/satellite-topic-facts/forks/topic-fact-source.md`; operation `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot`; identity: operator's local Claude Code login, claude-opus-5-5 medium; bound: at most 3 attempts per final commit):

- Attempt A on `2ee1aa616` (1 of 3): `check record-snapshot-r3: 0`. Session `80d0735b`, ~397 s, $2.85, evidence `.temp/pilot-trials/2ee1aa616d66-snapshot-20261023T150321848Z-1f267e`. 40/40 topic pages frozen, 61 facts, distinct ids. The session reported a product bug: it captured three real PDFs (pubs.nmsu.edu/_m/M113.pdf, abcwua.org fats-oil-grease PDF, env.nm.gov PR081213) whose decoded bytes passed the floor and froze `usable`.
- In-branch fix under the slow-run rule: reproduction `check repro-pdf: 1` (a 200 `application/pdf` body recorded usable), then `0f99ae080` makes non-textual bodies unusable; `check fix-pdf: 0` (7/7 including all criteria). The fix changed model-facing inputs (`topic-facts.md`, `topic-facts.ts`), invalidating attempt A's recording, so the run restarted at boundary 2.
- Attempt B on `0f99ae080` (1 of 3 on this commit): `check record-snapshot-r4: 0`. Session `385a96d0`, ~373 s, $2.90, evidence `.temp/pilot-trials/0f99ae080161-snapshot-20261023T152523147Z-b2da5a`. 40/40 pages, 81 facts, distinct ids, no PDF captures (none encountered); targeted search ran for the 17 pages no citation answered; session completed `DONE` with pools/dilutor/facts checks passing. Session self-reported limitations only: weak-source judgment calls, 403/404 skips, no `subject` field on `fit-input.json` pages (an input shape it is given, not a leaf defect).

Criterion 7 review (D10) on the new recording: reviewed page unchanged — `site-1` / `roto-rooter-jingle-turns-67`. The session's fact excerpt is the same verbatim span ("As far as we can tell, the Roto-Rooter jingle is the oldest continuously-used jingle in advertising history and it turned 67 years old this year."); REVIEWED_OFFTOPIC ("What Is the Statue of Liberty Worth in Scrap Metal?") still occurs in capture `fcd4b81e...` and is not a fact. Recording carries revision/date/session via the manifest; nothing hand-patched. Stays unproven: other pages' excerpt quality beyond the reviewed page; the search path did run (28 searched sources for 17 uncovered pages).

`site-draws-preview.test.ts` criterion 1 went red on the new snapshot (`check r4-site-draws: 1`) — its byte baseline predates the facts stage. The expectation is a recorded baseline fixture, corrected under the test-expectation exception: `check regen-baseline: 0` regenerated it from a real `writeAllEligible` + `runPlan` over the committed snapshot (228 entries), then `check r4-site-draws2: 0`.

Proofs on `e9f206f55` (all via `akrogon run-check`):

- `check fix-pdf: 0` — `topic-facts.test.ts` 7/7 (C1–C5 + PDF case).
- `check r4-snapshot: 0` — snapshot test 3/3 on session `385a96d0`'s artifact.
- `check r4-trial: 0` — `satellite-trial` + `satellite-trial-ledger` 28/28 (snapshot consumers).
- `check r4-site-draws2: 0` — 6/6 with the regenerated baseline.
- `check r4-fixture: 0` — `run-fixture-network.test.ts` 3/3.
- `check r4-fixture-run: 0` — real fixture run, determinism PASS, 328 files, 0 mismatches.
- `check r4-real-inputs: 0` — `run-real-inputs.ts` (snapshot consumer).
- `akrogon verify` on `e9f206f55` — `verify leaf e9f206f55: green` (receipt `check-cheap-1792769702365-177210.log`).

Not rerun: `dilutor-fit`/`build-pools`/`pool-parity`/`satellite-live-replay-cases`/tsc/e2e proofs — none of their inputs changed since `r2-*` greens (`topic-facts.ts` capture path, the subroutine, the snapshot and the baseline only). `merge_checks` stays with the merge slot.


## F4 cleanup (check.repair B, 2026-10-23)

Both repair-recording scratch consumers and their matching Claude project keys were removed under readiness.yaml grants[0] as user ivan. Absence is proven in `check-repair-f4-after-1792770059226-198684.log`. The original scratch consumer paths under .temp/pilot-trials are now absent. Durable evidence for each run is under `implementation/f4-recording-evidence/<run-id>/`: parent/child transcripts, hook results/captures, control files and research outputs, with SHA256 manifests. These preserved files replace the deleted consumer paths as proof references. The committed recording is unchanged. No paid session was repeated. `akrogon verify` reused green receipt `5ae94674-9d23-47dc-a4d3-99d5f9c3d16e` for the unchanged committed tree.

## Repair round 3 (check.fix, merge-red F5, head 7c50c1216)

Rejected merge run `1657d975-92a6-48f5-8268-7e7987a380f1` on attempt `3b7b36d8`: recorded command `bun run framework:verify` (merge_checks `verify`), base `5b14c62d`, rejected head `4e6c9cfb6`. Failing output: `TOPIC_FACTS_FREEZE: HALT: TOPIC_FACTS_INVALID: .../00-network/topic-facts-judgments.json: ENOENT` then `runner produced no result.json` in `chrome-copy-e2e`. The recorded full-run log also carried two hook timeouts with no touched-file cause, left for the next merge run.

Reproducing command (narrowest, per review-B): `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`.

- Red on rejected head `4e6c9cfb6`: `check repro-e2e: 1` (`check-repro-e2e-1792770648358-875753.log`) — same ENOENT halt inside `execTopicFacts`.
- Cause: `chrome-copy-e2e-run.ts` hand-stages its network (peer site-5 + 66 extra page records) and calls `execNetworkPlan`, whose unconditional `execTopicFacts` requires staged captures and `topic-facts-judgments.json`. Every other `execNetworkPlan` caller (`run-fixture-network.test.ts`, `live-plan-run.ts`, `prepare-briefs-live-plan.test.ts`, `fixture-ctx.ts` via `seedRun`) seeds the committed fixture captures/judgments — this was the only caller missing the contract.
- Repair `7c50c1216`: the runner now stages both inputs through the producer's own contract before `execNetworkPlan` — `--preview` for the actual five-site draw's topic pages and citations, one seeded usable capture on `citations[0]` (same seeded-excerpt shape as fit-helpers' `writeSeededFacts`), one judgment fact per drawn topic page. The real freeze + `--check` gate runs unchanged inside `execTopicFacts`.
- Green rerun on `7c50c1216`: `check fix-e2e: 0` (`check-fix-e2e-1792770741887-877905.log`) — runner exit 0, full verify/render/repair/negative lane passed.

Refresh: `git fetch origin` at pass open and after the repair commit; `origin/main` stayed `5b14c62d` — no rebase, no branch move. Prior rejected base/head: `5b14c62d` / `4e6c9cfb6`; handed-off base/head: `5b14c62d` / `7c50c1216`.

`akrogon verify` on `7c50c1216` — `verify leaf 7c50c1216: green` (receipt `check-cheap-1792770782647-879217.log`). No criterion-proof inputs changed since `e9f206f55` (only the e2e runner file), so all r4 criterion proofs remain current; `merge_checks` stays with the merge slot. No new grants, live calls or fixtures were created.

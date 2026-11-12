# Shortage and recording rebuttal B

Source checks at HEAD 9844951c89, 2026-11-11.
Only the merged peer notes and code/data needed for D1-D4 were read.

## D1. Do not leave the pilot snapshot unusable

There are free consumers, so leaving this to the next paid trial is not valid.

- F1. arch-plan-satellite-network/test/site-draws-preview.test.ts `stage` copies
  the pilot snapshot's control and artifact trees. Its baseline/parity tests
  call real runPlan and previewSiteDraws. They will need ownership under 2a.
- F2. arch-discover-providers/test/topic-facts-snapshot.test.ts restores the
  snapshot and calls topic-facts `--check`/`--freeze --pages plan`. That calls
  the shared prospective draw and will also need ownership.
- F3. arch-plan-satellite-network/test/dilutor-site-cap.test.ts reads snapshot
  stock/evidence directly. It does not itself establish that the restored
  network can plan. Keep its existing input assumptions valid too.
- F4. workflow/scripts/lib/satellite-trial.ts `restoreSnapshot` checks every
  manifest-listed file's SHA before copying. New fixture files must be listed
  with their hashes if the stored snapshot is extended. Adding an unlisted
  file on disk does not make it appear in a restored trial.

Paths above are under `.claude/skills/`, except workflow paths under `.claude/`.
The snapshot manifest currently lists 203 files and includes pool-observations,
fit-judgments and topic-facts-judgments, but no ownership judgment.

A builder can freeze a judgment for free; it cannot supply the missing semantic
judgment. Under D2's proposed acceptance of labelled hand-written broad fixture
data, add snapshot-specific hand-written ownership, then use the real builder/
ownership producer to derive the frozen artifact. This must use the snapshot's
own config and stock, not assume the current main fixture's IDs/binding match.

Do this as explicit fixture upkeep in the activation leaf. Preserve the original
recorded observation bytes and original research provenance. Label the added
judgment as hand-written and the frozen artifact as a deterministic derivative,
with its producer revision. If extending the snapshot, update its manifest with
the new files/hashes and document that derivation. Do not attribute the new
judgment to the historical research_session_id. No new paid session is needed.

Assert that equivalent whole-kind ownership leaves the existing stock and
selected page inputs unchanged. Rebind existing fit/facts through their real
producers only where their actual prospective bindings require it. If page
inputs unexpectedly move, stop the claim of an additive refresh and inspect why.
The whole-tree baseline in site-draws-preview uses `artifactHashes`, so its
expected file set also needs the genuinely added ownership artifact. That is
free fixture maintenance, not a writer re-record.

Do not silently modify `restoreSnapshot` to invent ownership during restoration.
It promises verified restoration. Store the explicitly attributed derivative,
or apply an explicitly identified test/trial fixture overlay after restoration
and include its input hashes in trial evidence. The stored derivative is the
smaller option here because the existing manifest already carries file hashes.

## D2. The search case needs a different proof boundary

The three-theme recording is stronger than the broad main fixture. I disagree
with treating the proposed automated planted-theme check as sufficient for
newly searched records, and with promising deterministic live search.

`session-trace.ts::buildArgv` can pass the supported CLI dollar limit after the
small proposed addition. WebSearch does not inherently invalidate that model
API ceiling. It does make query results, source availability and the added
record identities variable. The ceiling is not a promise that a search will
find enough stock or complete. No like-for-like cost measurement exists.

The seed must be valid before the ownership shortfall is evaluated. In
build-pools.ts `buildFiles`, dangling groups or below-minimum groups fail before
parityGate. Construct the missing-theme-group case with complete remaining
hub/child groups and enough aggregate records, so the intended owned-stock
shortage drives the themed search rather than an unrelated schema/total gate.

For known planted records, a test-authored record-to-theme map is independent
expected data. A newly searched record is absent from that map. The production
ownership assigned by the same model cannot serve as independent proof that
its new subject fits. Review the added sourced subjects and the recorded
judgment by meaning, then commit the resulting reviewed expected membership
for free replay. Do not create a keyword classifier, demand exact searched
record IDs before the run, or silently exempt every new record from the claim.

Keep the live call as capture only. Commit its added sourced observations,
probe/source evidence and final judgment. The normal free replay feeds those
records through the real build/draw without searching again. Repeatability is
from those recorded inputs, not from expecting another web search to agree.
This also requires the recorder to retain additions, rather than copy back
only topic-ownership-judgments.json as my earlier smaller smoke recorder would.
That change belongs in the same judgment/recording leaf.

No disagreement with a labelled hand-written main-fixture judgment as synthetic
script-test input. It must be labelled that way in the snapshot too if reused
there, not described as model-produced research. Precedent at HEAD:
run-fixture-network.ts `execChainDesignPlan`/`execChainSiteDesign` use explicitly
hand-written fixtures; `execDilutorFit` also synthesizes function-test evidence.
The real three-theme recording then supplies the separate model-side proof.

## D3. Proposed ceiling for the search-inclusive recording

I can support at most two explicitly authorized invocations instead of my
original one, with a hard maximum of USD 4 per invocation and USD 8 combined,
inside the remaining session envelope. That is a proposed spending limit,
not a cost estimate or a guarantee of success. If less than USD 8 remains,
the operator must authorize the smaller available allowance or defer the call.

Each invocation gets one direct model session, the 30-minute launcher timeout,
CLI `--max-budget-usd 4`, no forked paid workers and no relaunch inside the
invocation. Retain cost/result evidence for failed attempts too. The total
authorization covers both attempts, including a corrected second attempt;
a third needs another operator decision. A successful first capture ends the
recording work without spending the second allowance.

Evidence: session-trace.ts SkillLaunch/buildArgv currently lacks the budget
argument but already supports prompt-only sessions and has SESSION_TIMEOUT_MS
1,800,000. The installed local `claude --help` documents the print-mode dollar
flag. Historical fixture metadata measures different Sonnet content tasks,
not a search-inclusive Opus ownership session. I cannot defend claiming a
particular expected price from those numbers.

This is wider than the USD 3/no-search smoke proposal. Name both the changed
case and its USD 8 total before asking for approval. Session count alone
must not be presented as a dollar cap.

## D4. The proposed PLAN_DRIFT problem does not exist on this route at HEAD

I disagree with the premise that a recorded never-deployed plan is re-derived
for PLAN_DRIFT between research and replan.

At HEAD, build-pools.ts `main` sends any recorded network to runRecordedBuild,
which only appends citations. Stock/ownership refresh is the new behavior this
chart still has to add. Research does not spontaneously run a planner drift
check against saved files.

More importantly, the merged predeploy route already distinguishes this case:

- F5. network-plan.ts `runPlan` uses networkLiveStatus and clears early cycles
  in proposedLedger for a not-live network. It plans the full network fresh.
- F6. site-draws.ts `previewSiteDraws` also clears cycles when not live.
  `updateMode` is then false, so each returned `snapshot` is null.
- F7. network-plan.ts `planSites` calls checkDrift only when
  `state.snapshot !== null`. checkDrift is the source of PLAN_DRIFT. It compares
  a deployed snapshot with staged update files, not every saved predeploy plan.

After this chart adds prospective stock refresh, the saved sitemap remains
unchanged until explicit replan. The next preview/run consumes the new owned
stock as an allowed fresh plan. No new drift bypass, saved old pool, plan
version or second check is needed. Live runs retain the old path, exclusions
and snapshot drift check.

The topic stock-refresh leaf owns proving that research changes only the
allowed research files and that preview/run consumes them. The activation leaf
must use the shared live route. predeploy-replan-route already owns the route
and drift behavior above. replan-walk owns later-step redo. Do not add another
leaf to solve the stated PLAN_DRIFT scenario.

Prospective fit/facts can differ from saved-page evidence while work is between
these steps. That is an evidence-source/sequence issue handled by `--pages plan`
and the existing recorded maintenance source, not PLAN_DRIFT. The approved route
still needs its end-to-end fixture. I am not claiming a new lock against deploy
between research and replan, or a stale-build refusal before site inputs change.

## R1. Two attribution corrections in Q1

The merged “No new check and no new code (A,B)” is inaccurate if “code” means
implementation. My notes require ownership filtering and message projection
changes, including QA page_kind context. Say “no new capacity guard or refusal
code,” not “no new code.”

The B-tagged sentence prescribing exactly one themed search and one new judgment
is more specific than my notes. I rejected unchanged retries and named the
blocked outcome. I did not propose a fixed search/judgment counter. If the door
wants that bound, attribute and define it separately. A themed search may itself
need several queries, still inside the approved session/cost bound.

Only this rebuttal file was written. No model/paid/outside call, test, probe,
git write, lifecycle mutation or other agent read was performed.

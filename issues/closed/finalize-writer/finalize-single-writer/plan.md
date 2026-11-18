# Plan: finalize-single-writer

Finalize stops assembling unstamped keep-set evidence and halts once, before any write, naming the recovery per group. `content-writing` joins `entry_phases` so the manifest-unit recovery can re-enter the writing phase and re-dispatch `batch-lane.ts rewrite`.

## Decisions

- **D1** `finalize-network.ts` `main`: the keep-set loop is unchanged, but its per-file assembly block is replaced by a read-only collection of unstamped keep-set evidence (`doc.generation === undefined`), keyed by **file name** (`file.slice(0, -'.json'.length)`), never by the `slug` field inside the draft — same identity rule the removed loop used. After the loop, one `fail('EVIDENCE_UNSTAMPED: ...')` (stderr `FINALIZE_EVIDENCE_UNSTAMPED`, exit 1) fires when the collection is non-empty. The halt sits before `loadSite`, before `batchLaneMain(['sync'])`, and before every `atomicWrite`/`updateNetworkLedger`, so a halted run changes no page, body, evidence, manifest or ledger bytes. `assembleMain` and its import are deleted; `captureStdio` stays for `sync`.
- **D2** Grouping inside the one halt line:
  - *manifest group*: unstamped keep-set slug `s` where `siteId/s` is a `unit_id` of `_content-manifest.yaml` — derived through `selectedPageSlugs(manifestPath, siteId)` (units whose `path` starts `siteId/04-content/pages/`, so `dilutor_choice` units are excluded). The halt prints one `batch-lane.ts rewrite` line per affected site set with `--units` = the manifest `unit_id`s (`siteId/slug`, comma-joined), plus the instruction to re-enter at `content-writing`.
  - *retained-with-drafts group*: keep-set slug outside the manifest with both `04-content/briefs/<slug>.json` and `04-content/bodies/<slug>.body.md` on disk (`existsSync`, same test the removed loop ran). The halt prints `bun .claude/skills/write-satellite-content/scripts/assemble-page.ts <spec> <body>` per slug with resolved paths.
  - *retained-missing-draft group*: keep-set slug outside the manifest missing either draft file. The halt names the missing paths and the route: restore the drafts, or select the page in a new cycle and run content-prep and content-writing before finalizing.
- **D3** The printed rewrite command carries the nine positionals resolved and `--units`:
  `bun .claude/skills/_shared/scripts/batch-lane.ts rewrite <manifest> <batch-assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> content-writing write-satellite-batch --units <ids>` where manifest = `<artifactRoot>/_content-manifest.yaml`, batch-assignments = `<artifactRoot>/_batch-assignments.yaml`, handoff-dir = `<controlRoot>/content-handoffs/round-<N+1>` (N = highest existing `round-<n>` under `content-handoffs`, else 0), id-prefix = `content-<network_id>`, round = `N+1`, objective-file = `<handoff-dir>/objective.md`, log-dir = `.spec/writing/logs/write-satellite-batch`. These mirror `prepare-briefs.ts`'s `create` call (same PHASE/SKILL/id-prefix/log-dir); the objective file inside the new round dir is named by the command but created by the recovery step, not by finalize. (Answers "where each of the nine arguments is read from".)
- **D4** The rewrite-recovery dispatch text lives in `write-satellite-content/subroutines/phases/finalize.md` — the phase subroutine that owns the halt (answers "which satellite subroutine": today only write-content's `init-manifest.md` and the orchestrator `parallel.md` describe a rewrite dispatch; the satellite lane has none). It documents: enter at `content-writing` (newly declared), create the round dir and `objective.md` carrying prep's objective line, run the printed `batch-lane.ts rewrite` command, dispatch each emitted handoff to `write-satellite-batch`, then rerun finalize. Re-entry needs no prep state beyond the existing manifest, assignments, briefs and bodies (answers "whether re-entry needs prep state": `rewrite` re-derives handoffs from manifest + assignments; `selectUnits` accepts the pending ids; `evaluateAttempt` records the new attempt as a fresh `log_fingerprint`).
- **D5** Blueprint edit: `entry_phases` gains `content-writing`, and the Entry paragraph's parenthetical list gains it in the same edit. `test-satellite-network-blueprint.ts` and the phase schema need no change (`entry_phases` is already validated as a subset of `phases[].name`). The runbook's `entry_phases` enumeration at `runbook.md:116` is already incomplete today (omits `network-plan`); it is not widened by this leaf — noted for review.
- **D6** `v2-entry-phases.test.ts`: the `toEqual(EXPECTED_ENTRIES)` pin is deleted as a hand-copied list (signpost 4a / standing design); the test asserts `entry_phases` is a non-empty array of declared phase names. The "every declared entry resolves" test already drives the real `enter-blueprint.ts` CLI over each declared entry, and a dedicated case names `content-writing` and asserts phase + index.
- **D7** `write-satellite-batch/SKILL.md:92`: the sentence `finalize-network fails FINALIZE_MANIFEST_SCHEMA_INVALID on any evidence without it` becomes `finalize-network halts EVIDENCE_UNSTAMPED before any write on any evidence without it`. The rest of the worker contract is unchanged.
- **D8** Stale-test rewrite (standing design, "a test that pins a literal the change removes"): in `finalize-network.test.ts` the `test.each` "a unit closed without its assembly stamp is assembled during finalize" (3 cases) and "an unstamped evidence file with no body draft fails EVIDENCE_UNCOMMITTED" pin removed behavior; they are replaced by the criterion tests below.
- **D9** Halted-run write assertion: a recursive byte snapshot of `<site>/04-content/` plus `_content-manifest.yaml` before and after the run — proves no page, body, evidence or manifest byte changed and no `weave-manifest.json`/`refusals*` was created.
- **D10** No grants, no env vars, no paid or live stage: every proof is a local fixture run. `akrogon status` shows no `Missing:` lines and `env_names: []`.

## Read-first

- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — the recovery block (assembly loop) being replaced; `keepSetSlugs`, `selectedPageSlugs`, `loadSite`, `sync` call sites.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `keepSetSlugs` export, `unitFor` (`unit_id` = `siteId/slug`), `nextRound`, the `create` call site that fixes the nine argument values (PHASE `content-writing`, SKILL `write-satellite-batch`, `content-<network_id>`, `rootSpecDir()/writing/logs/write-satellite-batch`).
- `.claude/skills/_shared/scripts/batch-lane.ts` — `rewrite` usage/arg order, `selectUnits` refusals, `sync` semantics.
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `batchHandoffJson` (id/log_path/inputs construction), `batchItems`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt`, `unitStatus`, `requestIdFor` (top-level `rewrite:` key does not change the request id — `batch-lane-rewrite.test.ts` test 6), idempotent attempt recording by `log_fingerprint`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `main([spec, body])`, writes `pages/<slug>.md` + stamped `evidence/<slug>.json`.
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` + `test/run-in-process.ts` — fixture helpers (`makeRepo`, `writeConfig`, `writeSitemap`, `writeLinkPlan`, `writeDilutors`, `writeBrief`, `writeContentManifest`, `writePools`, `runMain`, `runFinalize`) reused by the new tests.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — frontmatter `entry_phases` + Entry paragraph.
- `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` — `EXPECTED_ENTRIES` pin, `runEnter`, `writeBlueprintState`, `declaredPhases`.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — `validateEntryPhases` (already drives every declared entry through the real CLI; stays green).
- `.claude/skills/write-satellite-content/subroutines/phases/finalize.md` — recovery text destination.
- `.claude/skills/write-satellite-batch/SKILL.md:92` — the `FINALIZE_MANIFEST_SCHEMA_INVALID` sentence.
- `learnings/LESSONS.md` — relevant: `bun test` needs `./` prefix; leaf artifacts go to the registered checkout's `issues/` tree; doc claims describing a changed surface get grepped, not single-sentence scoped.

## Interfaces used (unchanged)

- `batch-lane.ts rewrite` CLI — read-only consumer; `selectUnits` already accepts pending units and refuses unknown/empty/duplicate ids.
- `evaluateAttempt(handoffPath, logPath)`, `unitStatus(manifestDir, unit)` — the completion hook's outcome recording, invoked by the test exactly as `skill-completion.ts` does.
- `assemble-page.ts <spec> <body>` — already the worker's stamping step.
- `enter-blueprint.ts --at` + `resolveBlueprintEntryIndex` — resolves any declared entry; no code change.
- `advance-phase.ts` `coverageMissingUnits`/`unfinishedUnits` — unchanged pending-unit check at phase advance.
- `verify-network.ts` — unchanged stale-stamp checker (owned by open leaf `satellite-spread-copy`; not touched).

## Work units

Serial-solo: every wave holds exactly one unit (each unit owns the file another unit's tests may import indirectly, and U2 must precede U3's review-facing doc edits).

### Wave 1 — U1: blueprint entry declaration
Owns: `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (frontmatter `entry_phases` + Entry prose), `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` (pin → property + `content-writing` case).
Docs: the blueprint file itself is the doc.
Prerequisite: none.

### Wave 2 — U2: finalize halt and recovery printing
Owns: `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (preflight collection + grouped halt; delete `assembleMain` recovery), `.claude/skills/write-satellite-content/test/finalize-network.test.ts` (stale tests replaced by criterion tests).
Prerequisite: none. Shared test resource: none (self-contained tmp-repo fixtures).

### Wave 3 — U3: recovery docs
Owns: `.claude/skills/write-satellite-content/subroutines/phases/finalize.md` (recovery route text), `.claude/skills/write-satellite-batch/SKILL.md` (D7 sentence).
Docs: both files are the doc change named by the brief. Prerequisite: U2's halt wording (the text names the halt and the printed command shape).

Doc line: affected docs are the blueprint prose, `finalize.md` and `write-satellite-batch/SKILL.md`; `runbook.md` is left untouched (pre-existing incomplete enumeration, D5).

## Done-criteria proofs

### C1 — manifest unit with unstamped evidence halts; printed recovery completes it
New test `an unstamped manifest unit halts EVIDENCE_UNSTAMPED and the printed rewrite recovery completes it` in `finalize-network.test.ts`. Setup: `page-01` sitemap slug, manifest unit `site-1/page-01`, unstamped evidence `page-01.json` whose `slug` field says `other-page` (covers C3's filename rule), brief + body draft on disk, `writePools` for the rewrite preflight. Asserts: exit 1, `EVIDENCE_UNSTAMPED`, `site-1/page-01` and not `other-page`, the `batch-lane.ts rewrite` line with `--units site-1/page-01`, byte snapshot unchanged (D9). Recovery: parse the printed rewrite line into argv, write `_batch-assignments.yaml` (`batches: [{batch_id: 1, unit_ids: [site-1/page-01]}]`) and `objective.md` at the printed paths, run `batchLaneMain` in-process on the printed argv, read the emitted handoff, run `assembleMain([spec, body])` (the worker's assembly), write the worker log (`result: done`, `outputs` = page path), call `evaluateAttempt(handoff, log)` in-process, assert `unitStatus === 'complete'`, then `runFinalize` exits 0 and the manifest row reads `status: complete`.
Boundary: real `finalize-network.ts` + real `batch-lane.ts` + real `assemble-page.ts` + real `unit-outcomes.ts`; only the model's body-writing is fixture data.
Failure it catches: #634 — finalize writes page bytes the completion record hasn't hashed, sync flips the unit pending, phase advances pending.
Command: `akrogon run-check --name c1-halt-recovery -- bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`. Size: seconds. Rerun: on any edit to the four owned files.
Red before: today finalize assembles the draft (exit 0, page written) instead of halting; recorded below.
Entry at `content-writing` in the real recovery is proven by C4 (fixture has no orchestrator state; the test asserts the printed line carries `content-writing` as the phase arg).

### C2 — retained keep-set page outside the manifest: two cases
New test `a retained keep-set slug outside the manifest halts with assemble-page or the missing-draft route` in `finalize-network.test.ts`, one `test.each`-free pair of cases in one file. (a) brief + body draft exist: exit 1, `EVIDENCE_UNSTAMPED`, the `assemble-page.ts <spec> <body>` line with resolved paths; run `assembleMain` on those paths, rerun finalize, exit 0. (b) body draft missing: exit 1 naming the missing `bodies/<slug>.body.md` path and the restore/update-cycle route. No manifest unit covers `page-01` (manifest `units: []`); unstamped evidence + sitemap membership make it keep-set.
Failure it catches: a retained page silently re-assembled by finalize's second-writer path (same #634 mechanism outside the manifest).
Command: same file, `akrogon run-check --name c2-retained -- bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`. Seconds.
Red before: (a) assembles and exits 0; (b) fails `EVIDENCE_UNCOMMITTED`, not `EVIDENCE_UNSTAMPED`. Recorded below.

### C3 — filename-keyed halt
Covered inside C1's test: the draft file `page-01.json` carries `slug: 'other-page'`; the halt must name `site-1/page-01` and never `other-page`. Same command, same red.

### C4 — `content-writing` is a declared entry
New test `an entry at content-writing resolves` in `v2-entry-phases.test.ts`: `writeBlueprintState` then `runEnter('content-writing')`, assert exit 0 and `statePhase().phase === 'content-writing'` (index 4). Plus the rewritten property test (D6).
Command: `akrogon run-check --name c4-entry -- bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` and `akrogon run-check --name c4-blueprint -- bun ./.claude/workflow/scripts/test-satellite-network-blueprint.ts` (green baseline kept). Seconds.
Red before: `ENTRY_PHASE_NOT_DECLARED` on `content-writing`. Recorded below.

### C5 — neighboring suites stay green (no new tests)
`akrogon run-check --name c5-satellite -- bun test ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts`
`akrogon run-check --name c5-finalize -- bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`
`akrogon run-check --name c5-voice -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts`
`akrogon run-check --name c5-expected -- bun test ./.claude/skills/write-satellite-content/test/expected-work.test.ts`
`akrogon run-check --name c5-negative -- bun test ./.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`
Baselines recorded in `readiness.yaml` are all green at `f6d78baba`; these prove the leaf keeps them so. Minutes (voice-spine) to seconds.

## Condition check (decisions vs done-criterion conditions)

- "halts **before any write**" (C1/C2): D1's halt precedes every write path (`loadSite`→sync→atomicWrite→ledger). Reachable break: a write inside the collection loop — covered by D9's byte-snapshot case inside C1's test; the snapshot case fails on any stray write in the same invocation. Temporary-edit red: the pre-change code *is* the violation (it writes), recorded as red output.
- "naming `site/slug` and the recovery" (C1): stderr assertions on `site-1/page-01`, `batch-lane.ts rewrite`, `--units site-1/page-01`, `content-writing`. A printed command that omits the unit id or names the wrong phase fails these.
- "identified by file name, never by the `slug` inside it" (C3): the `slug: 'other-page'` draft + absence assertion. Breakable only by reading the field — the assertion fails on `other-page`.
- "running the printed command makes finalize complete" (C1/C2a): recovery actually executes `batchLaneMain` + `assembleMain`, not a replayed string check. A wrong arg (bad manifest path, wrong round dir) fails `rewrite` or the post-recovery finalize.
- "undeclared phase still fails" (C4): existing `ENTRY_PHASE_NOT_DECLARED` case on `content-verify` stays; new case proves `content-writing` is declared. Both run in one file.
- No `merge_checks` additions; the brief names no whole-suite requirement beyond C5's named files.

## Red-run records

- c1-halt-recovery (covers C1, C2, C3): RED as intended — `check c1-halt-recovery: 1`, log `implementation/check-c1-halt-recovery-1794959321176-2205723.log`. New C1 test fails at `expect(r.code).toBe(1)` received 0 (finalize assembled the unstamped draft and exited 0 — the #634 behavior); new C2 test fails the same assertion received 0. 14 pre-existing tests pass.
- c4-entry (C4): RED as intended — `check c4-entry: 1`, log `implementation/check-c4-entry-1794959324122-2209090.log`. `runEnter('content-writing')` exits 1 with `ENTRY_PHASE_NOT_DECLARED: "content-writing" is not a declared entry phase`; the other 6 tests pass, including the rewritten subset-property test and the undeclared-phase refusal.
- Tests committed on the leaf branch at `4d744da6b1` (before any product code).
- c5 suites: re-run green after the implementation diff (not run at planning; baselines at `f6d78baba` recorded in `readiness.yaml`).
- Grant counts: none — no grants in `readiness.yaml`, no paid or live operation planned or run this pass.

## Open limitations

- The printed `rewrite` command's `objective.md` is named inside the new round dir but written by the recovery step (finalize writes nothing); `finalize.md` documents writing it. A run with no prior `content-handoffs/round-*` prints `round-1` paths with the same rule.
- `runbook.md:116` keeps its already-incomplete `entry_phases` enumeration (missing `network-plan` today); out of this leaf's owned files, noted for review.

# Implementation Plan

Issue root: `issues/open/polish-framework-quality/04-lifecycle-law/17s-polish-issue-lifecycle/`
Status: implemented (M0–M6 executed 2026-07-05); QA reviewer pass complete with no blocking findings.

## Inherited Intent Snapshot

Requested change: Polish all 8 global issue-series skills in both mirrors plus the init-issues payload and repo issues/.scripts sync (~13.6k lines).
Execution outcome sought: mirrors role-swap-identical, payload caught up to repo behavior and repaired (`createdRepresentativePath` invariant), repo scripts byte-matched to the payload via the sanctioned sync lane, all prose and payload TS conforming to `.claude/docs/quality-standards.md` with observable behavior otherwise byte-for-byte preserved.
Why this implementation matters now: freshly stamped repos are broken today (payload lacks the `phase` verb the SKILL.md files mandate), and the `created` derivation instability is live — `--audit-bridge` exits 1 on `wire-lens-review` right now.
Constraints and exclusions: the Operator-Locked Decisions in the series seed bind in full; planning's Non-Goals bind (no direct edits to repo `issues/.scripts/`; no pre-port sync; `.env` excluded everywhere; locked template spans byte-frozen; the `createdRepresentativePath` repair is the sole authorized semantics carve-out).
Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: issue reaches I-ready after operator approval of this brief.

## Implementation Scope

- 16 global skill folders: `~/.claude/skills/{broadcast,check,consult,explain,implement,init,merge,seed}-issue*/**` and the `~/.codex` mirrors, including the init-issues payload (`~/.claude/skills/init-issues/payload/issues/.scripts/`, 8 TS files) and `~/.claude/skills/init-issues/scripts/sync-payload.ts`.
- Repo `issues/.scripts/*.ts` — updated ONLY through `bun run issues:pull-init-payload` as the final delivery step.
- The `.codex` payload mirror — updated ONLY through `sync-payload.ts` invoked with no `--into` args.

## Non-Goals

Inherited verbatim from `planning/plan.md` Non-Goals: no lifecycle semantics changes (phase names, CLI verbs, state fields, transition guards, checkpoint commits frozen; `createdRepresentativePath` invariant restoration is the sole carve-out); locked consult-issue template blocks byte-frozen; no direct edits to repo `issues/.scripts/`; no sync-lane run before the port and payload-side fix complete; no report/dry-run mode added to `sync-payload.ts`; no `.env` content in any recorded artifact; no git init under `~/.claude`/`~/.codex`.

## Deliverables

- Ported payload (`lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts` caught up to repo), `SELF_TEST_FILES` gaining `prune-worktree.ts` (manifest-contract restoration — `PAYLOAD_FILES` already lists it).
- The `createdRepresentativePath` invariant fix (agreed shape, both consultants converged): for directory artifacts, derive `created` from one `git log --diff-filter=A --format=%aI -- <leaf>/` scan taking the oldest entry; the single-file `--follow` derivation branch stays byte-compatible. Delivered with a fixture that fails on the pre-fix logic and pins both branches.
- Polished SKILL.md prose for all 8 skills in both mirrors (Workstream B) and the Part I payload polish with Decision 6 benchmarks (Workstream C).
- Synced repo `issues/.scripts/` (`assertByteIdentity` green), `.codex` payload byte-identical, parity notes per changed file, deferred findings, and the stored-`created` pre-sweep report.

## Risks

- **Changing `created` derivation re-derives every existing leaf.** `assertSeriesMatchesPhysical` runs on every transition (`issues/.scripts/lifecycle.ts:404`); a derivation that fixes `wire-lens-review` but mismatches a healthy series bricks that series' lifecycle. Mitigation: the M2 read-only pre-sweep of ALL open series' stored `created` values against the new derivation, before any sync; any mismatch escalates with the leaf name and both values.
- **`polish-hooks-tests` residue.** Its stored `created` was operator-patched to the drifted value during leaf 04's unblock; under the corrected derivation it is the single most likely post-fix mismatch. This is a named operator decision surfaced at M2 (accept a one-line state patch as part of this leaf's repair), never executor discretion.
- **Early sync regression.** The lane copies unconditionally (`sync-payload.ts` parses only `--into`); any pull before the payload is authoritative overwrites the repo's newer scripts (live-confirmed by leaf 04). The sync invariant: no lane invocation before M1+M2 complete; no-`--into` run after each completed payload batch; `issues:pull-init-payload` exactly once, at final delivery.
- **Fixture that proves too little.** The fixture must add a later tracked file that sorts before the materialization scaffold and prove `created` stays stable — the happy path alone misses the live failure. It must also pin the preserved single-file `--follow` branch.
- **Benchmark blind spot.** The fix changes the derivation primitive under the Decision 6 hot-listed `phase`/`transition` verbs; benchmarks must bracket the fix (before/after) and cover the `createdFor`/series-audit path, not only the user-facing verbs. Expected faster (one git invocation replaces `ls-files` + per-file `git log`), but measured, not inferred.
- **Prose changing law / manifest drift / secret leakage / unversioned roots.** Behavior-preserving edits only, deferred findings recorded separately; any new payload file requires `PAYLOAD_FILES` + `SELF_TEST_FILES` + fresh-stamp import proof or is not created; `.env` never enters a recorded artifact; M0 scratch copies are the only rollback and are not deleted until M6 is green.

## Ordered Execution Structure

Six milestones, each ending in a named verification gate and an abort action. Consult artifacts and lifecycle state stay in the control root throughout; repo-visible edits ride wherever implement-issue roots this leaf's work.

- **M0 — Baseline & staging (read-only).** Scratch-copy all 16 skill folders to local staging (`.env` never enters any recorded artifact). Record five baselines: `lifecycle --self-test` on payload and repo; read-only hash/diff of payload vs repo `issues/.scripts/` (expect the three-file lag); `docs:check-merge-recipe-coverage`; `docs:audit-drift`; the current `--audit-bridge` exit-1 on `wire-lens-review` as the defect's live "before" evidence. No sync-lane invocation. Abort: any baseline other than the expected lag/failure pattern stops the leaf for re-planning.
- **M1 — Repo→payload port.** `lifecycle.ts`, `prune-worktree.ts`, `classify-merged-issue-roots.ts`, one file at a time, payload `--self-test` after each; add `prune-worktree.ts` to `SELF_TEST_FILES` (restores the existing manifest contract; no fresh-stamp import proof needed). Escalate any line that encodes a behavioral fork; pick none silently.
- **M2 — Invariant fix, fixture first.** In the payload copy: write the fixture reproducing "later tracked file sorts before the materialization scaffold shifts `created` and fails `assertSeriesMatchesPhysical`"; confirm it fails against the ported pre-fix logic; apply the agreed directory-level oldest-addition derivation scoped to the directory-leaf branch only; confirm fixture and full self-test green. Then the pre-sweep: re-derive `created` for every leaf of every open series with the new logic and compare against stored `state.yaml` values (read-only); surface `polish-hooks-tests` (and any other residue) to the operator before proceeding.
- **M3 — `.codex` payload mirror.** `bun sync-payload.ts` with no `--into` args; its built-in `assertByteIdentity` green.
- **M4 — Prose polish (Workstream B), mirror-paired,** in planning's order: broadcast/merge/explain → check/implement/seed → consult-issue last. Edit the `.claude` copy, apply the role-swapped edit to `.codex`; role-swap-normalized diff green after each pair (normalizer encodes the documented swap list: names, tool names, the Standard Review Sequence reorder); locked template spans byte-frozen; grounding trio and Issue Root State normalized byte-identical; `docs:check-merge-recipe-coverage` green after the merge-issue pair, not only at the end.
- **M5 — Payload polish (Workstream C, gated).** Part I pass over the 8 payload files with per-file self-test; Decision 6 benchmarks (before/after timings for `phase`/`transition` and the `createdFor`/series-audit path, throwaway scripts) bracketing the invariant fix; `test-helpers.ts` only under the manifest-proof condition, else in-place alignment; `runSelfTest` split optional. Re-run the no-`--into` sync after any payload edit.
- **M6 — Delivery & verification.** `bun run issues:pull-init-payload` in the checkout where implement-issue roots this leaf's repo-visible edits (worktree if one is active, so `issues/.scripts/` rides the normal merge lane; control root otherwise) — exactly once. Gates, in order: `assertByteIdentity` green; repo `lifecycle --self-test` green; fixture green on the synced copy; `--audit-bridge` green across all open series with zero state-file hand-edits (any pre-approved `polish-hooks-tests` patch executed per the M2 operator ruling only); `docs:check-merge-recipe-coverage` on both mirrors; `hooks:typecheck`; `bun run framework:verify` once as the last gate. Then this leaf's own `C-ready` transition as the live machinery proof. Parity notes per changed file (no secret content); deferred findings recorded; scratch staging deleted only after everything is green.

## Parity Notes

Per changed file, why observable behavior cannot differ (no secret content anywhere):

- `~/.claude|.codex/skills/init-issues/payload/issues/.scripts/lifecycle.ts` — repo→payload port (byte-copy of the live, tested repo script), then the authorized invariant fix: `createdFor` now derives a directory artifact's `created` from one `git log --diff-filter=A --format=%aI -- <dir>/` scan taking the oldest entry; the single-file branch keeps the identical `--follow` invocation and oldest-entry selection, so file-artifact derivation is unchanged. `createdRepresentativePath` deleted (sole caller was `createdFor`). Self-test extended with the reproducing fixture (later tracked file `implementation/plan.md` sorting before `planning/plan.md` under the directory leaf, committed at a later date): confirmed failing against the ported pre-fix logic, green after the fix; the fixture also re-pins the file branch and re-runs `assertSeriesMatchesPhysical` post-commit. Repair pass addition: `auditLiveSeries` now resolves the lifecycle control root before discovering live series, matching the documented inert-worktree-snapshot law; the self-test mutates a managed worktree's copied `state.yaml` to a bad `created` value and proves worktree-launched audit still reads the control root.
- `~/.claude|.codex/.../payload/.../prune-worktree.ts`, `classify-merged-issue-roots.ts` — pure repo→payload byte-copies of the live scripts; per-file `--self-test` green after each copy. The stale payload `classify` carried `residualLeafFolderPresent`/`seriesLeafArtifactsByPhase` machinery that never existed in repo history (pre-squash lineage); overwritten per the plan's repo-authoritative ruling.
- `~/.claude/skills/init-issues/scripts/sync-payload.ts` — `SELF_TEST_FILES` gains `prune-worktree.ts` (manifest-contract restoration; `PAYLOAD_FILES` already listed it). Additive test-lane change only.
- `~/.claude|.codex/.../payload/.../merge-branch.ts`, `auto-commit-if-dirty.ts` — file-local rename `execGit` → `execGitText` to match lifecycle.ts vocabulary (the renamed helper returns text; `execGit` elsewhere is void). Non-exported symbols; both self-tests green.
- Repo `issues/.scripts/{lifecycle,merge-branch,auto-commit-if-dirty}.ts` (worktree) — changed ONLY via sanctioned `bun run issues:pull-init-payload` runs in the worktree; `assertByteIdentity` green; synced self-test, fixture, and worktree-launched `--audit-bridge` green.
- `issues/open/wire-lens-review/state.yaml` — five `created` values patched to the derived `2026-07-03T08:55:01+02:00` per the M2 operator ruling; no phase values touched. Final landing lane: the finalize command correctly skipped this foreign-series issue-folder path from the worktree commit, so the patch was applied in the control root and committed path-scoped there (`316a8f97`, matching the leaf-04 `polish-hooks-tests` precedent — state.yaml authority is the control root); the worktree's inert snapshot was reverted to its branch state and reconciles at merge. Control-root `--audit-bridge` green under the old derivation; the M2 pre-sweep proved the new derivation yields the same patched values, so the post-merge composition (new scripts + patched state) stays green.
- `merge-issue/SKILL.md` ×2 — dropped the stale `last_verified_at: 2026-05-25` tag (expiring metadata, Part II §2) and aligned the methodology-mirror concept list to the canonical six; split the ~430-word NORMALIZE list item into sub-bullets with every sentence byte-preserved; `docs:check-merge-recipe-coverage` green on both mirrors after the edit (the fixture instrument is the parity proof).
- `check|consult|explain|implement|seed-issue/SKILL.md` ×2 — removed the dead pointer "…lives in this plan's `## Locked Text Fragments`, `### Forbidden-term scan list`" from the shared grounding paragraph (target section exists nowhere; no validation scan references it; the excluded concepts stay enumerated inline in the same sentence); collapsed double blank lines (MD012). Grounding trio re-verified byte-identical across all five carriers post-edit.
- `broadcast-issue`, `init-issues` SKILL.md — reviewed, conforming; no edit.
- Line endings: the six edited SKILL.md pairs originally carried mixed CRLF/LF endings (LF residue from earlier leaves' edits inside CRLF files); the edit pass left them uniformly CRLF. Content diffs against the M0 scratch copies are exactly the intended edits; both mirrors received identical treatment, and the coverage gate re-passed after the normalization.

## Deferred Findings

Recorded for future changes, not smuggled into this polish pass:

- `normalizeRepoPath` copies diverge semantically: `audit-reference-index-drift.ts`/`classify-merged-issue-roots.ts` `.trim()` the input, `lifecycle.ts` (exported) does not. Behavioral alignment needs its own change.
- `test-helpers.ts` dedup skipped: the `PAYLOAD_FILES`/`SELF_TEST_FILES` manifest-proof condition was not exercised; duplicates verified verbatim (`assert` ×6, `assertThrows` ×5, `defaultRoot` ×3 all hash-identical) so in-place alignment needed no edits.
- `runSelfTest` in lifecycle.ts remains ~250 lines (optional structural split, plan-classified as never blocking).
- `parseSeriesRows` hand-rolled markdown-table parser: frozen and noted per planning.
- seed-issue's `## Activation And Fallback` deliberately diverges from the 4-way canonical section: seed-issue writes seeds in bare repos, so absent `issues/config.yaml` proceeds ungrounded instead of halting; its control-root sentence predates the inert-snapshot wording. Classified deliberate variant (bare-repo capability), not drift; wording catch-up would need its own reviewed change since it edits activation law.
- History rewrite residue: the c28ce385 squash means both old and new derivations date wire-lens-review leaves at `2026-07-03T08:55:01+02:00`; stored values were patched per operator ruling. Any future history rewrite re-creates this class of residue.

## Benchmarks (Decision 6)

Before = pre-fix repo module; after = post-fix payload module; same machine, same live repo workload:

- `createdFor` directory artifact: 52.1ms → 32.0ms mean (n=10); second directory artifact: 50.7ms → 26.2ms.
- `auditLiveSeries` (the `assertSeriesMatchesPhysical`/transition derivation path, all open series): 1274ms → 681ms mean (n=5).
- `phase` CLI verb: 0.100s before, 0.100s after (state.yaml read only; startup-dominated; the changed derivation is not on this path).
- Repair pass `transitionSeriesLeaf` plus checkpoint commit fixture: 89.9ms mean (n=10).

No regression; the fix replaces `ls-files` + per-file `git log --follow` with one directory-scoped `git log`.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-05
- Checked by agent: Claude
- Checker LLM: claude-fable-5
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of the Codex repair pass is clean: the repair diff is exactly `auditLiveSeries` control-root resolution (reusing the existing `resolveControlRoot` primitive) plus a self-test fixture that mutates a worktree's inert snapshot and proves the audit stays green; lifecycle.ts is byte-identical across the repo worktree and both payload mirrors; worktree `--self-test` and `--audit-bridge` and control-root `--audit-bridge` all exit 0, independently re-run this pass. The audit-discovery change is review-mandated, law-aligned (inert-snapshot rule), and recorded under Doc/Code Tensions — accepted, not a Non-Goals violation.

#### Fix Checklist
- [x] Repair pass: verify each open Codex finding against the implementation record merged into this file and check the satisfied items with evidence pointers; do not alter Codex's verdict prose.
  - Evidence: M2 pre-sweep rerun from the worktree against the control root returned `{"result":"ok","series":2,"leaves":24}`; role-swap-normalized mirror parity returned zero normalized diffs for shared files across all 8 skill pairs with `.env` excluded; payload/repo/.codex SHA-256 parity returned true for all 8 payload scripts; `hooks:typecheck` and `framework:verify` both exited 0.
  - [x] Resolve Codex's "re-run `--audit-bridge` from the implementation worktree" item explicitly: the worktree red is repaired in code by resolving `auditLiveSeries` to the control root before discovery; `bun issues\.scripts\lifecycle.ts --audit-bridge` from the implementation worktree exited 0 with `issues lifecycle: audit-bridge ok`.
- [x] Re-check (2026-07-05, Claude): independently verified the repair — commit scope is `issues/.scripts/lifecycle.ts` (+18/−3) plus plan.md evidence only; lifecycle.ts SHA-256 identical across repo worktree, `~/.claude` payload, and `~/.codex` payload; worktree `--self-test` and `--audit-bridge` exit 0; control-root `--audit-bridge` exit 0; `C-fix -> C-ready` checkpoint `4f07be4a` present on the control-root branch; worktree status clean.

### Review - Codex

- Last review date: 2026-07-05
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check is clean. The repair satisfies the open Codex findings: worktree-launched `--audit-bridge` now audits the control root, payload/repo/.codex scripts are byte-identical, required evidence is recorded, and the focused plus full verification gates exit 0.

#### Fix Checklist

- [x] Repair the live `--audit-bridge` failure before merge readiness.
  - [x] Run and record the M2 stored-`created` pre-sweep across all open series.
    - Evidence: repair rerun from the implementation worktree against the control root returned `{"result":"ok","controlRoot":"C:\\Code\\tamdoma-framework","series":2,"leaves":24}`.
  - [x] Resolve `wire-lens-review:blueprint-lens-phases` without unauthorized state edits, or record the operator-approved state repair if that is the chosen fix.
    - Evidence: prior operator-approved `wire-lens-review` state repair remains recorded above; this repair pass made no additional state edit and instead fixed `auditLiveSeries` so worktree invocations audit the authoritative control root.
  - [x] Re-run `bun issues\.scripts\lifecycle.ts --audit-bridge` from the implementation worktree and record a green result.
    - Evidence: command exited 0 with `issues lifecycle: audit-bridge ok`.
- [x] Complete or record the missing M4/M5/M6 contract evidence.
  - [x] Record role-swap-normalized mirror parity for all 8 skill pairs, excluding `.env` secret state.
    - Evidence: shared-file parity compared broadcast/check/consult/explain/implement/init/merge/seed pairs; zero missing shared files and zero normalized diffs, with only the known `.claude`-only `init-issues/scripts/sync-payload.ts` outside the pair.
  - [x] Record parity notes per changed file, deferred findings, and the stored-`created` pre-sweep report.
    - Evidence: `## Parity Notes`, `## Deferred Findings`, and the pre-sweep evidence in this checklist.
  - [x] Record Decision 6 benchmark results for `phase`, `transition`, and the `createdFor`/series-audit path.
    - Evidence: benchmark section now includes `phase`, `createdFor`, `auditLiveSeries`, and repair-pass transition fixture timing.
  - [x] Run or record the final `hooks:typecheck` and `bun run framework:verify` gates after the audit blocker is fixed.
    - Evidence: `bun run hooks:typecheck` exited 0; `bun run framework:verify` exited 0.
- [x] Re-check (2026-07-05, Codex): independently verified the repair and final gates.
  - Evidence: control-root phase is `C-ready`; worktree `bun issues\.scripts\lifecycle.ts --self-test`, worktree `bun issues\.scripts\lifecycle.ts --audit-bridge`, M2 control-root created sweep, role-swap-normalized mirror parity for all 8 issue skill pairs, payload/repo/.codex SHA-256 parity for all 8 payload scripts, `docs:check-merge-recipe-coverage`, `docs:audit-drift`, `hooks:typecheck`, and `framework:verify` exited 0.
  - Evidence: main and worktree each have exactly one live `17s-polish-issue-lifecycle` issue root, and both git indexes list the same canonical unprefixed series leaf paths.

### QA Reviewer - Codex

- Last QA date: 2026-07-05
- QA agent: Codex
- QA scope: repair pass for Claude and Codex review addendum findings.
- Findings: none.
- Evidence rechecked: control-root phase is `C-fix`; uncommitted repair scope is only `issues/.scripts/lifecycle.ts` plus this plan; `bun issues/.scripts/lifecycle.ts --self-test` exited 0; worktree-launched `bun issues/.scripts/lifecycle.ts --audit-bridge` exited 0; all 8 actual payload scripts are SHA-256 identical across repo, `~/.claude`, and `~/.codex`; `docs:check-merge-recipe-coverage`, `docs:audit-drift`, `hooks:typecheck`, and `framework:verify` exited 0.
- Notes: `git diff --check` exited 0 with line-ending warnings only; no whitespace errors. The prior noisy parity rerun included a non-existent `retire-issue.ts`, then the comparison was corrected from the actual payload file list.

## Regression Checklist

- [x] Phase names, CLI verbs (`phase`, `transition`, `advance`, `--self-test`, `--audit-bridge`), `state.yaml` fields, transition guards, checkpoint-commit behavior unchanged.
- [x] Single-file (`--follow`) `created` derivation byte-compatible pre/post fix; fixture pins both branches.
- [x] Locked consult-issue template blocks, forbidden-term lists, footer/label formats, and fixture-matched merge-issue sentences byte-identical pre/post polish.
- [x] Mirror diff for all 8 pairs empty after role-swap normalization; `AskUserQuestion`/`request_user_input` line and the Standard Review Sequence reorder preserved as documented vocabulary.
- [x] `type DiffEntry` export in `issues/.scripts/audit-reference-index-drift.ts` untouched (leaf-04 import); `issues/.scripts/` remains payload-portable (no imports from `.claude/workflow/scripts/`).
- [x] No series' lifecycle bricked: pre-sweep clean or operator-ruled before sync; post-sync `--audit-bridge` green everywhere.
- [x] Benchmarks show no regression on `phase`/`transition`/`createdFor` paths.
- [x] No `.env` content in any diff, note, or artifact.

## Rollout Notes

The sync is the rollout: until M6, the repo and this series' own transitions run on today's proven repo scripts, untouched. Rollback before M6 = restore payload/mirrors from M0 scratch copies (only lane; global roots unversioned). Rollback after a bad pull = `git checkout -- issues/.scripts/` (leaf-04 precedent). The leaf's own `I-ready`/`C-ready` transitions run on pre-sync repo code by construction; the post-sync `C-ready` transition doubles as the live acceptance proof.

## Done Means

Repo and payload byte-matched with all self-tests green, mirrors role-swap-identical, a directory leaf's `created` stable under later commits with `--audit-bridge` green across all open series and no hand-edited state, all repo gates (including `framework:verify`) green, and parity notes plus deferred findings recorded without secret content.

## Grounding Anchors

- `issues/.scripts/lifecycle.ts`
- `~/.claude/skills/init-issues/scripts/sync-payload.ts`
- `~/.claude/skills/init-issues/payload/issues/.scripts/prune-worktree.ts`
- `.claude/workflow/scripts/pull-init-issues-payload.ts`
- `package.json`
- `.claude/docs/quality-standards.md`

## Doc/Code Tensions

- Codex's independent position phrased Workstream C's payload polish as "optional and gated"; the planning brief gates only the `test-helpers.ts` dedup — the Part I pass and Decision 6 benchmarks are binding Decision 20 scope. Resolved at synthesis: M5 is a milestone, not a risk note.
- Codex's phase-4 prose bundled the no-`--into` sync with the final pull while its own checklist mirrors `.codex` right after restoration; resolved at synthesis in favor of the checklist ordering (M3), matching planning Workstream A2.
- `issues:pull-init-payload` syncs into whichever checkout invokes it (`pull-init-issues-payload.ts` resolves repoRoot from its own `__dirname`); neither planning nor either independent position named the receiving checkout. Resolved at synthesis: run it where implement-issue roots this leaf's repo-visible edits.
- Implementation ruling (2026-07-05): the plan's "Issue Root State normalized byte-identical" is satisfiable only for the genuinely shared clauses — the fresh-read mandate sentence is byte-identical across check/consult/implement/merge/explain, but the section's remaining content is per-skill behavioral law (check's review-state machine, implement's I-ready gate, consult's phase table) that byte-identity would delete. Shared clauses verified identical; per-skill law left untouched.
- Implementation finding (2026-07-05): the M0 baseline expectation "audit-bridge exit-1 on wire-lens-review is the createdRepresentativePath instability" was only partly right. The M2 pre-sweep showed all five wire-lens-review leaves mismatch under BOTH derivations because the c28ce385 history squash re-dated their artifacts; stored values predate the rewrite. Escalated per plan; operator ruled: patch all five stored `created` values (executed in the worktree copy of `issues/open/wire-lens-review/state.yaml`).
- Implementation finding (2026-07-05): `hooks:typecheck` initially failed because `typescript` was declared in package.json but absent from `node_modules`; `bun install` restored the declared environment (no dependency change), then the gate passed.
- Check finding (2026-07-05, Claude): the implementation plan.md forked across checkouts — implement-issue recorded the implementation evidence (parity notes, pre-sweep result, benchmarks, checked regression checklist) in the control-root copy while the review lane writes to the active worktree copy, so Codex's review ran against the stale worktree snapshot and flagged evidence as absent that exists control-root. Reconciled this pass by merging the control-root implementation record and the worktree Review Addendum into this worktree copy; the control-root copy intentionally carries no Review Addendum until merge.
- Check finding (2026-07-05, Claude): the worktree `--audit-bridge` red on `wire-lens-review` is the documented inert-snapshot composition (new scripts + reverted snapshot state), not a live defect — the control root is green under current scripts, and the new derivation's `auditLiveSeries` runs green against the patched control-root state (post-merge composition proof, executed this pass).
- Repair finding (2026-07-05, Codex): the worktree `--audit-bridge` red exposed a code/doc mismatch: `auditLiveSeries` still discovered `issues/open/**` from the execution root even though lifecycle docs define managed-worktree issue copies as inert snapshots. Resolved by making `auditLiveSeries` resolve the control root before live-series discovery, then syncing payload → `.codex` → repo through the existing lanes.

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis (2026-07-05): merged both independent implementation positions plus both rebuttal addendums. Adopted Claude's six-milestone runbook (Codex's rebuttal concurred), Codex's fix-scope boundary (directory branch only), Codex's manifest-restoration framing and `hooks:typecheck`/`framework:verify` gates (de-hedged to one final run), the converged directory-level oldest-addition fix shape, Claude's `--audit-bridge` baseline/acceptance pair and stored-`created` pre-sweep, Codex's batch-based sync invariant phrasing, Codex's benchmark extension to the `createdFor`/series-audit path, and the `polish-hooks-tests` residue as a named operator decision. Closed the receiving-checkout fork: final pull runs where implement-issue roots the leaf's edits. Phase advanced to I-synth; awaiting operator approval for I-ready.
- Implementation executed (2026-07-05, Claude / claude-fable-5): M0 baselines matched the expected pattern exactly (three-file lag; audit-bridge exit-1 "before" evidence); M1 three-file port + `SELF_TEST_FILES` registration, per-file self-tests green; M2 fixture confirmed failing pre-fix then green post-fix, pre-sweep found `polish-hooks-tests` CLEAN and all five `wire-lens-review` leaves stale — operator ruled mid-implementation to patch all five (AskUserQuestion, "Patch all 5 now"); M3 no-`--into` sync green; M4 mirror-paired prose polish (merge tag/NORMALIZE, dead-pointer removal ×5 pairs, MD012 cleanup, coverage green, all pair diffs documented-swaps-only); M5 payload Part I pass (execGitText rename ×2, in-place duplicate verification, deferred findings recorded) with Decision 6 before/after benchmarks; M6 single `issues:pull-init-payload` in the worktree, byte identity green, all gates green ending with `framework:verify`. Scratch staging retained until QA sign-off.
- Review - Codex (GPT-5 Codex session, 2026-07-05): checked Claude implementation against the synthesized contract. Found the live `--audit-bridge` acceptance gate still failing and required M4/M5/M6 evidence absent from issue artifacts; marked not merge-ready.
- Review - Claude (claude-fable-5, 2026-07-05): independent contract re-verification green — repo/payload/.codex byte identity across all six shared scripts, `createdFor` fix shape with `createdRepresentativePath` removed, worktree lifecycle self-test, both-mirror `docs:check-merge-recipe-coverage`, check-issue pair swap-normalized parity spot-check, `DiffEntry` export intact, no `workflow/scripts` imports in `issues/.scripts/`, and the post-merge composition proof (new-derivation `auditLiveSeries` green against the patched control-root state). Reconciled the forked plan.md by merging the control-root implementation record with the worktree Review Addendum in the worktree copy; Codex's subsection preserved verbatim. Composed phase over both present subsections stays `C-fix` (Codex items open; Codex already transitioned `C-ready -> C-fix` this cycle) — no-write hold, no transition call.
- Repair implementation - Codex (GPT-5 Codex session, 2026-07-05): repaired the worktree-launched `--audit-bridge` failure by making `auditLiveSeries` audit the lifecycle control root, added a self-test that mutates a managed worktree's inert snapshot and proves the audit remains green, synced payload to `.codex` and repo through the sanctioned lanes, reran the missing evidence gates, and checked the Claude/Codex review addendum items with evidence.
- QA reviewer pass - Codex (GPT-5 Codex session, 2026-07-05): reviewed the repair against the active addendum findings, verified the focused lifecycle gates plus payload/repo/.codex byte identity and final repo gates, found no blocking issues, and updated QA bookkeeping only.
- Re-check - Codex (GPT-5 Codex session, 2026-07-05): contract review clean after repair. Re-ran lifecycle self-test, worktree audit-bridge, M2 control-root created sweep, payload/repo/.codex SHA parity, docs gates, hooks:typecheck, and framework:verify; all exited 0. Composed result over present reviewer subsections: merge-ready, awaiting operator approval; phase already `C-ready`, held with no transition.
- Re-check - Claude (claude-fable-5, 2026-07-05): independently verified the Codex repair pass — repair diff limited to `auditLiveSeries` control-root resolution reusing `resolveControlRoot` plus a worktree-snapshot self-test fixture; lifecycle.ts byte-identical across repo and both payload mirrors; worktree self-test/audit-bridge and control-root audit-bridge re-run green; `C-fix -> C-ready` checkpoint confirmed. Composed result over both fully checked subsections: merge-ready, awaiting operator approval; phase already `C-ready`, held with no transition.

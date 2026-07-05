# Implementation Plan

Issue root: `issues/open/polish-framework-quality/04-lifecycle-law/17s-polish-issue-lifecycle/`
Status: synthesized execution brief; awaiting operator approval to advance to I-ready.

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

## Review Addendum

None yet.

## Regression Checklist

- [ ] Phase names, CLI verbs (`phase`, `transition`, `advance`, `--self-test`, `--audit-bridge`), `state.yaml` fields, transition guards, checkpoint-commit behavior unchanged.
- [ ] Single-file (`--follow`) `created` derivation byte-compatible pre/post fix; fixture pins both branches.
- [ ] Locked consult-issue template blocks, forbidden-term lists, footer/label formats, and fixture-matched merge-issue sentences byte-identical pre/post polish.
- [ ] Mirror diff for all 8 pairs empty after role-swap normalization; `AskUserQuestion`/`request_user_input` line and the Standard Review Sequence reorder preserved as documented vocabulary.
- [ ] `type DiffEntry` export in `issues/.scripts/audit-reference-index-drift.ts` untouched (leaf-04 import); `issues/.scripts/` remains payload-portable (no imports from `.claude/workflow/scripts/`).
- [ ] No series' lifecycle bricked: pre-sweep clean or operator-ruled before sync; post-sync `--audit-bridge` green everywhere.
- [ ] Benchmarks show no regression on `phase`/`transition`/`createdFor` paths.
- [ ] No `.env` content in any diff, note, or artifact.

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

## Addendum Log

- Scaffold created at series materialization.
- Implementation synthesis (2026-07-05): merged both independent implementation positions plus both rebuttal addendums. Adopted Claude's six-milestone runbook (Codex's rebuttal concurred), Codex's fix-scope boundary (directory branch only), Codex's manifest-restoration framing and `hooks:typecheck`/`framework:verify` gates (de-hedged to one final run), the converged directory-level oldest-addition fix shape, Claude's `--audit-bridge` baseline/acceptance pair and stored-`created` pre-sweep, Codex's batch-based sync invariant phrasing, Codex's benchmark extension to the `createdFor`/series-audit path, and the `polish-hooks-tests` residue as a named operator decision. Closed the receiving-checkout fork: final pull runs where implement-issue roots the leaf's edits. Phase advanced to I-synth; awaiting operator approval for I-ready.

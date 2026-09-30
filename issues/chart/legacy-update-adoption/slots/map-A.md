# Map A: factory-update intake (#106, #107, #108)

## #106 user-phase-gate blocks the updater
- Real at main. `user-phase-gate.ts:21-60` blocks every `Skill` call when the resolved phase actor is `user`. No skill exemption exists in any rule (`enforcement/rules/*.ts`).
- Reachability at current release: `admin-factory-update` is `lane: script`, `argument-kind: positional` (SKILL.md:6-8). Its body is one Bash command, `bun run framework:update`. Bash is not gated (`appliesTo.tools: ['Skill']`). Only the Skill call itself is blocked. Whether a user-typed `/admin-factory-update` emits a Skill tool call is a Claude Code harness question (researching).
- Operator preference in report: park the workspace for the update, restore after. Conflicts with the snapshot-updater lock Q5 "Never reads or writes the spec tree" (issues/closed/framework-update-snapshot/snapshot-updater/design.md:9). Also cannot run inside the skill: the gate fires before the skill body runs, so parking must live in the hook or be manual.
- Options: (a) exempt `admin-factory-update` by name in the gate, (b) manifest flag (e.g. `phase-gate: exempt`) read by the gate, exempting a declared set of operator-maintenance skills, (c) park/restore in the hook, (d) doc-only: run `bun run framework:update` directly.
- Recommendation: (b) or (a). The update touches framework files, never blueprint work, so the gate's purpose (stop AI doing the human's info-gathering) does not apply. Park/restore adds spec writes and a crash-recovery state for no gain.
- Pitfall: an exemption by prefix `admin-` would also free `admin-satellite-*` skills that do real network work.

## #107 legacy-to-snapshot transition fails
Three stacked failures on the "run your previous updater one last time" path. Verified in a pre-release consumer's legacy SKILL.md (clinique-la-roya `.claude/skills/admin-fetchmerge/SKILL.md:39-57`):
1. Legacy step 6 calls `run-root-artifact-merge.ts "$pre_merge_sha" "$upstream_sha"`. The forward (`admin-fetchmerge/scripts/run-root-artifact-merge.ts:8-10`) passes both through. `parseArgs` (`run-factory-update.ts:100-104`) takes the first as the release ref and fails on the second. Even one positional would be wrong: it would be the consumer's own pre-merge HEAD.
2. The legacy merge is still paused. `handleUnfinishedOp` (`run-factory-update.ts:172-188`) aborts only when MERGE_HEAD equals the incoming release SHA. Legacy step 1 merges `tamdomasource/main`, not release, so MERGE_HEAD never matches and the run exits "Unfinished git operation in progress".
3. Markerless provenance (`run-factory-update.ts:683-723`, `planUpdate` 306-322) only accepts HEAD blobs shipped on the release branch between genesis `b8026b2b` and incoming. A consumer last updated from main before genesis has blobs that never shipped on release, so every differing owned path refuses `unmatched-overlap` (exit 1, `--overwrite` does not clear it).
- Blast radius: 7 local pre-release consumers still on legacy fetchmerge with no marker: Arimed, flexadur, 360Wellness, corporate-site, north-fork-radiance, clinique-la-roya, SafiraMD. Stopsol already applied the manual workaround (HEAD ec6fdf455, marker 2ea28369).
- Locks: snapshot-updater Q6 "each consumer runs its current updater one last time; forwards stay one more release; no bootstrap". Foreclosed: documented bootstrap, two-release sequence.
- Options: (a) widen markerless provenance to accept any blob shipped on `tamdomasource/main` history (release = main minus issues/, so main blobs are framework-shipped), plus shim drops legacy positionals and aborts any paused merge whose MERGE_HEAD is a tamdomasource commit; (b) shim-only: forward drops positionals and lets the legacy merge commit first, so HEAD already equals upstream and markerless run sees equal entries (the manual workaround, automated); (c) make `--overwrite` also clear `unmatched-overlap` for markerless adoption; (d) doc the manual path.
- Leaning (a) or (b); needs a real run against one pre-release consumer copy.
- Pitfall: main includes issues/; any main-history walk must stay restricted to owned paths.

## #108 resolver draft omits outputs
- Real at main. `handoff-resolver.ts draft admin-project-status --mode direct` returns RESOLVED with no `outputs`; `validateHandoffEnvelope` (`validate-handoff-schema.ts:1239-1241`) and `validateHandoffOutputs` (1302-1308) always require them.
- Contract today: invoke-contract Step 5 (`.claude/workflow/orchestrator/invoke-contract.md:91`) makes the orchestrator write outputs. The resolver's RESOLVED only covers inputs (`handoff-drafting.md:34`). So the reported behaviour matches the contract; the defect is that "RESOLVED" reads as "ready to invoke".
- Not reachable via admin-factory-update at the current release (positional argument kind). Reachable via every handoff-kind crossing, e.g. the admin-satellite-* skills that use the canonical lane.
- Stale doc: `input-resolution.md:203` example still uses removed `outputs.deliverable_path`.
- Options: (a) resolver drafts `outputs.log_path` and `outputs.deliverable_dir` from the same prefix-to-category rule the spec-path validator uses (`skill-registry.ts:84`, `validate-spec-path.ts:12`), so RESOLVED always passes handoff-schema; (b) resolver reports outputs as missing_fields; (c) doc-only.
- Recommendation: (a). One rule, draft always valid.

## Split
Three independent issues, no ordering between them. #106 and #107 share the updater topic but touch different files (hook rule vs updater and shim). #108 is a different destination (handoff drafting), not factory-update.

## Fog
- Whether user-typed `/skill` fires PreToolUse Skill hooks (decides whether #106 is visible for direct operator use or only model-initiated calls).

## External operations to prove
- #107: `git fetch tamdomasource` plus a full legacy transition run on a throwaway copy of one pre-release consumer.

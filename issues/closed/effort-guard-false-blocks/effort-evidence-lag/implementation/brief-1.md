# Brief 1: guard core drops the running version, transcript-host deleted

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/effort-evidence-lag-u1`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/plan.md` (D1, D2)
Design: `/home/ivan/Work/infra/tamdoma/framework/issues/open/effort-guard-false-blocks/effort-evidence-lag/design.md` (effort-guard.ts, transcript-host.ts deletions)

## 1. Goal

Remove the running-version read from the pre-dispatch guard (plan D1) and delete `transcript-host.ts` plus its test with no substitute (plan D2). Post-run evidence classification stays unchanged.

## 2. Numbered acceptance criteria

1. `EvaluateInput` has no `runningVersion` field and `GuardReason` has neither `host-version-below-floor` nor `host-version-unknown`; `evaluateDispatch` contains no host-version check.
2. `.claude/hooks/infrastructure/transcript-host.ts` and `.claude/hooks/tests/transcript-host.test.ts` do not exist, and `git grep -n "findRunningVersion|transcript-host|host-version-unknown" -- .claude` returns nothing.
3. `HOST_VERSION_FLOOR`, `classifyEvidence`, and the evidence reason `host-version-below-floor` in `effort-evidence.ts:206-208` are unchanged.
4. `effort-guard.test.ts` passes: the input helper carries no `runningVersion`, the three running-version tests are gone, and effort-missing plus version-missing `classifyEvidence` mismatch cases exist next to the model-missing one.
5. `bun run hooks:typecheck` passes for the files this brief owns (other pre-existing type errors elsewhere in the tree are reported, not fixed).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/infrastructure/effort-guard.ts` (full file, 168 lines)
- `.claude/hooks/infrastructure/transcript-host.ts` (file to delete)
- `.claude/hooks/tests/effort-guard.test.ts` (input helper `:38-47`, running-version tests `:126-140`, classifyEvidence tests `:170-235`)
- Copy this pattern: `classifyEvidence` length-equality checks (`observed.models.length === observed.assistantMessages`) for the new missing-field mismatch tests.

## 4. Change list and needed interfaces

Owned paths (no other files): `.claude/hooks/infrastructure/effort-guard.ts`, delete `.claude/hooks/infrastructure/transcript-host.ts`, delete `.claude/hooks/tests/transcript-host.test.ts`, `.claude/hooks/tests/effort-guard.test.ts`. No prerequisites; no shared test resources. Later units consume the new `EvaluateInput`/`GuardReason` shapes.

```ts
type GuardReason =
  | 'effort-override-mismatch' | 'effort-cap-below-pin' | 'model-not-available'
  | 'slot-worker-pin-mismatch' | 'effort-pin-missing';
interface EvaluateInput {
  pin: EffortPin | null; slotPin?: EffortPin | null;
  envOverride: string | null; caps: EffortCap[];
  availableModels: AvailableModels; // runningVersion deleted
}
```

Edits: delete `GuardReason` members `:13-14` (`host-version-below-floor`, `host-version-unknown`); delete `EvaluateInput.runningVersion` (`:41`); delete the `:129-137` host checks in `evaluateDispatch`; rewrite the header comment (`:1-8`) to stop naming `transcript-host.ts`. Tests: drop `runningVersion` from the `input()` helper and delete the below-floor/at-floor/above-floor/unknown tests; add `classifyEvidence` cases for `efforts: []` and `hostVersions: []` with `assistantMessages: 1` expecting `mismatch`.

## 5. Do-not, reasons and exceptions

- Do not touch `pretool-skill.ts`, `effort-preflight.ts`, or any other consumer of the deleted module: a later unit owns each; this brief must leave the tree typechecking except for those known consumers, and you report their breakage rather than fixing it. Exception is a revised brief from B.
- Do not change `classifyEvidence`, `HOST_VERSION_FLOOR`, `compareVersions`, or `effort-evidence.ts`: criterion 3 pins them. Exception is a mismatch return with evidence, never a silent change.
- Do not invent a substitute version source (env var, latest-entry fallback): D2 forecloses them.
- Do not regenerate `checksums.json`: B does that last after all units land.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Restated: the exclusions hold because other units own the consumers and the checksums step must stay last; only a revised brief from B lifts them.

## 6. Ordered steps

1. Read the section-3 files; delete the two transcript-host files (criterion 2).
2. Edit `effort-guard.ts` per section 4 (criteria 1, 3).
3. Update `effort-guard.test.ts` per section 4: first run the file to show the old running-version tests failing against the new code (red), then apply the test edits and show green (criterion 4).
4. Run `bun run hooks:typecheck`; confirm the only errors, if any, are in files outside section 4 (criterion 5). Run the section-7 commands; paste results in the report.

Advisory size: about 2 files edited plus 2 deleted, under 12 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree, in this order (`bun install` first, then targeted checks, then the regression net):

```bash
bun install
bun test --isolate ./.claude/hooks/tests/effort-guard.test.ts
git grep -n "findRunningVersion|transcript-host|host-version-unknown" -- .claude
bun run hooks:typecheck
export AKROGON_BASE=fa6c347b1a36444e4028c8ff7c7aff413db8b30b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

B runs the full suite separately; do not substitute it here.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

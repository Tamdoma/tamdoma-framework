# Plan: promotion-without-git

Filesystem-only shared promotion plus a per-step recheck command that finishes a
failed or cut-off completion through the shared completer. Debate is off; this
synthesizes brief.md and design.md directly.

## Decisions

- D1 Promotion is filesystem-only. `ensureSharedPromotion` drops `isGitTracked`,
  `runGit`, the `git mv` branch and the trailing `git add`; the move is always
  `fs.renameSync`. `.gitignore` stays untouched. Tests run in a real `git init`
  repo carrying the shipped `.spec/` ignore rule and assert `git status
  --porcelain` plus `git ls-files` are unchanged by promotion.
- D2 New promotion order: write `promotion.yaml` inside the local root, one
  `fs.renameSync` to the shared root, then `promoted-to.txt` at the recreated
  local root. Fields unchanged (`promoted_at`, `promoted_by`, `artifact_kind`,
  `original_path`, `consumers`).
- D3 `promotion.yaml` is written on a fresh promote only if absent, and a
  repair path preserves a pre-existing record byte-for-byte: existing
  `consumers` entries are never rewritten.
- D4 One record rule serves old and new writers: parse
  `sharedRoot/promotion.yaml`, compare `original_path` (normalized) to this
  `localRootRelative`. A matching record plus present required artifacts is
  repaired and accepted (`alreadyPromoted`). A missing/unparsable record, a
  record naming another local root, or a missing required artifact is refused
  with the conflicting paths; both roots and the phase are untouched.
- D5 `alreadyPromoted` is true only after record match and artifact check. The
  current "shared root exists and local is missing" branch and any
  bare-destination acceptance are deleted.
- D6 "Required artifacts" is one shared obligation set. Export a
  `collectObligations(logPath, handoff, skillName)` helper from
  `deliverable-verification.ts` (union of its existing route, unit, log-facts
  collectors); promotion uses it for shared-root artifact checks and the
  verifier uses it for satisfaction. No second list.
- D7 Ordering stays verifier-then-promotion in
  `evaluateVerificationDisposition`, and circularity is removed by a read-only
  record probe: `shared-promotion.ts` exports
  `validatedPromotionRoots(deliverablePath): { localRootRelative,
  sharedRootRelative } | null`, which resolves canonical roots and returns them
  only when `sharedRoot/promotion.yaml` parses and its `original_path` names
  this local root. `evaluateVerificationDisposition` probes once for
  shared-ownership outputs and passes the result as the optional `promotion`
  parameter of `runDeliverableVerification`; obligation resolution remaps a
  path under `localRootRelative` to `sharedRootRelative` only under that
  validated record. A cut-off or completed earlier promotion therefore
  satisfies obligations at the shared root instead of failing on moved local
  paths; a missing or foreign record contributes nothing. `paths.ts` is not
  changed (no circular import).
- D8 `promoteSharedDeliverableForHandoff(inputPath, logPath?)` gains an
  optional `logPath` argument used only for obligation collection; callers
  without a log keep working (obligation list is empty, record check decides).
  `PromotionResult` keeps its shape plus optional `sharedRootPath`.
- D9 Recheck command: `bun .claude/hooks/scripts/recheck-completion.ts --step
  <name>` beside `effort-evidence-reconcile.ts`, exit 0 on completion applied,
  exit 1 naming the refused reason. It scans `skill_dispatches` for the record
  whose handoff phase equals `--step` (direct-mode records match on `skill`),
  then applies one eligibility rule:
    - missing record, or `claimed_at` absent → refuse `unknown step`;
    - `completion_outcome === 'passed'` → refuse `completion already passed`;
    - `claimed_at` inside `RECHECK_CLAIM_LIVE_MS` and `completed_at` absent →
      refuse `completion still running`;
    - current phase left the record's phase (state.md snapshot) → refuse
      `completion already passed`;
    - records predating the stamp: eligible only when `completed_at` is absent
      or the phase was never left (a blocked `shared-promotion-failed`
      completion is exactly this shape: `completed_at` set, no stamp, phase
      unchanged); an old passed record is caught by the phase-left rule or is
      already pruned.
  Eligible records run `completeDispatch(dispatch, ctx, held)` under
  `withLeaseLock` with `ctx.recheck: true`, replaying log resolve, outcome
  eval, gate skip logic, verification gates, deliverable verification and
  promotion repair, then progression through `withProgression` exactly as
  `advance-phase.ts` does. No worker is started.
- D10 `completeDispatch` gains `ctx.recheck?: boolean`. When set it skips
  `claimDispatch` and `recordEffortEvidence` (the record's `claimed_at` already
  stands), reuses the record's `session_id`, `agent_id` and `opened_at`
  unchanged, and bypasses the lease-owner check the same way `advance-phase.ts`
  does: `processVerifiedSkillCompletion` receives `leaseScoped: false` under
  the script's `withLeaseLock`, because a CLI recheck holds the lock but owns
  no session lease. `finalizeDispatchRecord` gains an outcome parameter and
  stamps `completion_outcome: 'passed' | 'blocked'` on the dispatch record;
  'passed' only when `processVerifiedSkillCompletion` reported a non-blocked
  disposition, 'blocked' for every other reached-terminal path (verification
  fail, promotion block, killed run). `processVerifiedSkillCompletion` /
  `processDirectSkillCompletion` return the disposition alongside the
  verification result so the stamp sees it. The stamp is the durable
  "completion passed" signal the recheck refuses on.
- D11 The `shared-promotion-failed` notice emitted in `posttool-core.ts`
  (shared-output branch) names the recovery line:
  `bun .claude/hooks/scripts/recheck-completion.ts --step <phase>`. The raw
  failure emit inside `shared-promotion.ts` stays unchanged; the
  operator-facing notice is the posttool-core one.
- D12 "Still running" is the claim window, not process liveness: a completion
  is bounded in seconds, so an uncompleted claim older than
  `RECHECK_CLAIM_LIVE_MS` (bounded constant co-located with the recheck,
  ~5 min) is the cut-off shape and is eligible. Records lacking
  `completion_outcome` because they predate the stamp are eligible only when
  `completed_at` is absent and the claim is stale.

## Read-first paths

- `.claude/hooks/infrastructure/shared-promotion.ts` — promotion module under rewrite.
- `.claude/hooks/infrastructure/deliverable-verification.ts` — obligation collectors (route, unit, log-facts) and `obligationSatisfied`.
- `.claude/hooks/posttool/posttool-core.ts` — `evaluateVerificationDisposition` shared-output branch and `processProgression`.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` claim, `processVerifiedSkillCompletion`, `finalizeDispatchRecord`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `claimDispatch`, `finalizeDispatch`, `SkillDispatch` record fields, `DECLARED_OUTPUT_WINDOW_TTL_MS`.
- `.claude/hooks/infrastructure/session-lease.ts` — `withLeaseLock`, `withLeaseOwner`, `HeldLease`.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts` — CLI script shape: shebang, usage, `main()`, exit codes.
- `.claude/workflow/scripts/advance-phase.ts` — progression under `withLeaseLock` and refused-reason exit conventions.
- `.claude/hooks/tests/shared-promotion.test.ts` — fixture repo pattern to keep (repointed at the ignore-rule repo).
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — completer fixture: temp root, `setTestSpecRoot`, dispatch seeding via state.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot`.
- `.claude/hooks/infrastructure/paths.ts` — `readPromotedTarget`, `resolveDeliverable` (unchanged; marker format untouched).
- `.claude/hooks/infrastructure/step-commit.ts` — `.spec/` blocklist; unchanged.
- `.claude/workflow/orchestrator/verification.md`, `invoke-contract.md` — doc lines to update.
- `learnings/LESSONS.md` — leaf artifacts go to the registered checkout's issues tree; `bun test ./<path>` needs `./`; fixtures pin cwd not ambient env.

## Interfaces

- `promoteSharedDeliverableForHandoff(inputPath: string, logPath?: string): PromotionResult`
  — `PromotionResult` unchanged plus optional `sharedRootPath: string`.
- `collectObligations(logPath: string | null, handoff, skillName): { obligations: DeclaredObligation[]; unknown: ObligationUnknown[] }` — new export in `deliverable-verification.ts`.
- `runDeliverableVerification(logPath, handoff, skillName, promotion?: { localRootRelative: string; sharedRootRelative: string })`.
- `completeDispatch(dispatch, ctx: CompleteDispatchContext & { recheck?: boolean }, held?)`.
- `SkillDispatch.completion_outcome?: 'passed' | 'blocked'` — new optional field written at finalize.
- Recheck CLI: `recheck-completion.ts --step <name>`; usage exit 2, refused exit 1, applied exit 0.

## Checklist

### Wave 1 — U1: promotion module + verifier remap

Owns: `.claude/hooks/infrastructure/shared-promotion.ts`,
`.claude/hooks/infrastructure/deliverable-verification.ts`,
`.claude/hooks/tests/shared-promotion.test.ts`.

- Remove `isGitTracked`, `runGit`, `git mv`, `git add`; record-before-rename
  order per D2; record rule per D3–D5; artifact check via D6 export.
- Export `collectObligations`; add optional `promotion` param and validated
  shared-root remap in `obligationSatisfied` per D7.
- Extend `shared-promotion.test.ts`: record-order, repair, refusal, consumers
  preserved, legacy acceptance, git-index-unchanged in the `.spec/`-ignored
  git repo; delete staging-dependent expectations.

### Wave 2 — U2: completer ordering + outcome stamp

Owns: `.claude/hooks/posttool/posttool-core.ts`,
`.claude/hooks/posttool/skill-completion.ts`,
`.claude/hooks/infrastructure/hook-state-core.ts` (`SkillDispatch` field),
`.claude/hooks/infrastructure/hook-state-tracking.ts` (`finalizeDispatch`
outcome parameter).

Depends on U1 (uses `promotion` param and `collectObligations`).

- `evaluateVerificationDisposition`: pass `promotion` context into
  `runDeliverableVerification` for shared outputs; enrich the
  `shared-promotion-failed` emit with the recheck command line per D11.
- `CompleteDispatchContext.recheck`; skip claim + effort-evidence record on
  recheck per D10; stamp `completion_outcome` at `finalizeDispatchRecord`.

### Wave 3 — U3: recheck script + completion-boundary test

Owns: `.claude/hooks/scripts/recheck-completion.ts` (new),
`.claude/hooks/tests/promotion-recheck.test.ts` (new).

Depends on U2 (needs `ctx.recheck`, `completion_outcome`, the notice text).

- Script per D9: record lookup, eligibility rules, `withLeaseLock` +
  `completeDispatch` replay, refused-reason exit 1.
- Completion-boundary tests per criteria 1–6 in a `git init` temp repo with
  the shipped `.spec/` ignore line.

Units have disjoint owned paths except the U1→U2 dependency (verifier export,
promotion param) and the U2→U3 dependency (`ctx.recheck`, stamp, notice).

### Documentation

- `.claude/workflow/orchestrator/verification.md`: promotion is a filesystem
  rename (no git staging); add the recheck line to the failure-note text and
  the execution-order block.
- `.claude/workflow/orchestrator/invoke-contract.md`: posttool-skill bullet
  gains the promotion-failure recovery via `recheck-completion.ts --step
  <phase>`; note the claim-state reuse in the completion description.
- One line each; no other docs name staging or the old failure recovery
  (manual advance was never documented as recovery).

## Verification

Proof runs through the blocking `selftest` check (`bun run hooks:selftest`,
which runs `bun test --isolate --parallel=8 ./.claude/hooks/tests`). Per
criterion:

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/promotion-recheck.test.ts` | promotion re-adds git staging or blocks under `.spec/` ignore | seconds | shared-promotion or ignore-rule change |
| 2 | same file | repair path accepts wrong record or skips artifact check | seconds | record/repair logic change |
| 3 | same file | refusal drops paths or mutates roots | seconds | refusal logic change |
| 4 | `bun test ./.claude/hooks/tests/shared-promotion.test.ts` | `consumers` rewrite on repair | seconds | promotion.yaml write path change |
| 5 | promotion-recheck.test.ts | legacy (old-order) state refuses instead of finishing | seconds | record field or order change |
| 6 | promotion-recheck.test.ts | recheck starts worker, re-claims, or accepts passed/unknown/running | seconds | claim-state or recheck eligibility change |

Gate: `bun run hooks:selftest` green after implementation (blocking check
`selftest` per issues/config.yaml and `akrogon config`).

## Planned tests and intended reds

New file `.claude/hooks/tests/promotion-recheck.test.ts` (completion boundary)
plus cases in `shared-promotion.test.ts`. Each planned red is recorded below
with its output after the run.

Observed reds at plan.synthesis (bun test, current code):

- C1: `completion promotes shared deliverable with the git index and status
  unchanged` — base path emits `[WARN][shared-promotion-failed] … The
  following paths are ignored by one of your .gitignore files: .spec` and the
  phase stays `promote` (the #217 failure reproduced).
- C1 notice: `promotion failure notice names the recheck command for the
  step` — output carries `shared-promotion-failed` but not
  `recheck-completion.ts --step promote`.
- C2/C3/C4/C5/C6 recheck cases — `error: Module not found
  .claude/hooks/scripts/recheck-completion.ts` (9 reds; the three refusal
  tests that pass today pass vacuously on the missing module and are proven
  by their refusal assertions once the script exists).
- C4 unit: `a retry over a cut-off promotion preserves existing consumers
  entries` — `Shared deliverable already exists without a forwarding marker`
  instead of `alreadyPromoted` repair.

Selftest check run at synthesis: 3690 pass / 12 fail; the 10 above plus two
pre-existing `bun runtime pin` reds unrelated to this leaf.

Tests committed ahead of product code: `aae37f1e3` (new file),
`07ec66600` (existing-file case, Test-Change trailer).

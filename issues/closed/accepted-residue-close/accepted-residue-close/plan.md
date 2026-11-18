# Plan: accepted-residue-close

Seed #680. `skill-completion.ts` vetoes `LOG_RESIDUE` whenever a residue log lands, skips the
verification gates on that evidence and returns `blocked`, so a PARTIAL phase whose residue the
operator accepts can never close. The close this leaf wires: excuse `LOG_RESIDUE` only when every
coverage obligation of that attempt's log is recorded as an operator-accepted, current leftover
problem; `recheck-completion.ts --step <phase>` (already executing the skipped gates before its
lease lock and reusing the shared completer) then consumes the gate results, runs shared
promotion, commits the step and advances the walk. `record-residue-acceptance.ts` prints that
exact recheck command so the operator has one canonical follow-up.

## Decisions

- **D1 — the `LOG_RESIDUE` excuse** (`.claude/hooks/posttool/skill-completion.ts`, ~lines
  300-460). Inside the `logPath !== null` branch, after `recordLeftoverProblems` ran (so the
  attempt's problems exist under today's ids), compute
  `residueExcused = logFailure?.code === 'LOG_RESIDUE'
    && facts.coverage.obligations.length > 0
    && every obligation maps to a live leftover problem attributed to this attempt
       (problem.dispatch === dispatch?.window_key ?? null, matching attributedProblems;
       problem.location === logPath, problem.obligation === obligation)
    && residueDisposition(state, problem.problem_id, readResidueFreshness()) is
       { status: 'accepted', current: true }`.
  `residueDisposition` reads `residue_acceptances[problem_id]` — acceptances are keyed to the
  log's sha256 `evidence_revision`, so an acceptance recorded for another attempt's bytes never
  matches a new `problem_id`, and a stale `entered_at` or changed bound artifact returns `void`.
  `LOG_RESULT_FAILED` and `LOG_FACTS_UNRESOLVED` are never excused; `residueExcused` is only
  ever consulted on `LOG_RESIDUE`.
  When `residueExcused`: drop `logFailureEvidence` out of `gateSkipReason` (so
  `consumeVerificationGates` consumes the runs `recheck-completion.ts` executes before its
  lock), drop it out of `failureEvidence` (so `recordDispatchSkillFailure` stamps no
  `failure_evidence` and `recordUnattributedFailureProblem` records no hard-break), let
  `processVerifiedSkillCompletion` run when gates and verification pass, and bypass the
  `logFailure` branch in the final result classification. `GATE_FAILED` / `GATE_UNRUN`,
  `VERIFICATION_FAILED`, `PROGRESSION_BLOCKED`, `HALT`/`STATUS_FAILED`, `SKILL_FAILURE`,
  `CONTEXT_DELIVERY_FAILED` keep their existing returns unchanged.
- **D2 — `recheck_command` field** (`.claude/workflow/scripts/record-residue-acceptance.ts`):
  the one JSON stdout object gains a `recheck_command` key alongside `recorded`, `routed`,
  `open`, `refused` (still exactly one JSON document — leaf-review-C's note stands). Value:
  `bun .claude/hooks/scripts/recheck-completion.ts --step <step> --session <session_id>
  --window <window_key> --opened_at <opened_at>` when every recorded acceptance resolves to
  one live `skill_dispatches` record through its problem's `dispatch` field (`<step>` =
  handoff `phase`, else the record's `skill`); `bun .../recheck-completion.ts --step <phase>`
  (the candidate-scan form) when recorded problems share one non-`direct-mode` phase but no
  unique live attempt; `null` when `recorded` is empty or phases disagree. The selector form
  pins the attempt the operator just accepted; `resolveSelector` refuses a replaced attempt.
- **D3 — docs agreement**: `residue-triage.md` names the printed `recheck-completion.ts` as
  the close after acceptance (replacing "attempts the allowed transition in one checked
  operation" and naming that it runs the skipped required checks against the accepted
  revision, promotion and the step commit); `invoke-contract.md` Step 7 names the printed
  recheck command as the reconciliation path for an accepted residue log and states a bare
  `advance-phase.ts --from` runs no route-bound gates and no promotion; the
  `advance-phase.ts` header states the same scope (it never executes
  `executeVerificationGates` or `promoteSharedDeliverableForHandoff` — both live in the
  completer path).
- **D4 — test placement** (deviates from the design's "cases beside" list): criterion 1-3
  cases extend `.claude/hooks/tests/promotion-recheck.test.ts`, whose fixture already builds
  the full boundary (real `posttool-skill.ts` spawn, real `recheck-completion.ts` spawn,
  shared-output promotion, blueprint advance) the criteria require; duplicating that fixture
  inside `phase-aware-residue.test.ts` adds machinery without adding a boundary. Criterion-2
  CLI cases extend `.claude/workflow/scripts/check-residue-acceptance.test.ts`, which owns
  the acceptance CLI's stdout contract. Doc agreement lives in a new
  `.claude/workflow/scripts/residue-close-docs.test.ts` so no unit owns another unit's test
  file.
- **D5 — `posttool-core.ts` is not edited.** The merged recovery-shape pick dropped the
  deliverable-verification excuse (`openDeliverableProblems`) with it; the leaf's Owned list
  keeps `posttool-core.ts` reused unchanged. A missing or failing deliverable still blocks the
  excused close through `runDeliverableVerification` — criterion 2's missing-artifact arm
  proves exactly that.
- **D6 — wave shape**: three units, one wave. Owned paths are disjoint, no shared test
  resource, no prerequisite between units.

## Read-first paths

- `.claude/hooks/posttool/skill-completion.ts` — the `LOG_RESIDUE` veto, `gateSkipReason`,
  `failureEvidence`, `gateExcused`, result classification (edited).
- `.claude/hooks/infrastructure/residue-triage.ts` — `residueDisposition`,
  `attributedProblems`/`attemptEvidenceClear` attribution shape, `buildTriageProblems`,
  `recordLeftoverProblems` inputs.
- `.claude/hooks/scripts/recheck-completion.ts` — runs `executeVerificationGates` before the
  lease lock, replays the record through `completeDispatchResult(..., recheck: true)`
  unchanged.
- `.claude/hooks/posttool/posttool-core.ts` — `evaluateVerificationDisposition`,
  `promoteSharedDeliverableForHandoff`, `processProgression`/`checkedProgression` (reused
  unchanged).
- `.claude/hooks/infrastructure/verification-gates.ts` — `executeVerificationGates`,
  `gateRunCurrent`, `problemRecordContext`, `bindingsFor` (reused unchanged).
- `.claude/hooks/infrastructure/step-commit.ts` — `commitStepOutputs` (reused unchanged).
- `.claude/workflow/scripts/record-residue-acceptance.ts` — JSON stdout contract (edited).
- `.claude/workflow/scripts/advance-phase.ts` — header plus `decide()` close coverage
  (header edited, code unchanged).
- `.claude/workflow/orchestrator/residue-triage.md`,
  `.claude/workflow/orchestrator/invoke-contract.md` — runbook agreement (edited).
- `.claude/hooks/tests/promotion-recheck.test.ts` — recheck E2E fixture (extended).
- `.claude/workflow/scripts/check-residue-acceptance.test.ts` — acceptance CLI contract
  (extended).
- `.claude/hooks/tests/residue-verdicts.test.ts` — in-process `completeDispatch` harness,
  `gateExcused` precedent (read only).
- `learnings/LESSONS.md` + `learnings/history/` — read; no reusable lesson for this leaf
  (closest: 2026-10-21 null-context log reader, 2026-10-29 veto-recovery-illegal — both
  already encoded as the checks this leaf's tests assert).
- `issues/chart/installed-site-recovery/slots/{map-C,leaf-review-C}.md` — binding
  reproduction and review notes for #680 (line numbers in leaf-review-C refer to the
  installed copy; the worktree code matches at ~lines 300-460).

## Needed interfaces

- `residueDisposition(state, problemId, fresh)` — already exported.
- `readTriageProblems()`, `readResidueFreshness()`, `triageProblemId` — already exported.
- `normalizeRepoRelative` — already imported in `skill-completion.ts`.
- `readHookState(true)` — already imported.
- `replayCommand(dispatch)` — already exported; used by `gateRecoveryCommand` today. The
  acceptance script's `recheck_command` builds the same argv shape inline (it lives outside
  the hooks import surface but already imports from `hooks/infrastructure/*`).
- `parseHandoffFile` — already used by the acceptance script's consumers; needed only if the
  step name falls back to the record's handoff.

## File/criterion checklist

Done-criteria → proof (each names test + command; all new tests land red-first in one test
commit, before product code):

### U1 — `.claude/hooks/posttool/skill-completion.ts` (D1)

- **C1**: on an ordinary phase (no checkpoint, not parallel/repair) with shared outputs and
  step commits, a PARTIAL log whose residue is all accepted-current closes through the
  printed recheck command: gates run, shared output promotes, step commits, walk advances,
  original log bytes unchanged.
  Proof: `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts` — case
  "the printed recheck command closes an accepted residue: gates run, the shared root is
  promoted, the step commits and the phase advances with the PARTIAL log unchanged".
  Boundary: real spawned `posttool-skill.ts` + real `recheck-completion.ts` on a temp git
  repo with a blocking gate seeded under `verification-gates.json`.
  Observation after: exit 0, `step 'promote' completed`, `phase === 'finish'`,
  `.spec/shared/deliverables/design/tokens/tokens.yaml` + `promotion.yaml` on disk, `git
  status`/`git ls-files` unchanged (step commit runs; the shipped `.spec/` ignore means
  nothing is staged), log sha256 identical, the skipped-check `unknown:` problem cleared by
  `consumeGateRunSideEffects`, `recheck_command` output carries the full
  `--session/--window/--opened_at` selector.
  Observation before (red, run `final-red-promotion-recheck`, kept log
  `implementation/check-final-red-promotion-recheck-1794994438068-3901623.log`): first
  posttool blocks `LOG_RESIDUE`; after acceptance the recheck exits 1 with
  `unresolved: Skill test-promote blocked: LOG_RESIDUE` and the phase stays `promote` —
  the seed's exact symptom; `recheck_command` is `undefined` (case fails at the
  `toBe` on the printed command).
  Size: seconds. Rerun trigger: changes to `skill-completion.ts`, `recheck-completion.ts`,
  promotion/advance paths, or this test file.
- **C2**: the same recheck still blocks with (a) an unaccepted obligation, (b) a stale
  acceptance (`entered_at` no longer current), (c) a `FAILED` result, (d) a required
  artifact missing. Case (d) rides `runDeliverableVerification` (outputs.tokens_file check).
  Proof: same command, four cases —
  - "recheck keeps blocking while any residue obligation is unaccepted" (two obligations,
    one accepted) — exit 1, `phase === 'promote'`.
  - "recheck keeps blocking on a stale acceptance" (`phase_entered_at` bumped past
    `opened_at` after acceptance) — exit 1, `phase === 'promote'`.
  - "recheck keeps blocking a failed result" (`result: FAILED`, `coverage: complete`) —
    exit 1, `LOG_RESULT_FAILED`, `phase === 'promote'`.
  - "recheck keeps blocking when a required artifact is missing" (`tokens.yaml` deleted) —
    exit 1, `phase === 'promote'`.
  Trace notes: (a), (b) and (c) pass green-first at planning — today's `LOG_RESIDUE` veto
  already blocks them; break 1 (below) proves (a) and (b) fail when the veto drops
  unconditionally, so their guard value lands with the implementation. (c) is never
  reachable through `LOG_RESIDUE` — `checkContradictions` throws `LOG_FACTS_UNRESOLVED`
  on residue+FAILED, and FAILED+complete is `LOG_RESULT_FAILED`; both sit outside the
  excused code by construction. (d) is red at planning because the veto masks the
  downstream evidence (stdout names `LOG_RESIDUE`, not `tokens.yaml`); after the excuse
  lands it flips green through `runDeliverableVerification`, upstream of every changed
  line.
- **C3**: a gate failing during that recheck blocks the close despite accepted residue.
  Proof: same command, case "a gate failing during the recheck still blocks the close" —
  residue accepted, gate script seeded to exit 1, recheck exits 1 naming
  `verification gate failed`, `phase === 'promote'`.
  Deliberate break at planning: `residueExcused ||` in `gateExcused` (run
  `break2-gate-excused`, kept log
  `implementation/check-break2-gate-excused-1794994424401-3880098.log`) turns this case
  red — `recheck-completion: step 'promote' completed`, `phase-auto-advanced`, the failing
  gate's WARN sits beside the wrongful close. Reverted.

### U2 — `.claude/workflow/scripts/record-residue-acceptance.ts` (D2)

- **C2-support (design D2)**: the acceptance JSON prints the exact recheck command for the
  accepted attempt, still one JSON document.
  Proof: `bun test --isolate ./.claude/workflow/scripts/check-residue-acceptance.test.ts` —
  cases: "stdout is one JSON document carrying `recheck_command` with the accepted
  attempt's `--session/--window/--opened_at` selector" and "`recheck_command` is `null`
  when no acceptance was recorded".
  Observation before (red, run `crit2-acceptance-cli`, kept log
  `implementation/check-crit2-acceptance-cli-1794994301561-3814784.log`):
  `summary.recheck_command` is `undefined`; `toBeNull` case receives `undefined`.
  Size: seconds. Rerun trigger: changes to the CLI's stdout shape or the selector recipe.

### U3 — docs (D3)

- **C4**: `advance-phase.ts` header, `residue-triage.md` and `invoke-contract.md` name the
  recheck command as the close after acceptance and state a bare `--from` runs no
  route-bound gates and no promotion.
  Proof: `bun test --isolate ./.claude/workflow/scripts/residue-close-docs.test.ts` —
  assertions that each file names the literal commands `recheck-completion.ts` (the
  post-acceptance close) and `advance-phase.ts --from` (the bare close). The criterion's
  semantic statement — what bare `--from` does not run — is judged by the reviewing seat
  against the code, not by phrase matching (corrected under check-issue's prose-wording
  rule, review B-F3, 2026-11-18).
  Observation before (red, run `crit4-docs`, kept log
  `implementation/check-crit4-docs-1794994301318-3814786.log`): 5 of 6 cases fail —
  `residue-triage.md` claims acceptance "attempts the allowed transition in one checked
  operation" and never names `--from` scope; `invoke-contract.md` never states the bare
  `--from` gate/promotion gap; the `advance-phase.ts` header fails all three assertions.
  Size: seconds. Rerun trigger: edits to the three doc surfaces.

### Affected docs

- `.claude/workflow/orchestrator/residue-triage.md` — edited (human runbook).
- `.claude/workflow/orchestrator/invoke-contract.md` — edited (human runbook).
- `.claude/workflow/scripts/advance-phase.ts` — header comment edited.
- No agent-facing SKILL.md or other doc is affected (grep across `docs/`,
  `.claude/workflow/orchestrator/`, `.claude/skills/*/SKILL.md` found no other surface
  describing the residue close; `verification.md` covers the promotion-failed recheck only
  and stays accurate).

## Wave plan

| Wave | Unit | Owned paths | Shared test resources | Lands after |
|------|------|-------------|------------------------|-------------|
| 1 | U1 | `.claude/hooks/posttool/skill-completion.ts`; `.claude/hooks/tests/promotion-recheck.test.ts` | none | — |
| 1 | U2 | `.claude/workflow/scripts/record-residue-acceptance.ts`; `.claude/workflow/scripts/check-residue-acceptance.test.ts` | none | — |
| 1 | U3 | `.claude/workflow/scripts/advance-phase.ts` header; `.claude/workflow/orchestrator/residue-triage.md`; `.claude/workflow/orchestrator/invoke-contract.md`; `.claude/workflow/scripts/residue-close-docs.test.ts` | none | — |

One wave of three: disjoint owned paths, no shared fixture, no inter-unit prerequisite.
Tests are committed on the leaf branch before product code (this commit carries the
`Test-Change` trailer — it extends two existing test files and adds one new one).

## Checked conditions (done-criteria → decision → case or traced reason)

- Criterion 1 → D1's excuse + existing gate/consume/promotion/progression machinery → C1
  case, natural red at planning (the leaf's missing behavior).
- Criterion 2 not-accepted → D1's `every(...accepted-current)` → green-first at planning
  (the current veto already blocks); its guard value is proven by break 1 below.
- Criterion 2 stale/other-attempt acceptance → `residueDisposition` `entered_at` +
  `evidence_revision` binding → green-first at planning, guard value proven by break 1;
  the `another attempt` arm is covered by the revision binding — an acceptance is keyed
  to the accepted bytes' `problem_id`, and the selector the CLI prints pins the exact
  attempt.
- Criterion 2 failed result → D1 limits the excuse to `LOG_RESIDUE`; `LOG_RESULT_FAILED`
  and `LOG_FACTS_UNRESOLVED` are out of reach by construction → traced, green-first case.
- Criterion 2 missing artifact → D5/`runDeliverableVerification` → traced; red at
  planning only on the evidence mask (the veto prints `LOG_RESIDUE` before the
  artifact check runs), flips green inside `runDeliverableVerification`.
- Criterion 3 failing gate → D1 keeps `GATE_FAILED` in the result chain → red via break 2
  below.
- Criterion 4 → D3 → C4 doc test, natural red at planning.

## Plan-time deliberate breaks (run, discarded)

- Break 1 (temporary edit: `if (logFailure?.code === 'LOG_RESIDUE') logFailure = null;`,
  run `break1-excuse-unconditional`, kept log
  `implementation/check-break1-excuse-unconditional-1794994323541-3815717.log`): red on
  "recheck keeps blocking while any residue obligation is unaccepted" and "recheck keeps
  blocking on a stale acceptance" — `step 'promote' completed`, `phase-auto-advanced` on
  each. Reverted.
- Break 2 (temporary edit: `residueExcused` wired through the real excuse shape plus
  `residueExcused ||` inside `gateExcused`, run `break2-gate-excused`, kept log
  `implementation/check-break2-gate-excused-1794994424401-3880098.log`): red on "a gate
  failing during the recheck still blocks the close" — the gate's
  `verification-gate-fail` WARN prints, then promotion, step commit and
  `phase-auto-advanced` run anyway. Reverted.
- Untouched-baseline proof for the same run (`final-red-promotion-recheck`): the
  unaccepted, stale and failed-result blocking guards pass today (LOG_RESIDUE already
  blocks them), while C1, missing-artifact and gate-failed fail only on the missing
  behavior/evidence mask.

## Verification

1. `bun test --isolate ./.claude/hooks/tests/promotion-recheck.test.ts` — C1, C2(a-d), C3.
2. `bun test --isolate ./.claude/workflow/scripts/check-residue-acceptance.test.ts` — D2.
3. `bun test --isolate ./.claude/workflow/scripts/residue-close-docs.test.ts` — C4.
4. `bun run hooks:typecheck` — changed hook code typechecks.
5. Baseline (readiness proof): `bun test --isolate ./.claude/hooks/tests/residue-triage.test.ts
   ./.claude/hooks/tests/phase-aware-residue.test.ts ./.claude/hooks/tests/residue-verdicts.test.ts`
   — the disposition/readers the excuse relies on stay green untouched.

`checks.cheap` (`framework:verify:cheap`) runs at merge; the leaf's own criteria above are
its proofs.

## Implementation notes

- 2026-11-18 check.repair: bind log-leftover acceptance to the dispatch session/window/opened_at identity and require every leftover recorded from that log, including unit findings, to be accepted-current. Brief criterion 2 requires refusal of other-attempt acceptance and any unaccepted residue. Reuse the existing bindings hash so log bytes and report/answer formats remain unchanged.

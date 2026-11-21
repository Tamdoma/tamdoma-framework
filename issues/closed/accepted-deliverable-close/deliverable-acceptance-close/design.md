# Design: deliverable-acceptance-close

## Binding decisions, verbatim

### Signposts (forks/signposts.md, Taken; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1, 2, 3 and 7 (chart order, locks, lead-agent headings, new capabilities); this chart has no seed lock.

### Taken: deliverable-excuse.md

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:

- 1a. Reason: the one reader that never asks; live hook and every recheck replay share it; no new acceptance path (signpost 4a). Rejected 1b: cannot reach promotion. Rejected: the `advance-phase.ts --from` workaround (skips freeze, commit, promotion); recording `failure_evidence` for VERIFICATION_FAILED (wider, still blocks); a shared excuse wrapper (`residueDisposition` is the rule).
- 2a. Reason: once 1a lets an acceptance commit and promote, a rewritten still-failing file must need a fresh answer; the void-on-binding mechanism exists and lock decision-792 item 3 keeps it. Rejected 2b: a changed placeholder file inherits approval and is committed. Rejected hashing reason text: wording changes would void answers. B and D agree (D withdrew 2b).
- Binding avoidance mechanisms: still blocked for a failed verification with zero recorded problems, a mix of accepted and open, a new failing path, an unrun (`unknown`) check, a re-entered phase, and changed bytes of an accepted existing file; an identical rerun of the same attempt keeps its answer; old acceptances on existing files void once (6a, fail loud).

Correction, A's, 2026-11-20, after the final-shape check (../slots/final-check-B.md [C]1, ../slots/final-check-D.md K1 to K3): every deliverable problem carries `bindings`, with `bindings.attempt` always and `bindings.artifacts` holding the repo-relative path of the regular file the verification scan actually read (under an output root or a promoted root) with its sha, or `{}` when no regular file exists (a directory counts as none); so deleting an accepted file voids the answer (K2, B) and a placeholder found under an output root binds a path that resolves (K1). The binding is computed in one place from the verification result, so the completion and checkpoint Approve (`deliverableRefusal`) store the same object and an excused completion at a checkpoint phase with shared output is approved with no second answer (K3). The avoidance line "old acceptances on existing files void once" becomes "every deliverable acceptance recorded before this leaf voids once" (D K2).

### Taken: split.md

A's pick under full autopilot (signposts: A), 2026-11-20, not operator words: 1a. Issues `accepted-deliverable-close` (leaf `deliverable-acceptance-close`, #763), `finished-walk-entry` (leaf `finished-walk-orphan-entry`, #765), `top-level-phase-write` (leaf `progression-field-write`, #773). Reason: one completion owner per seed, each closes as soon as its leaf lands (speed, signpost 5a one leaf per outcome). Rejected 1b: all seeds wait for the slowest leaf.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is a bug fix or new behavior with one right answer, proven by the smallest test at the hook boundary (the printed recheck command, the checkpoint Approve hook) with synthetic fixtures; the positive close shows red before the fix and green after; each negative case in criterion 2 is a done-criterion written at charting, not a case added later. The zero-recorded-problems shape is part of the predicate (`length > 0`), not a proved case: `runDeliverableVerification` pairs every failed check with a `failed` or `unknown` row (D A2). No model or outside stage, no recording, no paid call, no machinery: the existing test helpers (`buildFixture`, `acceptProblems`, `runPrintedCommand`, `bumpEnteredAt` in `promotion-recheck.test.ts`; `seedFailure`, `seedDispatch` in `userprompt-deliverable-gate.test.ts`) build the states.

## Held disagreements

- not a decision, the decision stands: against forks/deliverable-excuse.md 2a ("an identical rerun of the same attempt keeps its answer"). Fact: `openDeclaredOutputWindow` (`hook-state-tracking.ts`) can admit the identical handoff again with a new `opened_at`, and `bindings.attempt` (path, id, `inputs_sha`) does not tell the two admissions apart, so an answer given to the first admission excuses the second over unchanged bytes. Evidence: ../slots/forks-rebuttal-B.md F1, ../slots/leaf-review-B.md F2. Consequence: a re-admitted identical handoff in the same phase entry inherits the acceptance. Raised by B; state: unanswered (A kept D's reading: same handoff and same bytes keep the answer).

## Leaf architecture

Owned surfaces: `evaluateVerificationDisposition` (`.claude/hooks/posttool/posttool-core.ts`); `runDeliverableVerification`, `recordDeliverableOutcome`, `deliverableFindingId` callers (`.claude/hooks/infrastructure/deliverable-verification.ts`); the call in `deliverableRefusal` (`.claude/hooks/userprompt/userprompt-controls.ts`) only as far as criterion 4 needs; tests under `.claude/hooks/tests/`.

Interfaces: `recordDeliverableOutcome` returns the `TriageProblem[]` it saved (today void). The excuse predicate is `problems.length > 0 && problems.every(p => residueDisposition(state, p.problem_id, fresh) is accepted && current)`, the shape `gateExcused` and `residueExcused` use in `.claude/hooks/posttool/skill-completion.ts`; no new wrapper. The failure rows of `runDeliverableVerification` carry the repo-relative path of the regular file each check read (absent when none), and `recordDeliverableOutcome` builds `bindings` (`TriageBindings` in `hook-state-core.ts`) from that row plus `attempt: { path: handoff path or null, id: handoff id, inputs_sha: hash of the handoff inputs }`, the shape `attemptCurrent` (`residue-triage.ts`) reads; `manifest`, `evaluator` and unit artifacts from `problemRecordContext` are not part of a deliverable binding (D A3). With no handoff, `attempt.path` is null and `attemptCurrent` treats it as current.

State the change alters and its consumers:
- `triage_problems[*].bindings` for deliverable problems: read by `residueDisposition` (bindings sha against `acceptance.bindings_sha`, `bindingsCurrent`) in `residue-triage.ts`; `applyTriageProblems` replaces the problem and keeps the answer. Every acceptance recorded before this leaf voids once (bindings now present, old `bindings_sha` does not match): accepted as fail-loud under signpost 6a.
- the disposition returned by `evaluateVerificationDisposition`: read by `evaluateSkillCompletion` and the verdict chain in `completeDispatchResult` (`skill-completion.ts`), which selects `verificationFailedResult` on `completion.verification && !passed`. The excused result is returned without `verification`, so the verdict chain and `evaluateSkillCompletion`'s `progression.verificationFailed` both see a passing run and `skill-completion.ts` needs no change; the raw failed checks stay as evidence in the recorded problems (B F3, D).
- shared promotion (`promoteSharedDeliverableForHandoff`) now runs for an excused failure; its conflict or error result is preserved as today (`shared-promotion-failed` blocks). Criterion 5 fixes the boundary: the excuse never overrides promotion's own result.
- `deliverableRefusal` calls `runDeliverableVerification` without promotion roots and re-records on every Approve. Both callers build the binding through the one function; after promotion moved an existing bound file the binding differs and the acceptance voids by design (criterion 4, narrowed: no promoted-path remap in `residue-triage.ts`, which stays unowned).
- other readers of the same disposition now see a void after a byte change: `openDeliverableProblems` (Approve), `verification-gate-failure.ts` (Skill admission), `triageRefusals` (`advance-phase.ts`) (D A5).
- `record-residue-acceptance.ts` compares the live problem's `bindings` with the pinned report's and refuses the answer on a difference, so a file changed between report and answer refuses the acceptance; fixtures answer against the current report (D A5).

Exclusions: `openDeliverableProblems` stays as is (its `status !== 'accepted'` is equivalent, `residueDisposition` never returns accepted with current false); `advance-phase.ts` and its `decide` plain close (owned by repair-loop-closure leaves; D X2 recorded only); the false `outputs_written` failure itself (#762/#775, assembly-finalize chart); `openDeliverableProblems` callers' message text; consumer repos.

Dependencies: none.

# Design: accepted-residue-close

## Binding decisions, verbatim

### Signposts (issues/chart/installed-site-recovery/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Recovery shape (issues/chart/installed-site-recovery/forks/recovery-shape.md, Taken and correction 2026-11-18)

A's picks under full autopilot, not operator words.

- 4a, residue part: #680 completion excuses `LOG_RESIDUE` only when every residue obligation of that attempt is accepted-current; recheck runs the skipped gates, promotion and step commit; acceptance prints the exact recheck command; the original PARTIAL log stays; `advance-phase.ts` header and `residue-triage.md` / `invoke-contract.md` agree with the code. Rejected 4b (bare `advance-phase.ts --from`: skips route-bound gates and promotion) and acceptance calling advance. No dissent.
- Findings carried: `skill-completion.ts` raises `LOG_RESIDUE` from the log's coverage facts, turns any log failure into a gate skip, and excuses only produced gate findings that are accepted-current; `recheck-completion.ts` runs `executeVerificationGates` then shared completion, which owns promotion (`posttool-core.ts` `promoteSharedDeliverableForHandoff`) and the commit (B,C,D,E). `seo-analysis` in `technical-seo-audit` promotes at completion, so a bare close leaves the next blueprint without a pack (D).

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug.

## Leaf architecture

Owned:
- `.claude/hooks/posttool/skill-completion.ts`: the `LOG_RESIDUE` veto and gate-skip decision, excusing it in the same shape as the accepted gate-finding excuse, scoped to the attempt. The excuse needs at least one coverage obligation, clears `gateSkipReason`, keeps the excused log evidence out of `failureEvidence` so no `failure_evidence` stamp or `hard-break` is recorded and `processVerifiedSkillCompletion` runs when the gates pass, and passes the later `LOG_RESIDUE` return (C).
- `.claude/workflow/scripts/record-residue-acceptance.ts`: add a `recheck_command` field to its one JSON stdout object, holding `bun .claude/hooks/scripts/recheck-completion.ts --step <phase> --session <id> --window <id> --opened_at <ms>` for the accepted attempt. Stdout stays one JSON document, which `check-residue-acceptance.test.ts` parses (B,C,D,E).
- `.claude/workflow/scripts/advance-phase.ts` header comment only.
- `.claude/workflow/orchestrator/residue-triage.md`, `.claude/workflow/orchestrator/invoke-contract.md`: the close after acceptance.
- Cases beside `check-residue-acceptance.test.ts`, `residue-triage.test.ts` or `phase-aware-residue.test.ts`.

Consumers of the changed state:
- `recheck-completion.ts` and `posttool-core.ts` completion are reused unchanged: recheck runs `executeVerificationGates` before locking, and inline, deferred and forked replays pass the same `handoff` and `handoffPath` to shared completion, so promotion sees the right paths (B,C).
- `advance-phase.ts` bare `--from` behavior is unchanged (excused-by-acceptance close stays).

Excluded:
- Checkpoint, parallel and repair phases keep their own close owners (`posttool-core.ts`); a checkpoint phase arms its checkpoint as completion does today (B).
- Rewind (leaf `walk-rewind`), the triage report format and the acceptance answers file.

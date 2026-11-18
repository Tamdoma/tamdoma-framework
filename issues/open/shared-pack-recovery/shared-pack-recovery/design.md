# Design: shared-pack-recovery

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

- 5a: a checked recovery command archives a record-less shared target to a path no discovery walk reads, then replay promotes; the refusal names it; malformed or foreign records still refuse. Rejected adoption (breaks the pinned crash-state refusals, origin not derivable). No dissent.
- Findings carried: `deriveSharedDeliverableRoots` drops the workspace, so the origin of a record-less root is not derivable (D); `promotion-recheck.test.ts` pins that a record-less shared root stays refused, bare and after a partial removal (C).

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug. Criterion 5 keeps the pinned refusals; they are the case that still catches an automatic adoption.

## Leaf architecture

Owned:
- New `.claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <path>`: derives the shared roots with `deriveSharedDeliverableRoots`, which takes the handoff's local workspace deliverable paths, and archives only a root whose record file is absent (B,C).
- `.claude/hooks/infrastructure/shared-promotion.ts`: export a record read that tells an absent file apart from one that does not parse or is not a mapping (today `readPromotionRecord` is private and returns `null` for all three), and use it in the record-less refusal branch so only the absent case names the command (B,C,E).
- `.claude/hooks/posttool/posttool-core.ts` where it emits the recheck line, so both commands print.
- Cases beside `promotion-recheck.test.ts` and `shared-promotion.test.ts`.

Consumers of the changed state:
- Discovery readers of `.spec/shared/deliverables/`; `main-session-writes` changes `technical-seo-fix` discovery to read the root `promotion.yaml`, a merge-order matter only.

Excluded:
- Adopting a record-less root inside promotion, and the `consumers:` field (leaf `main-session-writes`).

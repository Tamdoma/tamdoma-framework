# Design: main-session-writes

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

- 6a: main caller (no agentId) is honored inside a live window only when that window's dispatch skill is registry-inline; manual plan at `.spec/workspaces/website/user/technical-seo-fix/<site-slug>/execution-plan.md` named as the phase deliverable in `technical-seo-fix.md`; `consumers:` append deleted; discovery reads the root `promotion.yaml` and enumerates site packs under it; `propose-map.ts` treats an absent authoring file as zero decisions. Rejected dropping agentId for all callers, forked conversion of inline skills, a consumer-record script. Dissent: B (stricter window match).
- Findings carried: `matchDeclaredOutputWindow` matches by path only, so a main caller honored in any window could write into a live forked worker's window (B,C,D); inline skills are `dev-build-redirects` and `dev-build-emdash` (`isInlineSkill`); readers of `execution_plan_path` take it from the handoff (`remediation-coverage.md`, `test-verify/SKILL.md`), so the `user/` path breaks nothing (B,C,D); `shared-promotion.ts` seeds `consumers: []` and carries it, and no code reads it (B,C,D,E); promotion keeps one root `promotion.yaml` while `technical-seo-fix.md` deliverable-discovery enumerates `*/promotion.yaml` (C).

Leaf split (7a): seven standalone issues, repo `framework`, no `blocked-by`: `redirect-region` (#675), `redirect-rebuild-route` (#676), `build-origin-recovery` (#677 refusal half, unsourced), `walk-rewind` (#678), `accepted-residue-close` (#680), `shared-pack-recovery` (#684), `main-session-writes` (#661). Shared files are a merge-order matter only.

Excluded here: the other questions' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a case at the script or hook boundary (the existing runner, `bun test` on the owning test file, or a fixture), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model stage, live run or outside call is involved. Committed fixtures use scrubbed synthetic domains. A deleted test or fixture names the case that still catches the same bug.

## Leaf architecture

Owned:
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: a lookup returning the keys of the live declared-output windows covering a path, beside `matchDeclaredOutputWindow`, which returns a boolean today. Windows and dispatches share the normalized handoff key, so each window's skill is `state.skill_dispatches[key].skill` (B,C).
- `.claude/hooks/validation/validate-orchestrator-work.ts`: admit a main caller only when at least one live window covers the path and every covering window's dispatch skill satisfies `isInlineSkill` (`.claude/hooks/infrastructure/skill-registry.ts`), which keeps a concurrent forked worker's window closed to the main session (E).
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` `materializeMappingDecisions`: absent authoring file reads as `{version, decisions: []}`.
- `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`: state the first-run case.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`: deliverable-discovery, review-and-plan step 5, the Review and Plan handoff, `consumption-finalize` and its flow line.
- Cases beside `validate-orchestrator-work.test.ts` and `declared-output-window.test.ts`, and `propose-map` cases in `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`, which `redirect-region` also edits, a merge-order matter only (C,D).

Consumers of the changed state:
- `technical-seo-fix.md` passes `execution_plan_path` to the apply phase; `remediation-coverage.md` reads it; `targeted/apply-change.md` declares no plan-path reader; no path class constrains it (B).
- `review-and-freeze.ts` also calls `materializeMappingDecisions`: an absent authoring file at freeze reads as zero decisions, and `freezeRedirectMap` still refuses the unresolved sources, so freeze keeps blocking (C,D).
- `validate-spec-path.ts` admits main-session writes under `.spec/workspaces/<ws>/user/`.
- `shared-promotion.ts` keeps seeding and carrying `consumers: []`; records already written keep their bytes.

Excluded:
- Converting inline skills to forked, a consumer-record script, and the shared-pack recovery (leaf `shared-pack-recovery`).

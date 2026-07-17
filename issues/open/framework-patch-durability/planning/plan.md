# Planning Brief

Issue root: `issues/open/framework-patch-durability/`
Imported seeds: `issues/open/framework-patch-durability.md` (canonical), `issues/open/local-patch-preservation.md` (merged and superseded per operator decision)

## User Intent Snapshot

- Requested change: Make local framework patches survive upstream updates — authorize the documented `/.spec/learnings/patches/` durable-patch lane in the `.spec/` path allowlist, and make the pre-update check detect committed (not only uncommitted) local `.claude/` divergence.
- Outcome sought: A `SAFE` verdict that actually means no local framework change is at risk, and a writable archive lane matching the documentation's durability promise.
- Why this matters now: A consumer operator following the documented workflow was refused by the guard when parking a patch, and holds committed `.claude/` fixes that the next upstream update touching the same hunks will silently revert under a prior `SAFE` verdict. Upstream actively develops the patched surfaces.
- Constraints and exclusions: Do not weaken `.claude/` upstream-preferred resolution; do not widen the `.spec/` guard to blanket allow; do not fold in the orchestrator-write caller-identity issue; no shell-redirection workarounds.
- Decision trigger: Both defects confirmed against live surfaces during import grounding; operator locked the three direction decisions in the grill round (see Addendum Log).

## Observed Symptom

Two failures compose into one silent data-loss path.

**1. The documented durable-patch lane rejects writes.**
`admin-pre-update-check` tells operators patches are safe because they live in `/.spec/learnings/patches/` and instructs listing that directory. The live allowlist (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootControlPatterns`) authorizes only `learnings/(corrections|improvements).md`. Because `learnings` is in `FRAMEWORK_OWNED_FAMILIES`, an unmatched `learnings/patches/<name>.patch` write is hard-blocked by `protectedCoreViolation` ("Malformed framework-owned learnings path") rather than passing through the unmatched-path advisory allowance. The lane the docs designate is unreachable through sanctioned write tools; the framework ships the directory empty via `.claude/workflow/.spec-template/learnings/patches/`.

**2. With that lane closed, local fixes land in `.claude/`, where the update guard cannot see them.**
`admin-pre-update-check` runs `git status .claude/` — working-tree inspection only. The merge (`admin-fetchmerge`) resolves via `-X theirs` with `git checkout --theirs` on conflicted non-protected paths: committed history, upstream-preferred. Committing a local framework fix — the disciplined act that produces the clean tree the check rewards with `SAFE` — is precisely what renders the fix invisible to the guard meant to protect it. The check's stated remedies (`git stash`, `git checkout -- .claude/`) share the uncommitted-only scope. `admin-factory-update` composes the check as an explicitly advisory step that "does not gate the merge."

The superseded seed adds the confirming counter-case: three committed local patches survived a real update only because upstream had not touched those files since the merge base. The `SAFE` verdict and the safe outcome were unrelated.

## Expected Behavior

- A `.patch` file can be written to `/.spec/learnings/patches/` through sanctioned write tools.
- The pre-update check's detection surface matches the merge's overwrite surface: local `.claude/` divergence from the upstream merge-base is reported whether or not it is committed, computed against the upstream ref the update will merge.
- `SAFE` is unreachable while committed local divergence exists. The verdict vocabulary distinguishes "no at-risk paths, verified against upstream" from "risk not determined"; the check never emits `SAFE` for "not examined."
- The gated update requires explicit operator acknowledgement before merging over committed at-risk divergence.

## Violated Framework Intent

The published architecture draws a clean ownership boundary: `.claude/` is framework-owned; `/.spec/` is root-owned mutable project state. The merge contract mirrors it — `.spec/**` conflicts remain local, ordinary framework files prefer upstream. That intent is coherent; `/.spec/` is the one zone where local authority survives an update, which is why the durable-patch lane was placed there. The defect is that the `.spec/` allowlist never received the entry its own documentation promises, and the update guard inspects a surface the merge does not act on. A check that is blind to the most common form of at-risk work defeats its purpose: `SAFE` reads as "checked and clear," not "not examined."

## Broken Systemic Contract

1. **Allowlist–documentation contract.** A skill documents `/.spec/learnings/patches/` as the durable lane; the allowlist blocks it. The promise is unfulfillable through sanctioned lanes. Three framework surfaces — architecture doc, spec template, guard — disagree about whether the path is real.
2. **Detection-surface contract.** The pre-update guard's detection surface (working tree) does not match the merge's overwrite surface (committed history vs upstream ref). Commit state is used as a proxy for merge risk; they are unrelated properties. Merge risk is whether local and upstream both changed a path since the merge base — a two-tree question `git status` cannot answer.

The composition is what makes it severe: contract 1 forces local fixes into `.claude/`, exactly the surface contract 2 fails to inspect. Closing either alone leaves an escape hatch; closing both leaves none. The operator is routed into the failure by following the documentation.

## Scope

- `.claude/hooks/validation/validate-spec-path.ts` — add the narrow `learnings/patches/*.patch` allowlist entry (root scope, `learnings` family).
- `.claude/skills/admin-pre-update-check/` — replace the working-tree-only detection predicate with a merge-risk comparison against the upstream merge-base; rework verdict semantics and remedies; correct the false "gitignored" claims.
- `.claude/skills/admin-factory-update/` — upgrade the check's advisory grade: committed at-risk divergence requires explicit operator acknowledgement before the merge proceeds (mechanism decided in planning).
- `.claude/skills/admin-fetchmerge/` — no resolution-strategy change; consulted as the overwrite-surface contract.
- `.claude/docs/architecture.md`, `.claude/docs/reference-index.md`, `.claude/docs/validation.md` — durability promise, index row accuracy, allowlist documentation.
- Doc-drift fixture covering the documentation/allowlist pair.

## Non-Goals

- The orchestrator-write caller-identity defect (separately seeded; neighboring hook, distinct concern: *who* may write vs *whether a patch survives*).
- Weakening `.claude/` upstream-preferred resolution — upstream authority over framework files is intended.
- Widening the `.spec/` guard beyond the single narrow lane; the runtime-state conventions are load-bearing.
- Process-lane or shell-redirection workarounds that bypass the PreToolUse layer.
- Weakening the check to an always-printing warning; an untrustworthy advisory trains operators to skip it.
- App-local remediation (how any one consumer stores its own patches).
- Narrowing the fix to stale checkouts; a current consumer holding one local hook patch is exposed on the next overlapping update.

## Deliverables

- Allowlist entry authorizing `.spec/learnings/patches/[name].patch` writes through sanctioned tools.
- Rewritten `admin-pre-update-check` detection predicate: two-tree comparison of committed `.claude/` against the upstream merge-base, plus working-tree changes; at-risk set = paths changed on both sides since merge base; locally-changed-only paths reported as merging cleanly.
- Verdict vocabulary distinguishing verified-clear / at-risk / not-determined; `SAFE` (or its successor) unreachable on committed divergence and never emitted for "not examined."
- Acknowledgement gate in `admin-factory-update` step 2 for committed at-risk divergence.
- Corrected documentation: skill description, remedies, `/.spec/` gitignore claims, reference-index row.
- Doc-drift fixture asserting the documentation's promised patch lane and the allowlist agree.
- Stated, tested bootstrap answer for the recursion: the patch that authorizes the patches lane cannot be parked in that lane until applied.

## Inputs Reviewed

- Canonical seed `issues/open/framework-patch-durability.md`; superseded seed `issues/open/local-patch-preservation.md` (merged here, deleted per operator decision).
- Live surfaces: `validate-spec-path.ts`, `admin-pre-update-check/SKILL.md`, `admin-factory-update/SKILL.md` (step 2), `admin-fetchmerge/SKILL.md` (merge strategy), `.claude/workflow/.spec-template/learnings/`, `architecture.md` (learnings line), `reference-index.md` (skills section).
- Operator grill round answers (three locked decisions, Addendum Log).

## Findings

- Allowlist block confirmed: `learnings` family is framework-owned in `FRAMEWORK_OWNED_FAMILIES`; unmatched paths under it are hard-blocked, so the fix is a new pattern in `buildRootControlPatterns`, not a relaxation of the unmatched-path fallback.
- Detection blindness confirmed: the skill's entire predicate is `git status .claude/`; its remedies and its `SAFE` template all presuppose uncommitted-only risk.
- Advisory grade confirmed: factory-update step 2 states "advisory; it does not gate the merge."
- Overwrite surface confirmed: fetchmerge merges with `-X theirs` and resolves non-protected conflicts with `git checkout --theirs`; committed local `.claude/` divergence auto-resolves upstream with no prompt.
- The template ships `learnings/patches/` as an empty directory and `corrections.md`, but no `improvements.md` — minor template/allowlist drift adjacent to this issue.
- Factory-update already captures `pre_merge_sha` and fetches the upstream ref, so the two-tree comparison the new predicate needs is available inside the gated flow.

## Operator-Locked Decisions

1. **Merge of duplicate seeds.** `local-patch-preservation.md` covered the same defect pair; it is merged into this issue and its seed file deleted.
2. **Lane posture: open the lane.** Add the narrow allowlist entry for `learnings/patches/*.patch`. The alternative (removing the promise from docs, template, and skill together) is rejected; planning refines mechanics, not direction.
3. **Gating posture: require acknowledgement.** Committed at-risk divergence requires explicit operator acknowledgement before the merge; planning decides the mechanism (prompt, flag, halt-with-resume, etc.).

## Decision Framing

Open forks for the consultants (locked decisions above are settled and not re-opened):

1. **Detection mechanics.** Where does the two-tree comparison live — inside `admin-pre-update-check` (which must then fetch or receive the upstream ref) or fed by `admin-factory-update` (which already holds `pre_merge_sha` and `upstream_sha`)? How does the standalone invocation of the check behave when no upstream ref is available — "not determined," never `SAFE`?
2. **Acknowledgement mechanism.** What form does the acknowledgement take in the gated flow, and how does it interact with the flow's existing pause/transaction structure?
3. **Verdict vocabulary.** Exact verdict strings and their consumer-facing semantics (verified-clear / at-risk / not-determined), and whether `SAFE` survives as a term at all.
4. **Bootstrap answer.** How the lane-authorizing change itself is protected on the consumer that needs it before it is applied (e.g., documented one-time manual apply, or upstream-first adoption).
5. **Patch lifecycle.** Whether the check (or another surface) validates that parked patches still apply after an update, or that is explicitly out of scope.
6. **Stale-consumer verification.** How acceptance is demonstrated on a many-revisions-stale checkout, per the acceptance criteria.

## Detailed Checklist

### Workstream A — Allowlist lane

- [ ] Add a `learnings/patches/[name].patch` pattern to `buildRootControlPatterns` in `.claude/hooks/validation/validate-spec-path.ts` (family `learnings`, root scope), following the existing `SpecPatternDef` shape.
- [ ] Decide and encode the filename grammar (extension fixed to `.patch`; slug charset consistent with sibling patterns).
- [ ] Verify the guard's lane catalog (`renderLaneCatalog`) now lists the patches lane on rejection messages for near-miss paths.
- [ ] Regression: `corrections.md` / `improvements.md` writes still allowed; other `learnings/` writes still blocked; workspace-scoped `learnings` behavior unchanged.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

### Workstream B — Detection predicate

- [ ] Replace `git status .claude/`-only detection with committed-divergence detection against the upstream merge-base (two-tree comparison), keeping working-tree detection.
- [ ] Classify: changed-both-sides (at risk) vs changed-locally-only (merges cleanly) vs clean.
- [ ] Define behavior when the upstream ref is unavailable: report "not determined," never `SAFE`.
- [ ] Update the skill's remedies to cover committed divergence (patch export to the now-writable lane, branch preservation), not just stash/checkout.
- [ ] Correct the skill's false claims: `/.spec/` "gitignored," patches "(gitignored)."
- [ ] Verify on a consumer checkout many revisions stale, and on a near-current one holding a single committed local patch.

### Workstream C — Gated-flow acknowledgement

- [ ] Amend `admin-factory-update` step 2: committed at-risk divergence requires explicit operator acknowledgement before the merge proceeds.
- [ ] Preserve independence: `admin-pre-update-check` remains independently invocable with sensible standalone behavior.
- [ ] Regression: updates with no local divergence proceed unchanged; the flow's paused-transaction structure is preserved.

### Workstream D — Documentation and fixtures

- [ ] Reconcile `admin-pre-update-check` description, `reference-index.md` row ("local `.claude/` changes" → accurate committed+uncommitted wording), `architecture.md` learnings line, and `validation.md` allowlist documentation.
- [ ] Add a doc-drift fixture asserting the documented patches lane and the live allowlist agree (wire into the existing fixture/verify surface, e.g. `framework:verify`).
- [ ] Document the bootstrap answer for consumers adopting the lane-authorizing update.

### Preservation constraints

- [ ] `.claude/` upstream-preferred resolution unchanged.
- [ ] Six protected root artifacts connector behavior unchanged.
- [ ] `.spec/` guard remains a single allowlist; no blanket allowance introduced.

## Acceptance Criteria

- [ ] A `.patch` file can be written to `/.spec/learnings/patches/` through sanctioned write tools.
- [ ] The pre-update check reports at-risk local `.claude/` changes that are committed, not only uncommitted ones.
- [ ] Risk is computed against the upstream ref the update will merge, not from working-tree state alone.
- [ ] A clean working tree with committed local `.claude/` divergence from the merge-base does not yield `SAFE`.
- [ ] The verdict distinguishes verified-clear from not-determined and never reports `SAFE` for the latter.
- [ ] The gated update does not merge over committed at-risk divergence without explicit operator acknowledgement.
- [ ] Documentation's durability promise and the allowlist agree; a doc-drift fixture covers the pair.
- [ ] The bootstrap case has a stated, tested answer.
- [ ] Behavior verified on a consumer whose checkout is many revisions stale, not only on a near-current one.
- [ ] Following the documented workflow exactly leaves an operator with either a real archive or an explicit statement that none is available.

## Constraints And Exclusions

- Keep the orchestrator-write caller-identity issue separately trackable.
- No guard bypass instructions (process-lane or shell redirection).
- Do not weaken `.claude/` upstream-preferred resolution or widen the `.spec/` guard.
- Do not treat the empty patches directory as operator neglect; it is the allowlist's direct consequence.
- Do not narrow to stale checkouts.
- Operator-locked decisions in `## Operator-Locked Decisions` bind planning and are not re-opened.

## Done Means

An operator can park a framework patch in the documented lane through sanctioned tools, and no upstream update can silently overwrite committed local `.claude/` work: the check sees it, names it, and the gated flow will not merge over it without the operator saying so.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; skills-section rows for the three admin update skills (partial read: skills section only).
- `.claude/hooks/validation/validate-spec-path.ts` - live allowlist; `buildRootControlPatterns` learnings pattern and `FRAMEWORK_OWNED_FAMILIES` hard-block confirmed.
- `.claude/skills/admin-pre-update-check/SKILL.md` - detection predicate (`git status .claude/`), `SAFE` template, durability promise, remedies.
- `.claude/skills/admin-factory-update/SKILL.md` - step 2 advisory non-gating grade; `pre_merge_sha` capture.
- `.claude/skills/admin-fetchmerge/SKILL.md` - `-X theirs` merge, `git checkout --theirs` conflict resolution, `.claude/**` upstream-preferred / `.spec/**` consumer-preferred ownership rule.
- `.claude/docs/architecture.md` - `learnings/` declared "corrections and patch artifacts".
- `.claude/workflow/.spec-template/learnings/` - ships `patches/` (empty) and `corrections.md`.
- `issues/.scripts/lifecycle.ts` - `createIssueState` signature for issue-state creation.

## Doc/Code Tensions

1. **Patch-durability promise vs `.spec/` allowlist (core, confirmed).** `admin-pre-update-check/SKILL.md` promises `/.spec/learnings/patches/` durability and instructs listing it; `validate-spec-path.ts` authorizes only `learnings/(corrections|improvements).md` and hard-blocks the rest of the family via `FRAMEWORK_OWNED_FAMILIES`.
2. **Reference-index row vs implementation (confirmed index drift).** The index describes the check as detecting "local `.claude/` changes"; the implementation detects only uncommitted ones. "Local" reads broader than the predicate delivers.
3. **Skill's gitignore claims vs merge contract (confirmed).** `admin-pre-update-check` states `/.spec/` is "gitignored" and patches are "(gitignored)"; `admin-fetchmerge` treats `.spec/**` as tracked consumer-preferred merge surfaces. The durability rationale in the skill is stated on false grounds even where its conclusion (survival) is intended.
4. **Seed-quoted rejection wording vs live guard (minor, confirmed).** The canonical seed quotes "Path doesn't match `.spec/` conventions"; the live guard emits "Malformed framework-owned learnings path" plus a lane catalog. Same behavior, drifted wording.
5. **Template vs allowlist (minor).** `.spec-template/learnings/` ships `corrections.md` but no `improvements.md`, while the allowlist authorizes both; and ships `patches/` which the allowlist blocks.

## Addendum Log

- 2026-07-17: Issue imported from `issues/open/framework-patch-durability.md`; `issues/open/local-patch-preservation.md` merged in as superseded evidence and deleted per operator decision.
- 2026-07-17: Planning grill round 1 — operator locked three decisions: merge duplicate seeds, open the patches lane (allowlist entry), require acknowledgement on committed at-risk divergence.

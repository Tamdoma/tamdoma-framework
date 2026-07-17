# Planning Brief

Issue root: `issues/open/framework-patch-durability/`
Imported seeds: `issues/open/framework-patch-durability.md` (canonical), `issues/open/local-patch-preservation.md` (merged and superseded per operator decision)
Status: Synthesized — awaiting operator approval to begin implementation planning.

## User Intent Snapshot

- Requested change: Make local framework patches survive upstream updates — authorize the documented `/.spec/learnings/patches/` durable-patch lane in the `.spec/` path allowlist, and make the pre-update check detect committed (not only uncommitted) local `.claude/` divergence.
- Outcome sought: A pre-update verdict that actually means what it says — no local framework change is at risk only when that was verified against the exact upstream commit being merged — and a writable archive lane matching the documentation's durability promise.
- Why this matters now: A consumer operator following the documented workflow was refused by the guard when parking a patch, and holds committed `.claude/` fixes that the next upstream update touching the same hunks will silently revert under a prior `SAFE` verdict. Upstream actively develops the patched surfaces.
- Constraints and exclusions: Do not weaken `.claude/` upstream-preferred resolution; do not widen the `.spec/` guard to blanket allow; do not fold in the orchestrator-write caller-identity issue; no shell-redirection workarounds.
- Decision trigger: Both defects confirmed against live surfaces during import grounding; operator locked the three direction decisions in the grill round; both consultants converged through one rebuttal round plus an operator-requested second round (see Addendum Log).

## Observed Symptom

Two failures compose into one silent data-loss path.

**1. The documented durable-patch lane rejects writes.**
`admin-pre-update-check` tells operators patches are safe because they live in `/.spec/learnings/patches/` and instructs listing that directory. The live allowlist (`.claude/hooks/validation/validate-spec-path.ts`, `buildRootControlPatterns`) authorizes only `learnings/(corrections|improvements).md`. Because `learnings` is in `FRAMEWORK_OWNED_FAMILIES`, an unmatched `learnings/patches/<name>.patch` write is hard-blocked by `protectedCoreViolation` ("Malformed framework-owned learnings path") rather than passing through the unmatched-path advisory allowance. The lane the docs designate is unreachable through sanctioned write tools; the framework ships the directory empty via `.claude/workflow/.spec-template/learnings/patches/`.

**2. With that lane closed, local fixes land in `.claude/`, where the update guard cannot see them.**
`admin-pre-update-check` runs `git status .claude/` — working-tree inspection only. The merge (`admin-fetchmerge`) resolves via `-X theirs` with `git checkout --theirs` on conflicted non-protected paths: committed history, upstream-preferred. Committing a local framework fix — the disciplined act that produces the clean tree the check rewards with `SAFE` — is precisely what renders the fix invisible to the guard meant to protect it. The check's stated remedies (`git stash`, `git checkout -- .claude/`) share the uncommitted-only scope. `admin-factory-update` composes the check as an explicitly advisory step that "does not gate the merge."

The superseded seed adds the confirming counter-case: three committed local patches survived a real update only because upstream had not touched those files since the merge base. The `SAFE` verdict and the safe outcome were unrelated.

## Expected Behavior

- A `.patch` file can be written to `/.spec/learnings/patches/` through sanctioned write tools.
- The pre-update check's detection surface matches the merge's overwrite surface: local `.claude/` divergence from the upstream merge-base is reported whether or not it is committed, computed against the exact immutable upstream SHA the update will merge.
- The verdict vocabulary is four exact states — `VERIFIED_CLEAR`, `LOCAL_DIVERGENCE`, `AT_RISK`, `NOT_DETERMINED` — and `SAFE` is retired. No clear verdict is reachable while local divergence exists unverified; nothing is ever reported clear for "not examined."
- The gated update requires exactly one explicit aggregate operator acknowledgement before merging over committed at-risk divergence, and halts outright when risk could not be determined.
- Direct invocation of `admin-fetchmerge` receives the same protection as the gated factory path.

## Violated Framework Intent

The published architecture draws a clean ownership boundary: `.claude/` is framework-owned; `/.spec/` is root-owned mutable project state, gitignored by the framework repo. The merge contract mirrors it — `.spec/**` conflicts remain local, ordinary framework files prefer upstream. That intent is coherent; `/.spec/` is the one zone where local authority survives an update, which is why the durable-patch lane was placed there. The defect is that the `.spec/` allowlist never received the entry its own documentation promises, and the update guard inspects a surface the merge does not act on. A check that is blind to the most common form of at-risk work defeats its purpose: `SAFE` reads as "checked and clear," not "not examined."

## Broken Systemic Contract

1. **Allowlist–documentation contract.** A skill documents `/.spec/learnings/patches/` as the durable lane; the allowlist blocks it. The promise is unfulfillable through sanctioned lanes. Three framework surfaces — architecture doc, spec template, guard — disagree about whether the path is real.
2. **Detection-surface contract.** The pre-update guard's detection surface (working tree) does not match the merge's overwrite surface (committed history vs upstream ref). Commit state is used as a proxy for merge risk; they are unrelated properties. Merge risk is whether local and upstream both changed a path since the merge base — a two-tree question `git status` cannot answer.

The composition is what makes it severe: contract 1 forces local fixes into `.claude/`, exactly the surface contract 2 fails to inspect. Closing either alone leaves an escape hatch; closing both leaves none. The operator is routed into the failure by following the documentation.

## Scope

- `.claude/hooks/validation/validate-spec-path.ts` — add the narrow `learnings/patches/*.patch` allowlist entry (root scope, `learnings` family).
- `.claude/skills/admin-pre-update-check/` — replace the working-tree-only detection predicate with a deterministic analyzer script comparing explicit local and upstream SHAs; rework verdict semantics and remedies; the skill owns the analyzer, the halt-on-undetermined policy, and the one aggregate `AT_RISK` confirmation. The skill's accurate `.spec/` gitignore wording is preserved.
- `.claude/skills/admin-fetchmerge/` — no conflict-resolution-strategy change; gains one mandatory preflight between its existing fetch/immutable-SHA capture and the merge start: invoke `admin-pre-update-check` with the captured `pre_merge_sha`/`upstream_sha` and proceed only on a successful preflight return, merging that exact analyzed `upstream_sha`.
- `.claude/skills/admin-factory-update/` — step 2 recast: the pre-update risk preflight is no longer a separate advisory run; it executes inside the composed `admin-fetchmerge` transaction and is blocking. The consolidated report includes the preflight verdict and confirmation outcome.
- `.claude/docs/architecture.md`, `.claude/docs/reference-index.md`, `.claude/docs/validation.md` — durability promise, index row accuracy, allowlist documentation.
- `.claude/hooks/tests/test-write-lane-reachability.ts` — lane assertions plus the doc-drift binding for the documented patch lane.

## Non-Goals

- The orchestrator-write caller-identity defect (separately seeded; neighboring hook, distinct concern: *who* may write vs *whether a patch survives*).
- Weakening `.claude/` upstream-preferred resolution — upstream authority over framework files is intended.
- Widening the `.spec/` guard beyond the single narrow lane; the runtime-state conventions are load-bearing. No workspace-scoped equivalent of the patch lane.
- Process-lane or shell-redirection workarounds that bypass the PreToolUse layer.
- Weakening the check to an always-printing warning; an untrustworthy advisory trains operators to skip it.
- App-local remediation (how any one consumer stores its own patches).
- Narrowing the fix to stale checkouts; a current consumer holding one local hook patch is exposed on the next overlapping update.
- Patch-applicability lifecycle: validating that parked patches still apply after arbitrary future updates is a separate patch-maintenance capability with different acceptance criteria.
- Persisted acknowledgement tokens, resume protocols, or new cross-skill state files; the confirmation happens once, in-session, inside the paused pre-merge transaction.

## Deliverables

- Allowlist entry authorizing `.spec/learnings/patches/[name].patch` writes through sanctioned tools.
- Deterministic analyzer script under `admin-pre-update-check/scripts/` (working name `run-risk-scan.ts`): explicit local and upstream commit SHAs in, typed verdict out.
- Verdict vocabulary `VERIFIED_CLEAR` / `LOCAL_DIVERGENCE` / `AT_RISK` / `NOT_DETERMINED`; `SAFE` retired everywhere.
- Mandatory pre-merge preflight in `admin-fetchmerge` invoking `admin-pre-update-check` with immutable SHAs; the policy skill owns halt and confirmation; fetchmerge merges the exact analyzed SHA.
- Recast `admin-factory-update` step 2 and consolidated report carrying the preflight verdict and confirmation outcome.
- Corrected documentation: skill description, remedies, reference-index rows; accurate `.spec/` gitignore wording preserved.
- Doc-drift assertion in `test-write-lane-reachability.ts` binding the documented patch lane to `decideSpecPath` acceptance.
- Documented sanctioned bootstrap: `/.spec/user/framework-patch-bootstrap.patch` pre-update, moved to `/.spec/learnings/patches/<name>.patch` post-update.

## Inputs Reviewed

- Canonical seed `issues/open/framework-patch-durability.md`; superseded seed `issues/open/local-patch-preservation.md` (merged here, deleted per operator decision).
- Live surfaces: `validate-spec-path.ts`, `admin-pre-update-check/SKILL.md`, `admin-factory-update/SKILL.md`, `admin-fetchmerge/SKILL.md`, `admin-schema-sync/SKILL.md`, `.gitignore`, `.claude/workflow/.spec-template/learnings/`, `architecture.md`, `reference-index.md`, `test-write-lane-reachability.ts`, `package.json` verify chains.
- Operator grill round answers (three locked decisions, Addendum Log).
- Both consultants' independent positions, rebuttal round 1, and operator-requested rebuttal round 2 (`planning/claude.md`, `planning/codex.md`).

## Findings

- Allowlist block confirmed: `learnings` family is framework-owned in `FRAMEWORK_OWNED_FAMILIES`; unmatched paths under it are hard-blocked, so the fix is a new pattern in `buildRootControlPatterns`, not a relaxation of the unmatched-path fallback.
- Detection blindness confirmed: the skill's entire predicate is `git status .claude/`; its remedies and its `SAFE` template all presuppose uncommitted-only risk.
- Advisory grade confirmed: factory-update step 2 states "advisory; it does not gate the merge."
- Overwrite surface confirmed: fetchmerge merges with `-X theirs` and resolves non-protected conflicts with `git checkout --theirs`; committed local `.claude/` divergence auto-resolves upstream with no prompt.
- Fetch ownership confirmed (corrects an earlier finding): `admin-fetchmerge` — not factory-update — repairs remotes, runs `git fetch tamdomasource`, and captures both `pre_merge_sha` and `upstream_sha` at the top of its own paused transaction; factory-update captures only its own `pre_merge_sha` and composes fetchmerge as the independent merge owner it must not re-implement.
- Composition constraint confirmed: factory-update stops when fetchmerge halts; fetchmerge exposes no acknowledgement argument, resume token, or preflight-only entrypoint, so any acknowledge-then-continue design must complete inside fetchmerge's single paused transaction.
- Gitignore contract confirmed: the framework repo's `.gitignore` ignores `.spec/` with an explicit tracking-contract comment; the skill's gitignore claims are accurate, and fetchmerge's `.spec/**` consumer-preferred conflict rule is a compatible defensive layer.
- Precedent confirmed: `admin-schema-sync` already pairs a deterministic script returning `confirmation_required` with one aggregate BLOCKING confirmation asked by the owning policy skill — the shape this fix reuses.
- Existing sanctioned bootstrap lane confirmed: `buildRuntimePatterns` carries `user/.+` (root user lane), and the guard's rejection messages steer freeform material to `.spec/user/[path]`.
- The template ships `learnings/patches/` as an empty directory and `corrections.md`, but no `improvements.md` — minor template/allowlist drift adjacent to this issue.

## Operator-Locked Decisions

1. **Merge of duplicate seeds.** `local-patch-preservation.md` covered the same defect pair; it is merged into this issue and its seed file deleted.
2. **Lane posture: open the lane.** Add the narrow allowlist entry for `learnings/patches/*.patch`. The alternative (removing the promise from docs, template, and skill together) is rejected; planning refines mechanics, not direction.
3. **Gating posture: require acknowledgement.** Committed at-risk divergence requires explicit operator acknowledgement before the merge; planning decides the mechanism (decided below).

## Judge Synthesis

Both consultants agreed from their independent positions on the load-bearing shape: one narrow root-scoped patch pattern, a deterministic typed analyzer replacing prose-only Git inspection, retiring `SAFE`, `test-write-lane-reachability.ts` as the regression home, and patch-applicability lifecycle out of scope. The rebuttal rounds resolved every fork; authorship was weighed as evidence-free on each.

- **Analyzer placement and acknowledgement mechanism (Codex's round-2 composition adopted).** Claude's original factory-step-2 fetch duplicated fetch ownership and left direct fetchmerge use unprotected; Claude's round-1 halt-in-fetchmerge / acknowledge-in-factory split failed against the live composition contract, which gives factory-update no way to resume a halted fetchmerge. The executable composition: fetchmerge, after its existing fetch and immutable-SHA capture and before starting the merge, invokes `admin-pre-update-check` with explicit `pre_merge_sha`/`upstream_sha`; the policy skill runs the analyzer, hard-halts `NOT_DETERMINED` with structured Git context, and owns the one aggregate `AT_RISK` confirmation (sorted path set plus exact SHAs, halt on decline); on a successful return, fetchmerge merges the exact analyzed `upstream_sha`. This mirrors the schema-sync precedent (script reports `confirmation_required`; the owning policy skill asks once), keeps Git mechanics in fetchmerge and policy in pre-update-check — satisfying Claude's ownership constraint — and protects direct fetchmerge invocation with no duplicate fetch, no TOCTOU gap, and no new resume machinery.
- **Verdict vocabulary (Codex adopted, Claude conceded).** Four verdicts; `LOCAL_DIVERGENCE` is a statement about one analyzed upstream SHA, never a general safety promise; `NOT_DETERMINED` halts and cannot be acknowledged into success.
- **Gitignore tension (Codex adopted; brief corrected).** The earlier Tension 3 claiming the skill's gitignore statements were false is itself false and is removed; the accurate wording is preserved during the docs rework.
- **Bootstrap (Codex adopted, Claude conceded, Claude's rider retained).** Sanctioned `.spec/user/` lane pre-update, move post-update; detection must not depend on the patch lane existing.
- **Analyzer contract (Codex adopted).** Explicit SHAs in, typed verdict out; `git diff --name-only -z --no-renames` so both sides of renames stay visible; structured Git diagnostics (argv, status, stdout, stderr) on failure instead of guessing.
- **Drift-assertion home (Codex adopted, Claude conceded in round 2).** The doc/guard binding lives solely in `test-write-lane-reachability.ts`, already chained through `hooks:selftest` into `framework:verify`; `docs:audit-drift` gains no parallel fixture.
- **Filename grammar (Claude's stricter charset adopted).** `[a-z0-9][a-z0-9-]*\.patch` — no leading hyphen; validated against `git format-patch` default names.

## Decision

Adopt the converged design in four workstreams, ordered A → B → C → D for implementation planning:

1. **A — Lane:** one `SpecPatternDef` in `buildRootControlPatterns`: pattern `learnings\/patches\/[a-z0-9][a-z0-9-]*\.patch`, family `learnings`, root scope, display `.spec/learnings/patches/[name].patch`. No workspace equivalent; no change to `FRAMEWORK_OWNED_FAMILIES` handling.
2. **B — Analyzer:** `run-risk-scan.ts` under `admin-pre-update-check/scripts/`, pure risk classifier plus one Git adapter following the `run-version-check.ts` / `run-delta-scan.ts` connector style. Inputs: explicit local and upstream commit SHAs. Mechanics: resolve refs and merge base; committed path sets via `git diff --name-only -z --no-renames`; union staged, unstaged, and untracked `.claude/` paths into the local set. Output: one of the four verdicts, sorted `at_risk_paths`, `local_only_paths`, resolved SHAs/base, `confirmation_required`; structured Git diagnostics on any failure.
3. **C — Composition:** fetchmerge invokes the pre-update policy skill with its captured immutable SHAs between fetch and merge start; the policy skill halts `NOT_DETERMINED`, asks the one aggregate `AT_RISK` confirmation, passes `VERIFIED_CLEAR`/`LOCAL_DIVERGENCE` unprompted; fetchmerge merges only the analyzed SHA. Factory-update's step 2 is recast to document the composed blocking preflight and its report gains the verdict and confirmation outcome. Standalone `admin-pre-update-check` with an explicit upstream ref gives a full verdict; without one it reports `NOT_DETERMINED`, still lists working-tree `.claude/` changes, and never emits `VERIFIED_CLEAR`.
4. **D — Docs, bootstrap, fixtures:** reconcile the three docs and the skill prose (gitignore wording preserved); document the `.spec/user/` bootstrap; all assertions and the doc-drift binding in `test-write-lane-reachability.ts`; analyzer fixtures per the checklist below.

## Detailed Checklist

### Workstream A — Allowlist lane

- [ ] Add the `learnings/patches/[a-z0-9][a-z0-9-]*\.patch` `SpecPatternDef` to `buildRootControlPatterns` in `.claude/hooks/validation/validate-spec-path.ts` (family `learnings`, root scope, display `.spec/learnings/patches/[name].patch`).
- [ ] Validate the charset against `git format-patch` default output names (leading digits and hyphens — covered by `[a-z0-9][a-z0-9-]*`).
- [ ] Verify the guard's lane catalog (`renderLaneCatalog`) lists the patches lane on rejection messages for near-miss paths.
- [ ] Extend `test-write-lane-reachability.ts`: positive `.patch` write; negatives for nested paths, invalid extensions (`learnings/patches/foo.txt`), invalid names, and other `learnings/` paths; root-vs-workspace scope assertion; `corrections.md`/`improvements.md` regression-pinned.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

### Workstream B — Analyzer

- [ ] Implement `run-risk-scan.ts` under `.claude/skills/admin-pre-update-check/scripts/`: pure classifier + typed Git adapter, explicit local/upstream SHA arguments, strict typed output, structured failures (argv, status, stdout, stderr).
- [ ] Compute merge base; committed both-side path sets over `.claude/` with `git diff --name-only -z --no-renames`; union staged/unstaged/untracked local paths.
- [ ] Emit `VERIFIED_CLEAR` / `LOCAL_DIVERGENCE` / `AT_RISK` (+ `confirmation_required: true`) / `NOT_DETERMINED` with sorted path classes and resolved SHAs.
- [ ] Rewrite `admin-pre-update-check/SKILL.md`: analyzer-backed predicate, four-verdict vocabulary (retire `SAFE`), committed-divergence remedies (`git format-patch`/`git diff` export into the patches lane, branch preservation), standalone behavior (explicit ref → full verdict; no ref → `NOT_DETERMINED`, working-tree listing, never `VERIFIED_CLEAR`), accurate gitignore wording preserved.
- [ ] Fixtures (temporary-repo style per the fetchmerge fixture precedent): verified-clear; committed local-only; committed overlap; staged overlap; unstaged overlap; untracked overlap; rename overlap; delete overlap; absent upstream ref; no merge base; Git launch/fatal failure; many-revisions-stale consumer whose local patch overlaps a later upstream change; near-current single-file case.

### Workstream C — Composition

- [ ] Amend `admin-fetchmerge/SKILL.md` `### 2. Fetch and Merge`: after step 1 (fetch + SHA capture) and the ancestor short-circuit, insert the mandatory preflight — invoke `admin-pre-update-check` with `pre_merge_sha` and `upstream_sha`; proceed to the merge only on a successful preflight return; merge the exact analyzed `upstream_sha`.
- [ ] `admin-pre-update-check` owns the gate: hard-halt on `NOT_DETERMINED` with the full structured Git context; one aggregate confirmation on `AT_RISK` showing the complete sorted at-risk set and exact resolved SHAs, halt on decline; `VERIFIED_CLEAR`/`LOCAL_DIVERGENCE` proceed unprompted.
- [ ] If either SHA changes between analysis and merge, rerun the analyzer; never accept a stale confirmation.
- [ ] Recast `admin-factory-update` `### 2` from "(advisory)" to document the composed blocking preflight; add the preflight verdict and confirmation outcome to the consolidated report; preserve the delta-scan, schema-sync, and reconciliation steps unchanged.
- [ ] Preserve independence: `admin-pre-update-check` remains independently invocable; `admin-fetchmerge`'s conflict-resolution strategy, protected-root connector transaction, and halt/abort behavior unchanged.
- [ ] Regression: updates with no local divergence proceed unprompted; direct `admin-fetchmerge` invocation halts safely on `AT_RISK`/`NOT_DETERMINED` instead of merging blind; fetchmerge fixtures still green.

### Workstream D — Documentation, bootstrap, fixtures

- [ ] Reconcile `reference-index.md` rows for the three admin update skills ("local `.claude/` changes" → accurate committed+uncommitted wording; new analyzer script row), `architecture.md` learnings line if wording changes, and `validation.md` allowlist documentation. Preserve the accurate `.spec/` gitignore contract wording everywhere.
- [ ] Add the doc-drift assertion in `test-write-lane-reachability.ts`: the patch-lane path documented in `admin-pre-update-check`'s prose materializes to a `decideSpecPath`-allowed live path. No parallel fixture in `docs:audit-drift`.
- [ ] Document and test the bootstrap: write `/.spec/user/framework-patch-bootstrap.patch` through sanctioned tools pre-update; install the lane-authorizing update; move the archive to `/.spec/learnings/patches/<name>.patch`. Note that detection (Workstream B) does not depend on the lane existing.
- [ ] Verification sweep: focused analyzer fixtures, `bun run hooks:typecheck`, `bun .claude/hooks/tests/test-write-lane-reachability.ts`, the fetchmerge fixtures, and `bun run framework:verify`.

### Preservation constraints

- [ ] `.claude/` upstream-preferred resolution unchanged.
- [ ] Six protected root artifacts connector behavior unchanged.
- [ ] `.spec/` guard remains a single allowlist; no blanket allowance introduced; no workspace-scoped patch lane.
- [ ] Consolidated factory report keeps `LOCAL_DIVERGENCE`'s time-bound qualifier: non-overlap for the analyzed upstream SHA only, never "safe in general."

## Acceptance Criteria

- [ ] A `.patch` file can be written to `/.spec/learnings/patches/` through sanctioned write tools.
- [ ] The pre-update check reports at-risk local `.claude/` changes that are committed, not only uncommitted ones.
- [ ] Risk is computed against the exact immutable upstream SHA the update will merge, and that same SHA is the one merged.
- [ ] A clean working tree with committed local `.claude/` divergence from the merge-base cannot yield a clear verdict; `VERIFIED_CLEAR` requires no local divergence at all.
- [ ] The verdict vocabulary is exactly `VERIFIED_CLEAR` / `LOCAL_DIVERGENCE` / `AT_RISK` / `NOT_DETERMINED`; `SAFE` appears nowhere; `NOT_DETERMINED` is never reported as clear and cannot be acknowledged into success.
- [ ] The gated update does not merge over committed at-risk divergence without one explicit aggregate operator acknowledgement, and direct `admin-fetchmerge` invocation is equally protected.
- [ ] Documentation's durability promise and the allowlist agree; the doc-drift assertion in `test-write-lane-reachability.ts` covers the pair.
- [ ] The bootstrap case has a stated, tested answer using the sanctioned `.spec/user/` lane.
- [ ] Behavior verified on a consumer whose checkout is many revisions stale, not only on a near-current one.
- [ ] Following the documented workflow exactly leaves an operator with either a real archive or an explicit statement that none is available.

## Constraints And Exclusions

- Keep the orchestrator-write caller-identity issue separately trackable.
- No guard bypass instructions (process-lane or shell redirection).
- Do not weaken `.claude/` upstream-preferred resolution or widen the `.spec/` guard.
- Do not treat the empty patches directory as operator neglect; it is the allowlist's direct consequence.
- Do not narrow to stale checkouts.
- No persisted acknowledgement tokens or cross-skill resume state; the confirmation completes inside the paused pre-merge transaction.
- Operator-locked decisions in `## Operator-Locked Decisions` bind planning and are not re-opened.

## Done Means

An operator can park a framework patch in the documented lane through sanctioned tools, and no upstream update — gated or direct — can silently overwrite committed local `.claude/` work: the analyzer sees it against the exact SHA being merged, names it, and the merge does not proceed over at-risk paths without the operator saying so once, explicitly.

## Grounding Anchors

- `.claude/docs/reference-index.md` - first lookup surface; skills-section rows for the three admin update skills (partial read: skills section only).
- `.claude/hooks/validation/validate-spec-path.ts` - live allowlist; `buildRootControlPatterns`, `FRAMEWORK_OWNED_FAMILIES` hard-block, `buildRuntimePatterns` `user/.+` lane, `renderLaneCatalog`.
- `.claude/skills/admin-pre-update-check/SKILL.md` - detection predicate (`git status .claude/`), `SAFE` template, durability promise, remedies.
- `.claude/skills/admin-factory-update/SKILL.md` - step 2 advisory grade; step 3 composition contract (no re-implementation, stop on fetchmerge halt); consolidated report shape.
- `.claude/skills/admin-fetchmerge/SKILL.md` - fetch/SHA ownership, one paused transaction, `-X theirs` merge, `.claude/**`/`.spec/**` ownership rule, halt/abort contract.
- `.claude/skills/admin-schema-sync/SKILL.md` - `confirmation_required` + aggregate BLOCKING confirmation precedent.
- `.gitignore` - `.spec/` ignored with framework-tracks-nothing contract comment.
- `.claude/docs/architecture.md` - ownership model; `learnings/` declared "corrections and patch artifacts".
- `.claude/workflow/.spec-template/learnings/` - ships `patches/` (empty) and `corrections.md`.
- `.claude/hooks/tests/test-write-lane-reachability.ts` - existing `decideSpecPath` lane-assertion home, chained via `hooks:selftest` into `framework:verify` (`package.json`).
- `issues/.scripts/lifecycle.ts` - `createIssueState` signature for issue-state creation.

## Doc/Code Tensions

1. **Patch-durability promise vs `.spec/` allowlist (core, confirmed).** `admin-pre-update-check/SKILL.md` promises `/.spec/learnings/patches/` durability and instructs listing it; `validate-spec-path.ts` authorizes only `learnings/(corrections|improvements).md` and hard-blocks the rest of the family via `FRAMEWORK_OWNED_FAMILIES`.
2. **Reference-index row vs implementation (confirmed index drift).** The index describes the check as detecting "local `.claude/` changes"; the implementation detects only uncommitted ones. "Local" reads broader than the predicate delivers.
3. **Resolved during planning — the skill's gitignore claims are accurate.** An earlier version of this brief recorded the skill's `/.spec/` "gitignored" statements as false. Verification against `.gitignore` (which ignores `.spec/` with an explicit tracking-contract comment) and `architecture.md` shows the claims are correct; fetchmerge's `.spec/**` consumer-preferred conflict rule is a compatible defensive layer, not contrary evidence. The docs rework must preserve this wording, not "correct" it.
4. **Seed-quoted rejection wording vs live guard (minor, confirmed).** The canonical seed quotes "Path doesn't match `.spec/` conventions"; the live guard emits "Malformed framework-owned learnings path" plus a lane catalog. Same behavior, drifted wording.
5. **Template vs allowlist (minor).** `.spec-template/learnings/` ships `corrections.md` but no `improvements.md`, while the allowlist authorizes both; and ships `patches/` which the allowlist blocks.
6. **Corrected finding — fetch ownership.** An earlier version of this brief stated factory-update "fetches the upstream ref"; live surfaces show `admin-fetchmerge` owns remote repair, fetch, and both SHA captures inside its transaction, while factory-update captures only its own `pre_merge_sha` and composes fetchmerge without re-implementing it.

## Addendum Log

- 2026-07-17: Issue imported from `issues/open/framework-patch-durability.md`; `issues/open/local-patch-preservation.md` merged in as superseded evidence and deleted per operator decision.
- 2026-07-17: Planning grill round 1 — operator locked three decisions: merge duplicate seeds, open the patches lane (allowlist entry), require acknowledgement on committed at-risk divergence.
- 2026-07-17: Planning synthesis — merged both independent positions, rebuttal round 1, and the operator-requested rebuttal round 2; adopted the four-verdict analyzer invoked as a mandatory preflight inside fetchmerge's transaction with `admin-pre-update-check` owning halt and confirmation; corrected the gitignore tension (now Tension 3, resolved) and the fetch-ownership finding (Tension 6).

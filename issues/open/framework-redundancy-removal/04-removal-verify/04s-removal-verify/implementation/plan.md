# Implementation Brief

Parent seed: `issues/open/framework-redundancy-removal.md`
Series: `issues/open/framework-redundancy-removal/`
Phase: `04-removal-verify`
Issue root: `issues/open/framework-redundancy-removal/04-removal-verify/04s-removal-verify/`

## Inherited Intent Snapshot

- Requested change: execute the approved verification sweep — one deterministic classification scan of every removed-concept term over the Git candidate set, reconciled against a closed three-class exemption ledger, followed by the three public gates.
- Execution outcome sought: reproducible closure evidence proving zero unledgered residue and full framework health, recorded in this implementation record.
- Why this implementation matters now: all three removal leaves are merged; this integration leaf is the only cross-surface gate that catches stragglers the per-leaf inventories missed, and it closes the series.
- Constraints and exclusions: no new concept work; no edits beyond blocking-straggler fixes attributed to leaves 01-03; no relitigating settled leaf decisions; no committed scanner or new verification abstraction; preserve the legacy-migration lane and negative-proof fixtures.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The preferred outcome is zero source changes — the leaf exists to prove closure, not manufacture edits.
- Execution trigger: operator approval of this implementation synthesis (`I-ready`), then `implement-issue`.

Status: Complete

## Implementation Scope

- One transient, uncommitted Bun scanner executed from `.temp/` (ignored by `.gitignore`, cleaned by `clean:scratch`), with its complete source embedded verbatim in the closure evidence for replay. It enumerates candidates from `git ls-files -z --cached` plus `git ls-files -z --others --exclude-standard`, excludes `issues/`, and checks both file contents and normalized candidate pathnames.
- Candidate set: Git-tracked plus non-ignored untracked files outside `issues/`, null-delimited. The enumeration must positively assert root `CLAUDE.md` is present (tracked despite the `**/CLAUDE.md` ignore rule) and that the scanner itself is absent.
- Scan terms (content): `learnings`, `corrections\.md`, literal `COR-N` and realized `COR-[0-9]+`, `improvements\.md`, `improve-`, `principles-improve`, `/\.spec/improvement/`, `\bimprovement\b` (the only prose-eligible pattern), `test-review-code`, `admin-review-handoff`.
- Path check (separate from content): block any candidate pathname under `.claude/skills/test-review-code/` or `.claude/skills/admin-review-handoff/` — content grep cannot prove a forbidden folder is absent.
- Occurrence rows: term id, path, line, column, matched text, sorted deterministically by path, line, column, term id. Scanner exit statuses distinguish clean-reconcile, unledgered-residue, and scanner-failure; no grep-style status folding, no `|| true`.
- Ledger: one exact per-occurrence row (path, line, column, term, class, one-line reason) under exactly one of three closed classes — `prose` (only the `improve`/`improvement` English family; reason must state why the occurrence cannot register, validate, route, template, or load a category), `negative-proof fixture`, `legacy migration`. Absent, duplicated, multiply classified, or out-of-class occurrences are blocking. Pre-seeded expected files (`ensure-spec-exists.ts`, the four migration tests, `test-validate-mode-source.ts` retired-prefix cases) are review hints only, never blanket exemptions.
- Registry matrix: exact observed prefix set for every inherited registry surface, required equal to `admin, arch, cast, design, dev, meta, test, write`: root `CLAUDE.md` Conventions, `.claude/docs/llm-context.md`, `.claude/docs/naming-convention.md`, `.claude/docs/creating-components.md`, `.claude/workflow/orchestrator.md` skill-category mapping, `.claude/hooks/validation/skill-naming.ts` `VALID_PREFIXES`, `.claude/hooks/infrastructure/skill-registry.ts` `SKILL_NAME_PATTERN`, and the prefix patterns in `.claude/schemas/{agent,batch,skill,state-workspace}.schema.yaml`.
- Gates: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify`, in that order (cheapest first), on the final tree.
- Execution location (amended 2026-07-21): the managed issue worktree remains the implementation root for scans and any blocking-straggler fixes; the **final from-zero rescan and the three public gates run in the primary checkout**. Reason: `hooks:verify` and `framework:verify` wrap their cores in `run-with-root-state-guard.ts`, whose invariant requires `.spec/orchestrator/state.md` to exist unchanged across the run — a fresh worktree has no ignored `.spec/` tree (`create-worktree.ts` does not seed it), so the guard fails there by construction. This is valid only because the worktree run proved zero content diff against `HEAD`; if any straggler fix is ever made, it merges to the primary checkout through the normal implement flow before final rescan and gates. Consult artifacts, ledger/evidence writes to this `implementation/plan.md`, and lifecycle state stay in the primary checkout as before.

## Non-Goals

- No committed scanner, no new verification abstraction, no permanent residue-check machinery.
- No deletion or weakening of `migratePatchArchive`, its migration test matrix, or the retired-prefix rejection fixtures — these are the removal's guard rails, preserved by decision.
- No edits outside blocking-straggler fixes; no behavior changes to live skills or hooks; no fixing of unrelated gate failures inside this leaf.
- No scope extension to surfaces the prior leaves did not touch.

## Deliverables

- Baseline scan: candidate enumeration, raw occurrence rows, and path-check results.
- Reconciled three-class per-occurrence ledger covering every non-blocking occurrence.
- Blocking-straggler fixes (if any), each attributed to leaf 01, 02, or 03 in commit message and ledger notes.
- Final from-zero rescan after the last edit: fresh enumeration, fresh rows, fresh reconcile — the baseline is never reused as final evidence.
- Eight-prefix registry matrix over all named surfaces.
- Three passing public gate runs.
- Closure evidence block recorded in this file: scanner source, commands, shell, exit statuses, final raw rows, ledger, registry matrix, attributions, gate results.

## Risks

- **False closure from broad exemptions.** A whole-file exemption could hide active residue beside a legitimate occurrence. Mitigation: path/line/column/term keys, one ledger row per occurrence, mechanical reconcile in the scanner.
- **Deleting protections to make the scan empty.** The migration lane and negative fixtures intentionally name retired concepts; removing those hits weakens the series outcome. Mitigation: closed-class ledger plus the preservation checklist.
- **Stale evidence after edits.** Fixes shift paths, lines, and counts. Mitigation: mandatory from-zero final rescan.
- **Overbroad prose classification.** `improvement` can be harmless English or a category token. Mitigation: prose rows must state why the occurrence cannot register, validate, route, template, or load a category.
- **Unrelated gate failure.** `framework:verify:core` chains dozens of suites; an environment or unrelated failure must not be absorbed here. Protocol: record `Status: Blocked`, `Blocked by: <failing sub-command>`, `Unblocks when: <condition>` in this file instead of fixing it.
- **Scanner self-match / candidate drift.** The scanner source contains every scan term. Mitigation: it lives only under ignored `.temp/`, and the final enumeration asserts its absence.

## Ordered Execution Structure

1. Enter the managed issue worktree; confirm no unexplained non-issue drift.
2. Write the transient Bun scanner to `.temp/`; record its full source in the evidence.
3. Baseline pass: enumerate candidates (assert root `CLAUDE.md` present, scanner absent), run content scans for all terms and the pathname check, emit sorted occurrence rows.
4. Build the ledger from the raw rows, occurrence by occurrence; classify or mark blocking. Pre-seeded files are re-derived, not trusted.
5. Fix each blocking straggler with the smallest change, attributed to leaf 01, 02, or 03; preserve migration and rejection protections.
6. Final pass (primary checkout, per the amended execution-location clause): re-enumerate and rescan from zero; require the scanner's clean-reconcile status.
7. Record the eight-prefix registry matrix across all named surfaces.
8. Run `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` in order in the primary checkout, after asserting `.spec/orchestrator/state.md` already exists there. Never create or edit the sentinel to satisfy the guard.
9. Write the closure evidence block into this file; delete the scanner (`.temp/` is disposable); confirm nothing uncommitted or unrelated remains in the implementation root.

## Plan Amendment — Gate Execution Location (2026-07-21)

Operator-approved amendment resolving the 2026-07-21 blocker. Root cause: the synthesis pinned "worktree throughout" without checking it against the public-gate wrapper's precondition. `hooks:verify` and `framework:verify` are `run-with-root-state-guard.ts` wrappers (`package.json:70,83`) that snapshot `.spec/orchestrator/state.md` before and after the child run and exit 1 on `was absent and was materialized`. `.spec/` is git-ignored and `issues/.scripts/create-worktree.ts` does not seed it, so in any fresh managed worktree the sentinel starts absent, the selftest lane materializes it, and the guard fires regardless of code health. In the primary checkout the sentinel already exists, so the same run passes the guard when the child suites pass. The already-captured worktree evidence (scan, ledger, registry matrix, preservation hashes) stays valid — the worktree tree was proven content-identical to `HEAD`.

### Directive for the rerun (Codex: execute exactly this, nothing else)

1. Work in the primary checkout `D:\Code\Tamdoma\tamdoma-framework` on merged `main`. Precondition: `git status` shows no non-issue drift (changes under `issues/` are expected consult artifacts and do not block).
2. Assert `.spec/orchestrator/state.md` exists in the primary checkout **before** any gate. If it is absent, stop and re-block — do not create, copy, or edit the sentinel, and do not modify `run-with-root-state-guard.ts` or `create-worktree.ts`; those are out-of-scope framework surfaces.
3. Re-materialize the recorded scanner verbatim from `### Transient Scanner Source` to `.temp/removal-residue-scan.ts`, and rebuild `.temp/removal-residue-ledger.json` with exactly the 40 ledger rows recorded in `### Final Raw Occurrences And Closed Ledger` (expand `P1`/`N1`/`L1` to their recorded one-line reasons; the prose reason must contain the literal phrase `cannot register, validate, route, template, or load a category`).
4. Run the final from-zero scan in the primary checkout: `bun .temp/removal-residue-scan.ts .temp/removal-residue-ledger.json`. Required outcome: exit `0` (`clean-reconcile`), root `CLAUDE.md` present, no `.temp/` candidate, no blocked pathname, 40 occurrences / 40 rows. Any other outcome: stop and re-block with the diff between observed and recorded rows — do not edit source files or the ledger classes to force reconciliation.
5. Run the three gates in order in the primary checkout, each to completion before the next: `bun run hooks:typecheck`, then `bun run hooks:verify`, then `bun run framework:verify`. A failure in `hooks:verify` or `framework:verify` unrelated to this leaf follows the blocked-not-fixed protocol: record `Status: Blocked` naming the failing sub-command; make no fix.
6. On success, update this file only: replace the gate lines in `### Environment And Commands` with the primary-checkout runs (location, exit statuses, durations, and the step-2 sentinel-presence assertion), check the two open boxes in `## Review Addendum` and `## Regression Checklist`, set the `Status:` line under the intent snapshot to `Status: Complete`, and append one Addendum Log entry.
7. Delete `.temp/removal-residue-scan.ts`, `.temp/removal-residue-ledger.json`, and any scan output files. Remove the managed worktree per the normal implement-issue cleanup if the flow calls for it.
8. Commit the evidence update and transition the leaf: `bun issues/.scripts/lifecycle.ts transition series framework-redundancy-removal removal-verify C-ready --message "implement(removal-verify): closure evidence complete, gates green in primary checkout"`. Derive the phase fresh (`bun issues/.scripts/lifecycle.ts phase series framework-redundancy-removal removal-verify`) before transitioning; expected current phase `I-ready`.

Out of scope for this rerun, recorded as a follow-up issue candidate instead: seeding `.spec/` in `create-worktree.ts` (or otherwise reconciling the worktree-as-verification-root doc claim in `.claude/docs/framework-overview.md` with the root-state guard's precondition).

## Review Addendum

Degraded implementation QA and C-fix repair QA completed because this environment exposes no reviewer-agent spawning tool.

- [x] Reconciled the final candidate scan mechanically against the closed occurrence ledger.
- [x] Rechecked the full canonical-prefix matrix.
- [x] Confirmed the implementation worktree has no content diff; the verification-generated `context-loading-coverage.md` status entry hashes byte-identically to `HEAD`.
- [x] Confirmed no blocking straggler required a source edit.
- [x] Obtained three passing public gates in the primary checkout after resolving the root-sentinel worktree blocker through the approved execution-location amendment.
- [x] Run the normal independent `check-issue` review only after implementation reaches `C-ready`.
- [x] Degraded C-fix QA verified both reviewer subsections, every required checkbox, Agent Markdown structure, preservation hashes, canonical-prefix registries, and the absence of framework source drift.

### Quality Self-Check

Changed-file inventory and bands: this active-worktree `implementation/plan.md` is the only persistent file changed by the C-fix repair and uses the Agent Markdown band; the implementation evidence below records the earlier control-root plan update and the deleted transient TypeScript scanner. No framework source file, clone family, or dependency relationship was added or modified. Measurement used `git diff --name-status HEAD -- . ':(exclude)issues/**'`, `nl -ba .temp/removal-residue-scan.ts`, a manual McCabe decision-point count under the advisory rules, `git hash-object` versus `git rev-parse HEAD:<path>`, and Bash `time` over the final 3,820-file scan.

- AQ-FUNCTION-SIZE-01 — low — Function size — transient `main` measured 67 physical lines versus the 50-line advisory threshold; because the scanner is deliberately deleted rather than shipped, the smallest optional remedy would be to extract reconciliation/output only if the scanner ever becomes permanent.
- AQ-COMPLEXITY-01 — no exceedance — Complexity — transient `main` measured 8 (base 1, three `if` branches, one `for`, and three short-circuit conjunctions) and `parseLedger` measured 7, both at or below 10; all other functions are smaller by the same manual count.
- AQ-NESTING-01 — no exceedance — Nesting — maximum lexical control-flow nesting measured 2 versus the threshold of 4; declared parameter width measured at most 2 versus the threshold of 3.
- AQ-COGNITIVE-01 — not measured — Readability — no Sonar-compatible analyzer is installed and cyclomatic complexity was not substituted; the smallest optional analyzer is `eslint-plugin-sonarjs` if this transient scanner is ever retained.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not computed for a deleted transient artifact, so a rebased Maintainability Index was not fabricated; a Halstead-capable analyzer is the smallest optional measurement.
- AQ-DRY-01 — not applicable to this diff — DRY — the persistent change is one evidence record, the transient scanner has no retained clone family or re-inlined repository constant, and no production code was added.
- AQ-DEAD-CODE-01 — no exceedance — Dead code — every transient function was exercised by the baseline and final scans, and the scanner, ledger, and generated outputs are removed rather than shipped as unused files.
- AQ-ELEGANCE-01 — no exceedance — Elegance — the implementation added no permanent element, made no source edit, and retained one evidence authority in this plan.
- AQ-PERFORMANCE-01 — low — Execution speed — no timing budget was declared; the warmed final 3,820-file scan measured 0.335 seconds with Bash `time`, and inspection found no unbounded nested-loop I/O beyond the bounded candidate/term traversal. A declared repository-size budget is the smallest remedy if this scan becomes a recurring gate.

### Review - Claude

- Last review date: 2026-07-21
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Independent verification reproduced the closure evidence end-to-end — the embedded scanner replayed from this file against the live primary-checkout tree yielded 3,820 candidates and exactly the 40 recorded occurrences (row-by-row key match, zero divergence); all six preservation SHA-256 hashes, the root-sentinel hash, retired-folder absence, `VALID_PREFIXES`, and `SKILL_NAME_PATTERN` re-confirmed live; the implement commit (`3ee0a9d4`) touched only this plan and `state.yaml`. No blocking findings.

#### Fix Checklist

No required fixes; all present contract items verified.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No new threshold exceedances beyond the implementer's already-recorded Quality Self-Check items (AQ-FUNCTION-SIZE-01 low, AQ-PERFORMANCE-01 low, both attached to a deleted transient artifact). Code-metric dimensions are not applicable to this diff: the only persistent changes are this Agent Markdown evidence record and one `state.yaml` line, with no source code added or modified. The Agent Markdown surface passes the band checks (single H1, no skipped heading levels, machine-parsed ledger and hash blocks preserved byte-for-byte). AQ-COGNITIVE-01 and AQ-MAINTAINABILITY-01 remain `not measured` for the transient scanner per the implementer's disclosure; no analyzer was installed to measure a deleted artifact.

Review notes outside the checklist: the three public gate results (exit 0 each) were accepted from the recorded evidence and not independently re-run by this review; the scan replay, hash checks, and registry checks were re-run live. The managed worktree `issues/worktrees/removal-verify` still exists with a stale pre-evidence `plan.md` snapshot; this review was written to the control-root plan (the only copy carrying the closure evidence, committed on `main`) per the consult-artifact control-root rule, and the worktree is left for `merge-issue` cleanup. Concurrent reconcile: Codex's review pass (commit `76bca2b1`, transition to `C-fix`) wrote its `### Review - Codex` subsection into the active worktree's plan copy with one open required fix — reconcile the completed control-root implementation record into the worktree plan before merge. That item is valid (the stale worktree copy on the merging branch is a real merge hazard) and remains the open repair input; this Claude subsection's own findings are clean and are not retired by it.

Re-check 2026-07-21 (C-fix repair verification): the reconciliation repair is verified complete. The implementation branch was fast-forwarded to the control-root checkpoint `76bca2b1`, this active worktree plan now carries `Status: Complete`, the embedded scanner source, the 40-row reconciliation evidence, the registry matrix, the unchanged-sentinel assertion, all three gate results, the implementation Quality Self-Check, refreshed `## Grounding Anchors`, and the `inert issue snapshot` tension resolution; `git diff main -- . ':(exclude)issues'` in the worktree is empty, and the only working-tree change is this plan's review bookkeeping. All three Codex repair sub-items are verified satisfied as checked. Composed over both present subsections (both clean), the leaf is merge-ready; the earlier stale-worktree note above is retained as history of the resolved hazard.

### Review - Codex

- Last review date: 2026-07-21
- Checked by agent: Codex
- Checker LLM: OpenAI API assistant (model identifier not exposed in session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the completed implementation record is reconciled into the active worktree, all prior required-fix boxes are complete, the anchored preservation surfaces and canonical registries match the recorded evidence, and there is no framework source delta outside `issues/**`. The implementation now satisfies the plan's Done Means with no blocking finding.

#### Fix Checklist

- [x] Reconcile the completed implementation record into this active worktree plan without changing framework source files.
  - [x] Preserve this Codex review subsection while bringing in the approved primary-checkout execution-location amendment, `Status: Complete`, the scanner source and 40-row reconciliation evidence, the registry matrix, the unchanged-sentinel assertion, all three gate results, and the implementation Quality Self-Check.
  - [x] Refresh `## Grounding Anchors` and `## Doc/Code Tensions` so the plan records the verified root-state-guard versus fresh-worktree precondition and uses the configured term `inert issue snapshot` for this stale worktree copy.
  - [x] Verify the reconciled worktree plan contains the completed regression checklist while the implementation source tree remains unchanged outside `issues/**`.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No advisory threshold was exceeded by the retained diff. The diff-bounded implementation surface has no framework source delta between `worktree-removal-verify` and `main` outside `issues/**`; code complexity, cognitive complexity, nesting, function size, signature width, maintainability, dead-code, and execution-speed measurements are therefore not applicable to this diff. The review adds only Agent Markdown bookkeeping, creates no clone family or dependency relationship, and introduces no new runtime element. The historical AQ-FUNCTION-SIZE-01 and AQ-PERFORMANCE-01 low items remain evidence about a deleted transient scanner, not open remedies on the shipped tree; AQ-COGNITIVE-01 and AQ-MAINTAINABILITY-01 remain `not measured` for that deleted artifact.

## Regression Checklist

- [x] `migratePatchArchive` in `.claude/hooks/infrastructure/ensure-spec-exists.ts` and its four covering tests (`test-migrate-mode-source.ts`, `test-migrate-patch-archive.ts`, `test-mode-drift-pretool.ts`, `test-write-lane-reachability.ts`) byte-identical unless a ledgered blocking straggler demands otherwise (none expected).
- [x] Retired-prefix rejection coverage in `test-validate-mode-source.ts` intact.
- [x] All settled leaf 01-03 decisions untouched: patch archive location, sentinel destination, routing disposition, fixture baseline, update chain, `cast-draft-changelog`, business/project skills, `test-verify`.
- [x] No scanner or scan artifact committed; `.temp/` contents not in the final tree.
- [x] Final candidate enumeration contains root `CLAUDE.md` and no `.temp/` paths.
- [x] Every ledger row keys to a real occurrence in the final raw rows; no duplicates, no multi-class rows, no out-of-class rows.
- [x] All three gates pass on the final tree; no gate substituted by its internals.

## Rollout Notes

No runtime rollout — this leaf ships evidence, not behavior. If a blocking straggler fix touches a live contract surface, its commit is attributed to the source leaf and covered by the full gate run. An unrelated gate failure blocks the leaf rather than expanding it.

## Done Means

The final from-zero scan reconciles to zero unledgered occurrences, the pathname check finds no retired folders, the registry matrix shows exactly the eight canonical prefixes on every surface, all three public gates pass, and the complete closure evidence is recorded in this file.

## Closure Evidence

### Environment And Commands

- Implementation root: `issues/worktrees/removal-verify/` on `worktree-removal-verify`; amended final scan and public-gate root: primary checkout `D:\Code\Tamdoma\tamdoma-framework` on `main`.
- Shell: `/usr/bin/bash`; Bun: `1.3.4`; Git: `2.52.0.windows.1`.
- Baseline command: `bun .temp/removal-residue-scan.ts .temp/removal-residue-ledger.json > .temp/removal-residue-baseline.json` with an empty ledger; exit `2` (`unledgered-residue`), as designed.
- Final command after occurrence-by-occurrence classification: `bun .temp/removal-residue-scan.ts .temp/removal-residue-ledger.json > .temp/removal-residue-final.json`; exit `0` (`clean-reconcile`).
- Embedded-source replay after `.temp/` cleanup: extracted the fenced scanner to the system temp directory and ran it with an empty ledger; exit `2` with the same 3,820 candidates and 40 occurrences, proving the recorded source remains executable and complete.
- Final scan summary: 3,820 candidates; root `CLAUDE.md` present; no `.temp/` candidate; no blocked retired-skill pathname; 40 occurrences; 40 ledger rows; zero duplicate keys; zero stale rows; zero unledgered rows.
- Registry extraction command: a transient `bun -e` parser over the named sections, `VALID_PREFIXES`, regex alternations, and schema skill-prefix patterns; exit `0`, all rows equal to the expected set.
- Primary-checkout sentinel precondition: `.spec/orchestrator/state.md` existed before the gates with SHA-256 `156c7c4de57c10ed1186c417a3430b8b43802724a5d8d3292639876523cce749` and retained that hash after all gates; it was not created, copied, or edited by this pass.
- Primary-checkout final from-zero scan: `bun .temp/removal-residue-scan.ts .temp/removal-residue-ledger.json`; exit `0` (`clean-reconcile`), 0.670 seconds; 3,820 candidates, root `CLAUDE.md` present, no `.temp/` candidate, no blocked pathname, 40 occurrences, and 40 reconciled ledger rows.
- Gate 1 in the primary checkout: `bun run hooks:typecheck`; exit `0`, 1.315 seconds.
- Gate 2 in the primary checkout: `bun run hooks:verify`; exit `0`, 99.049 seconds.
- Gate 3 in the primary checkout: `bun run framework:verify`; exit `0`, 144.409 seconds.
- Source attributions: none. The scan found no blocking straggler, so no leaf 01, 02, or 03 source fix was made.

### Final Raw Occurrences And Closed Ledger

Reason IDs expand to one-line per-occurrence reasons:

- `P1` (`prose`): Ordinary English usage in documentation, templates, or fixture content; it cannot register, validate, route, template, or load a category.
- `N1` (`negative-proof fixture`): Retired improve-prefixed identifier is deliberate invalid input proving the current validator rejects the removed category.
- `L1` (`legacy migration`): Retired-name occurrence is required by the lossless legacy patch-archive migration or its focused regression coverage.

```text
term_id	path	line	column	matched_text	class	reason_id
improvement-word	.claude/docs/quality-standards.md	3	320	improvement	prose	P1
improvement-word	.claude/docs/quality-standards.md	298	142	improvement	prose	P1
learnings	.claude/hooks/infrastructure/ensure-spec-exists.ts	107	30	learnings	legacy migration	L1
learnings	.claude/hooks/infrastructure/ensure-spec-exists.ts	138	36	learnings	legacy migration	L1
corrections-file	.claude/hooks/infrastructure/ensure-spec-exists.ts	144	50	corrections.md	legacy migration	L1
corrections-file	.claude/hooks/infrastructure/ensure-spec-exists.ts	148	30	corrections.md	legacy migration	L1
learnings	.claude/hooks/tests/test-migrate-mode-source.ts	36	40	learnings	legacy migration	L1
corrections-file	.claude/hooks/tests/test-migrate-mode-source.ts	36	53	corrections.md	legacy migration	L1
learnings	.claude/hooks/tests/test-migrate-patch-archive.ts	28	40	learnings	legacy migration	L1
corrections-file	.claude/hooks/tests/test-migrate-patch-archive.ts	51	27	corrections.md	legacy migration	L1
corrections-file	.claude/hooks/tests/test-migrate-patch-archive.ts	66	27	corrections.md	legacy migration	L1
learnings	.claude/hooks/tests/test-mode-drift-pretool.ts	106	45	learnings	legacy migration	L1
learnings	.claude/hooks/tests/test-mode-drift-pretool.ts	113	61	learnings	legacy migration	L1
corrections-file	.claude/hooks/tests/test-mode-drift-pretool.ts	113	74	corrections.md	legacy migration	L1
learnings	.claude/hooks/tests/test-mode-drift-pretool.ts	115	61	learnings	legacy migration	L1
learnings	.claude/hooks/tests/test-mode-drift-pretool.ts	140	61	learnings	legacy migration	L1
corrections-file	.claude/hooks/tests/test-mode-drift-pretool.ts	140	74	corrections.md	legacy migration	L1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	223	49	improve-	negative-proof fixture	N1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	225	7	improve-	negative-proof fixture	N1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	228	163	improve-	negative-proof fixture	N1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	259	49	improve-	negative-proof fixture	N1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	262	7	improve-	negative-proof fixture	N1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	263	169	improve-	negative-proof fixture	N1
improve-prefix	.claude/hooks/tests/test-validate-mode-source.ts	333	15	improve-	negative-proof fixture	N1
learnings	.claude/hooks/tests/test-write-lane-reachability.ts	285	40	learnings	legacy migration	L1
corrections-file	.claude/hooks/tests/test-write-lane-reachability.ts	285	50	corrections.md	legacy migration	L1
learnings	.claude/hooks/tests/test-write-lane-reachability.ts	286	94	learnings	legacy migration	L1
improvement-word	.claude/skills/_principles/principles-meta.md	3	81	improvement	prose	P1
improvement-word	.claude/skills/_shared/libraries/humanizer-contract/SKILL.md	519	169	improvement	prose	P1
improvement-word	.claude/skills/_shared/libraries/impeccable-design-contract/reference/optimize.md	31	19	improvement	prose	P1
improvement-word	.claude/skills/_shared/libraries/r1-r7-execution-method.md	103	53	improvement	prose	P1
improvement-word	.claude/skills/test-audit-deliverable/kit/qa-report.md	58	22	improvement	prose	P1
improvement-word	.claude/skills/test-audit-deliverable/kit/qa-report.md	63	21	improvement	prose	P1
improvement-word	.claude/skills/test-audit-deliverable/SKILL.md	314	22	improvement	prose	P1
improvement-word	.claude/skills/test-audit-technical-seo/kit/audit-report-template.md	87	33	improvement	prose	P1
improvement-word	.claude/skills/test-audit-technical-seo/libraries/severity-classification.md	14	79	improvement	prose	P1
improvement-word	.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md	105	87	improvement	prose	P1
improvement-word	.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md	115	105	improvement	prose	P1
improvement-word	.claude/workflow/orchestrator/parallel.md	478	20	improvement	prose	P1
improvement-word	.claude/workspaces/seo/data-led-pr-campaign/tests/journalist-pitch-scripts.test.mjs	176	8	improvement	prose	P1
```

Observed term counts: `improvement-word=15`, `learnings=10`, `corrections-file=8`, `improve-prefix=7`; every other configured term has zero occurrences.

### Canonical Prefix Registry Matrix

Every row observed exactly `admin, arch, cast, design, dev, meta, test, write` and compared equal to the expected set:

- `CLAUDE.md#Conventions`
- `.claude/docs/llm-context.md#Skill Inventory`
- `.claude/docs/naming-convention.md#Category Prefixes`
- `.claude/docs/creating-components.md#Quick Start`
- `.claude/workflow/orchestrator.md#Skill-Category Mapping`
- `.claude/hooks/validation/skill-naming.ts:VALID_PREFIXES`
- `.claude/hooks/infrastructure/skill-registry.ts:SKILL_NAME_PATTERN`
- `.claude/schemas/agent.schema.yaml:skill-prefix-patterns`
- `.claude/schemas/batch.schema.yaml:skill-prefix-patterns`
- `.claude/schemas/skill.schema.yaml:skill-prefix-patterns`
- `.claude/schemas/state-workspace.schema.yaml:skill-prefix-patterns`

### Preservation Evidence

The before/after SHA-256 values were identical:

```text
8a07947bb60e8010073cd69ba2d35c132b3a0174b41b0ab0cefc7d7ca90930bd  .claude/hooks/infrastructure/ensure-spec-exists.ts
7d200d7bbcc1db455edbe95007e693b2d40bf6cd7666badee379a4e4b38f43b3  .claude/hooks/tests/test-migrate-mode-source.ts
5691ad6e24006efc45425d2be051dce33022fd2d534ac3fe9a3068ef53ab179f  .claude/hooks/tests/test-migrate-patch-archive.ts
bcd09b2421de15ec5ccb0d23f3f0b61aeee2a2a8986bdea516b908decd48533d  .claude/hooks/tests/test-mode-drift-pretool.ts
964d20df27336d4f4867b0c9d5991ba72f6696daf4fefefc7c75c50a89b0eced  .claude/hooks/tests/test-write-lane-reachability.ts
7370764ca509991c7bdafda4bc00dabc12631c7a269db686413ad55c84b7fdbc  .claude/hooks/tests/test-validate-mode-source.ts
```

The verification-generated status entry for `.claude/hooks/tests/context-loading-coverage.md` also had the same Git blob on disk and in `HEAD` (`fd388f7041e3394b9cec88e04e7ec99cdf101fe2`), so it carried no content delta.

### Transient Scanner Source

The scanner source executed for the final scan follows verbatim. It was stored only at ignored `.temp/removal-residue-scan.ts` and removed after evidence capture.

```ts
import { readFileSync } from "node:fs";

type TermId =
  | "learnings"
  | "corrections-file"
  | "cor-template"
  | "cor-realized"
  | "improvements-file"
  | "improve-prefix"
  | "principles-improve"
  | "spec-improvement-path"
  | "improvement-word"
  | "test-review-code"
  | "admin-review-handoff";

type LedgerClass = "prose" | "negative-proof fixture" | "legacy migration";

interface TermSpec {
  id: TermId;
  pattern: RegExp;
}

interface Occurrence {
  termId: TermId;
  path: string;
  line: number;
  column: number;
  matchedText: string;
}

interface LedgerEntry {
  termId: TermId;
  path: string;
  line: number;
  column: number;
  class: LedgerClass;
  reason: string;
}

const terms: readonly TermSpec[] = [
  { id: "learnings", pattern: /learnings/g },
  { id: "corrections-file", pattern: /corrections\.md/g },
  { id: "cor-template", pattern: /COR-N/g },
  { id: "cor-realized", pattern: /COR-[0-9]+/g },
  { id: "improvements-file", pattern: /improvements\.md/g },
  { id: "improve-prefix", pattern: /improve-/g },
  { id: "principles-improve", pattern: /principles-improve/g },
  { id: "spec-improvement-path", pattern: /\/\.spec\/improvement\//g },
  { id: "improvement-word", pattern: /\bimprovement\b/g },
  { id: "test-review-code", pattern: /test-review-code/g },
  { id: "admin-review-handoff", pattern: /admin-review-handoff/g },
];

const blockedPathPrefixes: readonly string[] = [
  ".claude/skills/test-review-code/",
  ".claude/skills/admin-review-handoff/",
];

const allowedClasses: ReadonlySet<string> = new Set([
  "prose",
  "negative-proof fixture",
  "legacy migration",
]);

const proseTermIds: ReadonlySet<TermId> = new Set([
  "improve-prefix",
  "principles-improve",
  "improvement-word",
]);

function runGit(args: readonly string[]): string[] {
  const result: Bun.SpawnSyncReturns<Uint8Array, Uint8Array> = Bun.spawnSync({
    cmd: ["git", ...args],
    stdout: "pipe",
    stderr: "pipe",
  });
  if (result.exitCode !== 0) {
    throw new Error(
      `git ${args.join(" ")} failed (${result.exitCode}): ${new TextDecoder().decode(result.stderr)}`,
    );
  }
  return new TextDecoder()
    .decode(result.stdout)
    .split("\0")
    .filter((path: string): boolean => path.length > 0);
}

function candidatePaths(): string[] {
  const tracked: string[] = runGit(["ls-files", "-z", "--cached"]);
  const untracked: string[] = runGit([
    "ls-files",
    "-z",
    "--others",
    "--exclude-standard",
  ]);
  return [...new Set([...tracked, ...untracked])]
    .filter((path: string): boolean => path !== "issues" && !path.startsWith("issues/"))
    .sort();
}

function locate(text: string, index: number): { line: number; column: number } {
  const prefix: string = text.slice(0, index);
  const line: number = prefix.split("\n").length;
  const lineStart: number = text.lastIndexOf("\n", index - 1) + 1;
  const column: number = [...text.slice(lineStart, index)].length + 1;
  return { line, column };
}

function scanFile(path: string): Occurrence[] {
  const text: string = new TextDecoder().decode(readFileSync(path));
  return terms.flatMap((term: TermSpec): Occurrence[] => {
    const pattern: RegExp = new RegExp(term.pattern.source, term.pattern.flags);
    return [...text.matchAll(pattern)].map((match: RegExpMatchArray): Occurrence => {
      const position: { line: number; column: number } = locate(text, match.index);
      return {
        termId: term.id,
        path,
        line: position.line,
        column: position.column,
        matchedText: match[0],
      };
    });
  });
}

function occurrenceKey(
  row: Pick<Occurrence, "termId" | "path" | "line" | "column">,
): string {
  return `${row.path}\u0000${row.line}\u0000${row.column}\u0000${row.termId}`;
}

function parseLedger(path: string): LedgerEntry[] {
  const entries: LedgerEntry[] = JSON.parse(readFileSync(path, "utf8")) as LedgerEntry[];
  for (const entry of entries) {
    if (!allowedClasses.has(entry.class)) {
      throw new Error(`Invalid ledger class at ${occurrenceKey(entry)}: ${entry.class}`);
    }
    if (entry.reason.trim().length === 0) {
      throw new Error(`Empty ledger reason at ${occurrenceKey(entry)}`);
    }
    if (
      entry.class === "prose" &&
      (!proseTermIds.has(entry.termId) ||
        !entry.reason.includes("cannot register, validate, route, template, or load a category"))
    ) {
      throw new Error(`Invalid prose exemption at ${occurrenceKey(entry)}`);
    }
  }
  return entries;
}

function compareOccurrences(left: Occurrence, right: Occurrence): number {
  return (
    left.path.localeCompare(right.path) ||
    left.line - right.line ||
    left.column - right.column ||
    left.termId.localeCompare(right.termId)
  );
}

function main(): void {
  const ledgerPath: string = process.argv[2];
  if (!ledgerPath) {
    throw new Error("Usage: bun .temp/removal-residue-scan.ts <ledger.json>");
  }

  const candidates: string[] = candidatePaths();
  const rootClaudePresent: boolean = candidates.includes("CLAUDE.md");
  const tempPaths: string[] = candidates.filter(
    (path: string): boolean => path === ".temp" || path.startsWith(".temp/"),
  );
  if (!rootClaudePresent) {
    throw new Error("Candidate set omitted tracked root CLAUDE.md");
  }
  if (tempPaths.length > 0) {
    throw new Error(`Candidate set included ignored scanner paths: ${tempPaths.join(", ")}`);
  }

  const blockedPaths: string[] = candidates.filter((path: string): boolean =>
    blockedPathPrefixes.some((prefix: string): boolean => path.startsWith(prefix)),
  );
  const occurrences: Occurrence[] = candidates.flatMap(scanFile).sort(compareOccurrences);
  const ledger: LedgerEntry[] = parseLedger(ledgerPath);
  const ledgerCounts: Map<string, number> = new Map();
  for (const entry of ledger) {
    const key: string = occurrenceKey(entry);
    ledgerCounts.set(key, (ledgerCounts.get(key) ?? 0) + 1);
  }
  const duplicatedLedgerKeys: string[] = [...ledgerCounts.entries()]
    .filter(([, count]: [string, number]): boolean => count !== 1)
    .map(([key]: [string, number]): string => key)
    .sort();
  const occurrenceKeys: Set<string> = new Set(occurrences.map(occurrenceKey));
  const ledgerKeys: Set<string> = new Set(ledger.map(occurrenceKey));
  const unledgered: Occurrence[] = occurrences.filter(
    (occurrence: Occurrence): boolean => !ledgerKeys.has(occurrenceKey(occurrence)),
  );
  const staleLedger: LedgerEntry[] = ledger.filter(
    (entry: LedgerEntry): boolean => !occurrenceKeys.has(occurrenceKey(entry)),
  );
  const clean: boolean =
    blockedPaths.length === 0 &&
    duplicatedLedgerKeys.length === 0 &&
    unledgered.length === 0 &&
    staleLedger.length === 0;

  console.log(
    JSON.stringify(
      {
        candidateCount: candidates.length,
        rootClaudePresent,
        scannerPathsAbsent: tempPaths.length === 0,
        blockedPaths,
        occurrenceCount: occurrences.length,
        occurrences,
        ledgerCount: ledger.length,
        duplicatedLedgerKeys,
        unledgered,
        staleLedger,
        result: clean ? "clean-reconcile" : "unledgered-residue",
      },
      null,
      2,
    ),
  );
  process.exit(clean ? 0 : 2);
}

try {
  main();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.stack : String(error));
  process.exit(3);
}
```

## Grounding Anchors

- `.claude/hooks/infrastructure/ensure-spec-exists.ts` - `migratePatchArchive` legacy-migration lane the sweep must preserve.
- `.claude/hooks/tests/test-migrate-mode-source.ts`, `.claude/hooks/tests/test-migrate-patch-archive.ts`, `.claude/hooks/tests/test-mode-drift-pretool.ts`, `.claude/hooks/tests/test-write-lane-reachability.ts` - migration test matrix carrying expected legacy tokens (14 occurrences re-verified live).
- `.claude/hooks/tests/test-validate-mode-source.ts` - negative-proof fixtures for the retired `improve-*` prefix.
- `package.json` - three public gates and their core compositions (`hooks:verify:core`, `framework:verify:core`).
- `.gitignore` - candidate-set boundary; `.temp/` ignore rule grounding the scanner location; `**/CLAUDE.md` rule grounding the root-`CLAUDE.md` assertion.
- `.claude/hooks/validation/skill-naming.ts` - `VALID_PREFIXES` registry surface (verified: eight canonical prefixes).
- `.claude/hooks/infrastructure/skill-registry.ts` - `SKILL_NAME_PATTERN` registry surface (verified: eight-prefix alternation).
- `.claude/schemas/agent.schema.yaml`, `.claude/schemas/batch.schema.yaml`, `.claude/schemas/skill.schema.yaml`, `.claude/schemas/state-workspace.schema.yaml` - schema prefix patterns (verified: eight-prefix alternation in all four).
- `.claude/docs/llm-context.md` - canonical prefix vocabulary.
- `.claude/docs/framework-overview.md` - framework verification contract and worktree-as-implementation-root convention.
- `issues/.scripts/create-worktree.ts` - live managed-worktree creation path; confirmed it creates the Git worktree but does not seed ignored root runtime state.
- `.claude/hooks/scripts/run-with-root-state-guard.ts` - live public-gate wrapper that snapshots absence/presence and fails on sentinel materialization without repair.
- `.claude/docs/quality-standards.md` - Agent Markdown quality vocabulary used by the advisory self-check.

## Doc/Code Tensions

- Claude's independent position proposed a `ls-files | xargs grep` pipeline with a per-invocation exit-status contract; Codex's current-shell probe showed `xargs` returns 123 whenever any grep child exits nonzero, making the stated no-match/error distinction unimplementable across multiple grep invocations. Resolved in synthesis: the transient Bun scanner owns exit semantics directly.
- Claude's belt-and-braces ERE (`test-review-code\|admin-review-handoff`) over-escaped the alternation and failed a live probe, and content grep cannot prove a forbidden pathname is absent. Resolved in synthesis: a separate pathname check over the candidate list replaces the path-shaped content pattern.
- The planning brief's `COR-N` term reads as a literal template; a single-digit realized pattern would silently narrow it. Resolved in synthesis: scan both literal `COR-N` and `COR-[0-9]+`.
- The implementation plan and `.claude/docs/framework-overview.md` designate the managed worktree as the gate execution root, but `issues/.scripts/create-worktree.ts` does not seed ignored `.spec/orchestrator/state.md`; on this fresh worktree, `hooks:verify` materialized that sentinel and `.claude/hooks/scripts/run-with-root-state-guard.ts` correctly rejected the mutation after all child checks passed. Resolved 2026-07-21 by plan amendment: final rescan and gates relocated to the primary checkout, where the sentinel pre-exists; the `create-worktree.ts`-vs-`framework-overview.md` seeding divergence remains real and is recorded as a follow-up issue candidate, not fixed in this leaf.
- Configured lifecycle vocabulary identifies the managed worktree's copied `issues/open/**` content as an `inert issue snapshot`; during review, this snapshot predated control-root implementation commit `3ee0a9d4` and lacked the completed evidence required by the worktree-first check workflow. Resolved in this C-fix repair by fast-forwarding the implementation branch to the control-root checkpoint and reconciling the complete evidence plus both reviewer subsections into this active worktree plan; authoritative lifecycle state remains in the control root.

## Addendum Log

- 2026-07-17: Scaffold created at series materialization; implementation planning pending.
- 2026-07-20: Codex independent implementation position added; two-pass audit with transient Bun scanner proposed.
- 2026-07-20: Codex rebuttal round 1 accepted Claude's sequence and evidence placement; repaired xargs status folding, occurrence identity, pathname scanning, registry coverage, and implementation-root scope.
- 2026-07-21: Claude independent implementation position added; shell-pipeline mechanics, evidence shape, blocked-gate protocol, root-`CLAUDE.md` assertion.
- 2026-07-21: Claude rebuttal round 1 conceded the transient Bun scanner, pinned `.temp/` placement, adopted occurrence keys, two-pass rebuild, and the full registry matrix.
- 2026-07-21: Implementation synthesis: merged both positions and rebuttals into the execution brief above; verified `SKILL_NAME_PATTERN` and all four schema prefix patterns live; awaiting operator approval to become execution-ready.
- 2026-07-21: Implementation pass produced a clean 40-occurrence reconciliation and canonical registry matrix with no source edits; degraded self-QA completed, but `hooks:verify` exposed an unresolved fresh-worktree root-sentinel blocker, so the leaf remains `I-ready` and blocked.
- 2026-07-21: Operator-approved plan amendment: root-caused the blocker to the root-state guard's pre-existing-sentinel precondition colliding with unseeded fresh worktrees; relocated final rescan and gates to the primary checkout and added the exact rerun directive for Codex; worktree scan evidence retained as valid (zero content diff proven).
- 2026-07-21: Primary-checkout rerun completed the clean 40-occurrence reconciliation and all three public gates with the pre-existing root-state sentinel unchanged; degraded self-QA found no source diff or unresolved implementation item.
- 2026-07-21: check-issue review by Claude (Claude Fable 5): independently replayed the embedded scanner (40/40 row match), re-confirmed preservation hashes, sentinel hash, retired-folder absence, and both enforcement registries live; zero blocking findings, zero new advisory items from this pass. Reconciled with Codex's concurrent review (worktree plan copy, one open reconciliation item, transition to C-fix): composed state C-fix, held without a further transition; own-findings verdict clean.
- 2026-07-21: C-fix implementation repair reconciled the completed control-root evidence and both reviewer subsections into the active inert issue snapshot; verified no framework source delta, completed every Codex repair checkbox, and found no high- or medium-severity advisory item to promote or fix.
- 2026-07-21: check-issue re-review by Codex (OpenAI API assistant, model identifier not exposed): verified the reconciled active-worktree record, preservation hashes, canonical registries, retired-path absence, Agent Markdown structure, and zero framework source delta; zero blocking findings, zero retained-diff advisory items, with cognitive complexity and maintainability not measured only for the deleted transient scanner.
- 2026-07-21: check-issue re-check by Claude (Claude Fable 5): verified the C-fix reconciliation repair — branch fast-forwarded to `76bca2b1`, complete evidence and both reviewer subsections present in the active worktree plan, all three Codex repair sub-items satisfied, no framework source delta versus `main` outside `issues/**`; zero blocking findings, zero new advisory items; composed state over both clean subsections is merge-ready; Codex's concurrent re-review checkpoint (`27f6952f`) had already written C-fix -> C-ready, so this pass held at C-ready without a further transition, awaiting operator approval for D-merge.

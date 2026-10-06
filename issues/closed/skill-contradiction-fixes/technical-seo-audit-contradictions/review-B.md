# Review B: technical-seo-audit-contradictions

Date: 2026-10-05
Phase: check.review (initial, blind)
Base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`
Reviewed head: `989ae0a14c4158322cf5f22a503a7c464e07b769`
Verdict: **fix**

Read the brief, design, plan, implementation report, own scan/decision evidence, grounding index, skills area, skill-shape contract, changed documents and their affected route definitions. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read and no peer was contacted.

## Fixes

### F1: R09 introduces a false library-loading contract

Location: `.claude/skills/test-audit-technical-seo/kit/quickref.md:43`.

The new sentence says all eight libraries load for every route and phase and that none needs an on-demand read. Actual library selection is the union of the selected subroutines' mappings, not quickref `bindings:`. `.claude/skills/_shared/scripts/context-build.ts:215-234` injects the quickref unconditionally and then selects libraries from `context_loading.targets.subroutines`.

Realistic source: the shipped local-business-website blueprint's `seo-planning` phase names `route: planning-local` at `.claude/workspaces/website/blueprints/local-business-website.md:27-31`. That route selects two leaves whose mappings inject only on-page-elements-guide and schema-structured-data-guide. The shipped SEO audit blueprint's analysis route likewise injects only severity-classification and international-seo-guide. Both workers receive the new all-eight claim while the other six libraries are absent. Consequence today: the worker is explicitly told to use absent detailed procedures directly and never load them, contradicting the runtime contract and defeating this leaf's contradiction-removal outcome (brief criterion 2 / AC2).

Verification: called the real exported `buildContext` with a Direct Mode planning-local handoff, using a temporary handoff under system temp and deleting it afterward. Printed the new quickref sentence and all `## Library:` headings. Output:

```text
The eight technical SEO libraries listed in `bindings:` above are loaded by `context_loading.targets` for every route and phase of this skill, including `phases/whole-skill-validation`. No library waits for an on-demand load; use them directly for the detailed checklists and edge cases.
## Library: libraries/on-page-elements-guide.md
## Library: libraries/schema-structured-data-guide.md
```

Repair the prose to describe target-specific injection. Keep the existing runtime mappings. Correct R09's claimed evidence and losing-side proof in the acceptance record too.

### F2: The required scan record lives outside the durable leaf artifacts

Location: `implementation/report.md`, Scan record section.

Brief criterion 1 / AC1 requires the implementation report to hold every candidate's two quoted sides with file and line, class and decision record. Instead the report contains totals and points to four `.temp/technical-seo-audit-contradictions/*.md` files. `git check-ignore .temp/technical-seo-audit-contradictions/rows.md` confirms the directory is ignored, and `git ls-files .temp/technical-seo-audit-contradictions` lists nothing. These records are present only in this implementation worktree, not under the authoritative leaf. Removing the worktree removes the only full evidence behind all 52 decisions. This is a material verification gap against the named done-criterion, not a preference about report formatting.

Put the complete record in the report or retain attached records under `leaf/implementation/` with report links, preserving both sides, final classifications, evidence, blind picks, second-agent acceptance and per-row commit mapping. Also retain the check evidence needed by the report there. Fix the factual counts while doing this: live enumeration finds 36 markdown files, not the report's 37, and the diff contains 18 skill files plus the generated dependency file, not 19 skill files plus that file. Use the exact reviewed head rather than a moving branch-tip description.

### F3: R47's chosen side lacks deciding evidence or the required policy adjudication

Locations: `.temp/technical-seo-audit-contradictions/verdicts.md`, R47; `decisions.md`, R47; commit `4a000a637`.

The verifier cites the conflicting FUNCTIONAL mapping and two all-pages statements in the same file, then chooses BreadcrumbList because a majority favors it. Those quotes establish the contradiction, but do not establish which side is correct. The report counts R47 as an evidenced row and scores the blind judge's opposite pick as wrong. The accepting record repeats the majority rationale under `decision-path: evidence`; it does not accept the blind judge's pick or record a typed rejection. The blind judge actually chose the FUNCTIONAL exemption and explained the specific-rule-over-general-example consideration.

This directly misses brief criterion 1's deciding-evidence-or-judge-with-second-agent outcome and design K4's no-evidence decision contract. The majority/count rule is allowed only after a second agent rejects the judge with `real-tie`, followed by counts in the text injected for that route. Neither occurred. Consequence today: FUNCTIONAL schema advice changed through an unrecorded decision method, is mislabeled as an evidenced `fix` commit, and corrupts the claimed judge calibration score.

Either supply confirmed same-field consumer/code/test/dated-source evidence that actually decides the side, or complete the judge/second-agent protocol, including a typed rejection and route counts if it is a real tie. Record the resulting alternatives, decision, acceptance and correct commit prefix, and recalculate the evidenced-row score. This may be repairable by confirming the real validation consumer, but repeating the contradictory sentences is not that confirmation.

## Nits

### N1: Duplicate rows and follow-up commits obscure the per-row accounting

`1ee73cd5f` labels one sitemap-line replacement R14,R15, while `989ae0a14` labels the ecommerce follow-up R12,R13 after their national fixes. The report simultaneously claims one commit per true row and says these rows share commits. R14/R15 describe the same concrete defect, so the combined replacement has no demonstrated behavioral harm and does not justify an artificial second edit. Deferred as accounting cleanup: normalize duplicate rows and map follow-up changes honestly. Promote to a Fix if an independent row cannot be reverted without undoing another independent decision. D7 already permits reclassifying an already-fixed duplicate rather than force-committing it.

### N2: R48's exclusion extends the description protection beyond its stated scope

The excluded candidate concerns `inputs.*.description` strings and the phase's business-type detection. Plan D2 and scope 4a protect the top-level SKILL.md description value, not every input description. Moreover, `business_type` is typed as a string, so the six names in its description are not a mechanically enforced enum. Deferred because the cited lines alone do not prove a real input is rejected or routed incorrectly. Promote to a Fix with a shipped producer/handoff or confirmed consumer demonstrating an actual unsupported B2B2C/B2B Commerce case. The report should distinguish a descriptive list from schema validation before asserting a policy block.

## Verification evidence

- Working tree was clean at the reviewed head. Reviewed the full diff and commit history. `git diff --check <base>...HEAD` passed.
- Existing base/head logs postdate the final head commit for head checks. They show hooks:parity 17 pass / 0 fail, contracts:verify `contracts: ok`, hooks:selftest 2196 pass / 0 fail with 17858 expectations, and the redirect-continuity typecheck invocation. The report records exit 0 for all four commands at base and head. No broad rerun: no runtime code changed and there is no new failure or missing broad-check evidence. F1 used the smallest relevant runtime probe instead.
- Top-level SKILL.md description compared byte-for-byte with base: unchanged. Excluded ecommerce rel=next/prev row at base line 190 compared with head: unchanged.
- No AREA.md changed, so no changed-AREA path listing was required. Documented behavior changed in the quickref, templates and planning/validation procedures. Opened the describing pages and runtime dispatch contract, with F1 recording the broken claim.
- The generated `.claude/workflow/skill-dependencies.yaml` change follows the new produces entry. Existing contracts:verify evidence is green. No unrelated runtime source or test file changed.
- Reopened primary Google sources on 2026-10-05: [merchant listings](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing) confirms the required Product set and recommended availability; [canonical consolidation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) supports consolidation of link signals, and [redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects) supports permanent redirects. No defect found in the replacement factual claims for R26/R27/R37.

## Test-Change trailers

`git log --format='%h %s%n%(trailers:key=Test-Change)' e612d10ee07104ad28aa51abe8a1a6520b4dad76..HEAD` lists **none**. Inspected the installed akrogon `src/test-files.ts` path rule. No changed path matches it, so no trailer is required. No tests, fixtures or recorded test expectations were changed or removed.

## Operator actions

None. No secret file was opened and no live mutation was needed.

## check.repair — 2026-10-05

Previous reviewed head: `989ae0a14c4158322cf5f22a503a7c464e07b769`.
Repaired head: `748c0b6bfeb276574ba49fb8a865d83cfeeb8783`.
Read both initial reviews. A recorded no Fixes. All B Fixes are resolved.

### F1 repaired

Commit `748c0b6bfeb276574ba49fb8a865d83cfeeb8783` changes only the quickref's R09 library paragraph.

Before: “The eight technical SEO libraries listed in `bindings:` above are loaded by `context_loading.targets` for every route and phase of this skill”.

After: “`context_loading.targets` loads the libraries mapped to the resolved route's subroutines. The whole-skill phases load all eight libraries listed in `bindings:` above; leaf routes load only their mapped subset.” The paragraph also permits explicitly reading another library needed by the procedure.

The real buildContext probe confirms planning-local injects 2 libraries, analysis 2, prep 0, validation-ecommerce 6 and default 8. All receive the corrected target-specific statement. Retained [route output](implementation/evidence/repair-route-proof.log). Docs-only fix, so no prose-pinning test was added.

### F2 repaired

Retained the seven scan/protocol files and eight original check logs under `implementation/evidence/` in the authoritative leaf. The report links them, identifies the exact initial and repaired heads, corrects the file counts, lists all 36 scanned markdown paths and maps every original row commit. The complete four-record candidate chain remains available after worktree cleanup. Every in-repository quoted side was matched against actual base text, with its citation normalized: 102 quotes matched, plus two explicitly external-truth sides.

Before: the report referenced ignored implementation-worktree `.temp` files and claimed 37 markdown files / 19 changed skill files plus the generated file. After: durable leaf records, 36 markdown files and 18 changed skill files plus the generated file. [Report](implementation/report.md) and [acceptance proof](implementation/evidence/repair-acceptance-proof.log).

No source commit: the plan explicitly identifies the report as an issue artifact, not repository documentation. Pass artifacts remain under `leaf=` as the skill requires, rather than adding unrelated report copies to the code diff.

### F3 repaired

Confirmed the same-field consuming procedure: `ecommerce-seo-validation.md:236-242` requires BreadcrumbList JSON-LD on all page types, line 271 assigns the Missing BreadcrumbList finding and line 298 requires verification on all page types. The shipped ecommerce-website blueprint selects the producing planning-ecommerce route at lines 25-29 and consuming validation-ecommerce route at lines 194-198. The consumer has no FUNCTIONAL/noindex exemption. The real validation-ecommerce injection contains both all-page-types instructions, recorded in the route output above.

Before: R47's verifier and acceptance records used majority wording to choose B. After: retained records explicitly cite this independent, same-field validator and the real blueprint route, confirmed by B in this pass. Missing BreadcrumbList on FUNCTIONAL fails that consumer, whereas the chosen advice satisfies it. The new evidence preserves B as the chosen side and the existing source commit `4a000a637` as an evidenced fix. No policy prefix, typed rejection or count tie-break is needed. The original blind A pick stays recorded as a disagreement, so the evidence score remains 28/32. No source behavior changed for this artifact-only repair.

### Checks and criteria

All configured check commands ran, each completed with exit 0: parity (17 pass), contracts, test, test_changed (recorded base exported), selftest (2196 pass, 0 fail, 17858 expectations). The plan's extra redirect-continuity typecheck also exited 0. Original contracts warnings remain unrelated. Logs and the exact command table are in [implementation/report.md](implementation/report.md).

AC1: durable complete record, matching 52 candidate IDs, 102 exact base quotes with corrected citations and all 36 markdown paths. AC2: source row commits mapped, losing literals absent, R09 runtime mappings confirmed and R47 consumer confirmed. AC3: protected description and excluded rel=next/prev row byte-unchanged, source scope remains 18 skill files plus generated dependencies. Only the true-row quickref was changed during repair. `git diff --check` passes and the worktree is clean.

No Test-Change trailer is needed: the single repair source file does not match the installed test-files path rule. No test/fixture expectation changed. No merge_checks ran.

Handed to A: none.
Operator actions: none.
Repair outcome: ready for merge.

## merge — 2026-10-05

Prior reviewed/repaired head: `748c0b6bfeb276574ba49fb8a865d83cfeeb8783`.
Old base: `e612d10ee07104ad28aa51abe8a1a6520b4dad76`.
Fetched rebase target: `origin/main` at `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`.
Rebased head: `dbf1d1ab70af6b230f892eeacd274dfc82a263d2`.
Refreshed AKROGON_BASE from akrogon config: `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`.

Rebase completed without conflicts. [Range-diff](implementation/evidence/merge-range-diff.log) compares old-base..prior-head to target..rebased-head and reports all 34 commits unchanged (`=`). No source conflict resolution or new source commit was needed. Worktree was clean before and after rebase.

Every configured check completed with exit 0 in the rebased worktree: parity (17 pass), contracts (`contracts: ok`), test (parity && contracts), test_changed (required refreshed AKROGON_BASE exported, then parity && contracts), and selftest (2206 pass, 0 fail, 17891 expectations). Separate logs are retained as `implementation/evidence/merge-{parity,contracts,test,test-changed,selftest}.log`. Existing contracts warnings concern the unchanged backlink skill. The full framework merge check is running separately; its result will be recorded below.

Captured all 11 completion-owner leaf briefs under `implementation/evidence/merge-completion-briefs.md` before any lifecycle folder move. No reusable unresolved Nit was promoted to a lesson. No operator access or live mutation is needed for the checks.

### Merge check failed — no push

`bun run framework:verify` completed with terminal exit **2**. The fast group exited 2 and core group exited 1. All configured non-merge checks above passed, but the required merge check blocks pushing. Rebase target remains `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`; rebased head remains `dbf1d1ab70af6b230f892eeacd274dfc82a263d2`.

M1 — worktree dependency availability: skills:typecheck reports `render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations`, followed by implicit-any errors. test:render-satellite, test:renderer-colour, test:renderer-expectations, test:audit-satellite-network and test:satellite-content fail with `Cannot find package 'markdown-it'` from dev-render-satellite/scripts/render-page.ts. The render-satellite summary is 6 pass / 19 fail / 8 errors.

M2 — isolated EmDash fixture dependency availability: test:emdash-kit fails `EmDash cache and worker responses pass with fixture dependencies initially absent`. Its copied checkout reports `Cannot find package 'typescript'` from verify-emdash-seed.ts; nested fixture result is 81 pass / 15 fail / 3 errors. The parent command exits 1.

`markdown-it` (^15.0.2), `@types/markdown-it` (^14.2.0) and `typescript` (^5.9.3) are already declared in the rebased root package.json. Dependency installation was not refreshed for this merge run. **First repair action: run `bun install --frozen-lockfile` in this worktree, then rerun the failed commands before making source edits.** The isolated cold-install failure needs its own confirmation after dependencies are refreshed. No base comparison was run, so this pass makes no claim that these are defects in the default branch or caused by the SEO diff.

[Full output](implementation/evidence/merge-framework-verify.log), [failure excerpts](implementation/evidence/merge-failure-summary.log). Negative fixtures intentionally emit FAIL text elsewhere in the full log; the failed commands listed here are identified by their actual nonzero terminal status, not by that text alone.

The merge check's Python __pycache__ output under test-audit-backlink-portfolio/scripts was absent before this run and removed afterward. No tracked source file changed. No pre-push gate, push, merged invocation or broadcast occurred. Per merge-issue's red-check rule, hand off to check.fix for slot A.

## check.review re-check — 2026-10-05

Prior rebased head recorded at merge: `dbf1d1ab70af6b230f892eeacd274dfc82a263d2`.
Reviewed head: `dbf1d1ab70af6b230f892eeacd274dfc82a263d2` (unchanged).
Integration base: `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`.
Repair diff: empty. Worktree: clean. Verdict: **ready**.

Reviewed only A's environment repair and its evidence. A refreshed the already-declared dependencies with `bun install --frozen-lockfile`; no tracked source, package manifest, lockfile, tests or fixtures changed, and there are no repair commits or Test-Change trailers to assess.

M1 resolved: markdown-it and typescript resolve from this worktree's node_modules. The full repair log shows skills:typecheck completing successfully, test:render-satellite 145 pass / 0 fail, and successful terminal results for renderer-colour, renderer-expectations, audit-satellite-network and satellite-content.

M2 resolved: the same cold-install test that failed during merge now passes: `EmDash cache and worker responses pass with fixture dependencies initially absent`. test:emdash-kit completes successfully.

Verified the retained [full repair log](implementation/evidence/checkfix-framework-verify.log), including successful fast/core group completion and the final `FRAMEWORK_VERIFY_EXIT=0`. Core completed in 1856.60 seconds. This is complete verification evidence at the exact unchanged rebased head, not an interrupted or partial run. No broad rerun is needed in review: no source changed and the recorded concern now has completed passing evidence.

Earlier F1/F2/F3 remain resolved. No defect was introduced by this environment-only repair. No operator action or repair handoff remains. No AREA.md or documented behavior changed during A's repair.

## Resumed merge — 2026-10-05

Prior verified head: `dbf1d1ab70af6b230f892eeacd274dfc82a263d2`.
Prior base: `33d21cb7ba508dba3bb2bd5a0ce36d991ce7a583`.
Fetched target: `origin/main` at `8e787e1c734fce5976abf28a1dff27bdba9da15d` (wireframe and cadence changes landed).
Rebased head: `6fc8bee1ee7e073d6d61a825c81a30d432532b1d`.
Refreshed AKROGON_BASE: `8e787e1c734fce5976abf28a1dff27bdba9da15d`.

Rebase completed without conflicts. [Range-diff](implementation/evidence/merge2-range-diff.log) reports all 34 reviewed source commits unchanged. `bun install --frozen-lockfile` completed with exit 0, checking 610 installs across 702 packages with no changes. Dependency evidence: [install log](implementation/evidence/merge2-install.log). No source or lockfile changed.

The earlier successful full check cannot cover the newly integrated main commits. Every configured check and merge check is being rerun against the new integration. Results will follow below.

Every configured check completed with exit 0 at `6fc8bee1ee7e073d6d61a825c81a30d432532b1d`: parity 17 pass, contracts: ok, test, test_changed with the refreshed base exported, and selftest 2206 pass / 0 fail / 17891 expectations (159.02 seconds). Logs are retained as `implementation/evidence/merge2-{parity,contracts,test,test-changed,selftest}.log`. The refreshed installation is unchanged and prevents the earlier missing-package failure. Full merge check is running with output retained at `implementation/evidence/merge2-framework-verify.log`.

Full `bun run framework:verify` completed with terminal exit **0** at rebased head `6fc8bee1ee7e073d6d61a825c81a30d432532b1d`, integrated with target `8e787e1c734fce5976abf28a1dff27bdba9da15d`. [Full merge verification log](implementation/evidence/merge2-framework-verify.log). All configured checks and merge checks are green. No advisory commands are configured. All 11 completion-owner briefs are retained in [completion context](implementation/evidence/merge-completion-briefs.md).

## Competing merge retry — 2026-10-05

The pre-push `merged --slot B --check` gate passed (`ok`). The fast-forward push of `6fc8bee1ee7e073d6d61a825c81a30d432532b1d` was rejected as non-fast-forward. Fetched new target `c3139e93a5ec36f8ecd6330bb3a768f630472c5c`, which includes IA contradiction fixes and an issue intake commit. Rebased without conflicts to `4c4680c38d8e88f2897a809db86c331b5c57b7aa`. All 34 reviewed commits remain unchanged in [range-diff](implementation/evidence/merge3-range-diff.log). Refreshed AKROGON_BASE to the new target. No source edits or push succeeded. All checks will rerun because integration changed.

At `4c4680c38d8e88f2897a809db86c331b5c57b7aa`, frozen dependency installation and all configured checks passed with exit 0. Selftest: 2206 pass / 0 fail / 17891 expectations, 155.66 seconds. Check logs are retained as `implementation/evidence/merge3-{install,parity,contracts,test,test-changed,selftest}.log`. Full framework verification is running.

Full `bun run framework:verify` completed with terminal exit **0** at `4c4680c38d8e88f2897a809db86c331b5c57b7aa`, based on target `c3139e93a5ec36f8ecd6330bb3a768f630472c5c`. Core completed in 1881.87 seconds. The [full log](implementation/evidence/merge3-framework-verify.log) ends with `FRAMEWORK_VERIFY_EXIT=0`. Every configured check and merge check is green. No advisory commands are configured. Removed only the generated Python __pycache__ from verification. No tracked file changed.

## Second competing merge retry — 2026-10-05

The merge gate passed (`ok`), but the push of `4c4680c38d8e88f2897a809db86c331b5c57b7aa` was rejected as non-fast-forward. Fetched target `d0187e139f8248e00233a5a1f8565612e4e16a9c`, including three IA/write-content/page-assembly TYPE fixes. Rebased without conflicts to `5a5000dd14201306b67f2e4abe8238aa7839aa54`. All 34 reviewed commits remain unchanged in [range-diff](implementation/evidence/merge4-range-diff.log). AKROGON_BASE is refreshed to the new target. Integration changed, so all required checks will repeat. No push succeeded.

Frozen dependency installation and all configured checks passed with exit 0 at `5a5000dd14201306b67f2e4abe8238aa7839aa54`. Selftest: 2206 pass / 0 fail / 17891 expectations, 157.15 seconds. Logs are retained as `implementation/evidence/merge4-{install,parity,contracts,test,test-changed,selftest}.log`. Full framework verification is running.

Full `bun run framework:verify` completed with terminal exit **0** at `5a5000dd14201306b67f2e4abe8238aa7839aa54`, integrated with target `d0187e139f8248e00233a5a1f8565612e4e16a9c`. Core completed in 1863.07 seconds. [Full log](implementation/evidence/merge4-framework-verify.log) ends with `FRAMEWORK_VERIFY_EXIT=0`. All configured checks and merge checks are green. No advisory commands are configured. Removed only the generated Python __pycache__ from verification. No tracked file changed.

Pre-push trailer gate passed (`ok`). `git push origin HEAD:main` succeeded with exit 0, fast-forwarding remote main from `d0187e139f8248e00233a5a1f8565612e4e16a9c` to `5a5000dd14201306b67f2e4abe8238aa7839aa54`. All completion-owner briefs were gathered before the completion invocation. Worktree is clean.

Completion invocation `akrogon phase technical-seo-audit-contradictions merged --slot B` returned exit 0 and printed `moved merged`. It did not print `issue complete` or `epic complete`, so no broadcast was invoked. The lifecycle command owns subsequent completion and cleanup.

# Position

Interview scan:
- scope — no material fuzz; the brief locks implementation to `seo-analysis` and defers the general pattern.
- decision triggers — no material fuzz; the owner must run after a successful crawl and before analysis dispatch.
- acceptance criteria — no material fuzz; the brief fixes the honest real-crawl, unfiltered-validation proof.
- non-goals — no material fuzz; no path reclassification, placeholder files, sibling-plan edits, broad auto-creation, or abort cleanup.
- risk/rollout posture — no material fuzz; creation is late and site-scoped, bounding residue to one empty directory.

### C1
Recommendation: Make `phases/whole-skill-crawl` the owning surface: after C2 verifies the downloaded crawl manifest and raw exports, it creates the one analysis directory for the returned `site_slug`. This is later and narrower than workspace bootstrap, which runs before a site is known and currently creates only workspace-level roots. (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:## Crawl Process`; `.claude/hooks/infrastructure/ensure-spec-exists.ts:ensureSpecExists`)

Evidence: The crawl command already returns the normalized slug from `result.manifest.site_slug`, while the blueprint places analysis immediately after crawl and names `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` as its output. (`integrations/seo-spider/commands/pull.ts:pull`; `.claude/workspaces/seo/blueprints/technical-seo-audit.md:### seo-analysis`)

Smallest safe change: Add one post-crawl preparation step to `whole-skill-crawl.md`; do not change `ensure-spec-exists.ts` or make the general `seo-spider pull` integration create a blueprint-specific directory.

Verify: A successful crawl leaves the site-scoped analysis directory present; a failed crawl never reaches the preparation step.

### C2
Recommendation: Back the crawl instruction with one skill-local executable, `scripts/prepare-analysis-directory.ts`, taking the normalized `site_slug` returned by the successful crawl and creating exactly `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site_slug>/` recursively. The crawl step should invoke it once after evidence verification rather than relying on prompt-authored shell path assembly.

Evidence: The host skill already places deterministic TypeScript under `test-audit-technical-seo/scripts/` and imports the SEO integration's shared slug/path primitives from there; the integration itself establishes the normalized slug at its external URL boundary. (`.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:RedirectInventoryDependencies`; `integrations/seo-spider/shared.ts:siteSlugFromUrl`)

Smallest safe change: Export a pure path-construction function for tests and keep the CLI single-purpose; use the repository root and fixed SEO workspace deliverables path, with no mode flags or cleanup branch.

Verify: A focused Bun test proves the exact destination, idempotent re-entry, and absence of files inside the newly created directory.

### C3
Recommendation: Record the owner and timing in the technical SEO blueprint's Crawl-to-Analysis handoff contract, without changing either analysis subroutine's required `deliverable_dir` type.

Evidence: Both analysis leaves require `deliverable_dir` as a pre-existing path and write their pack beneath it, while the current blueprint handoff lists only the crawl manifest and raw exports and assigns no creator to the directory. (`.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md:## Input`; `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md:## Input`; `.claude/workspaces/seo/blueprints/technical-seo-audit.md:### Crawl -> Analysis`)

Smallest safe change: Amend the crawl phase intent/handoff prose and the existing blocking phase-contract row so `whole-skill-crawl` is the named directory-establishment enforcement surface; preserve the phase order and subroutine list.

Verify: Blueprint contract verification recognizes the named live enforcement surface and reports no phase-contract drift.

### C4
Recommendation: Add a committed, provenance-recorded crawl output tree captured from a real SEO Spider run, then exercise the same canonical handoff construction and unfiltered `validateHandoffSchema` path used by shipped-phase admission after running the directory preparer against that crawl's `site_slug`.

Evidence: The existing shipped-blueprint test deliberately skips `seo-analysis` through `SIBLING_BLOCKED_PHASES`, and its generic `fixturePath` helper recursively fabricates required paths, so neither mechanism can prove this issue's honest-flow acceptance. (`.claude/hooks/tests/test-blueprint-output-declarations.ts:SIBLING_BLOCKED_PHASES`; `.claude/hooks/tests/test-blueprint-output-declarations.ts:fixturePath`)

Smallest safe change: Add one technical-SEO positive case using the committed real crawl tree, assert `findings.json` is absent before dispatch, remove only the `seo-analysis` sibling skip, and leave the generic all-blueprint harness unchanged outside the necessary positive path.

Verify: Run the focused blueprint-output-declarations test unfiltered; assert both analysis subroutines are carried, all required real prior-phase paths exist, `deliverable_dir` exists and is empty, `findings.json` is absent, and validation returns no errors.

### C5
Recommendation: Record the broader “first writer requires its output directory to pre-exist” pattern as a separate portable follow-up issue, with no generalized implementation in this issue.

Evidence: The brief explicitly limits code changes to `seo-analysis`, and the configured reference index has no existing framework-wide output-directory ownership primitive to reuse for this contract. (`.claude/docs/reference-index.md:## Hooks`; `issues/open/output-directory-preexistence/planning/plan.md:## Scope Of The Problem`)

Smallest safe change: Create only the follow-up report and reference this issue as the observed instance; do not alter other blueprints or validator policy.

Verify: The follow-up report names the generalized pattern while this issue's code diff remains confined to the technical SEO owner, its contract, fixture, and focused verification.

# Recommended Direction

Choose the crawl-phase owner with a skill-local executable (C1-C4), not workspace bootstrap. The crawl phase is the last producer that knows a real crawl succeeded and has the integration-normalized site slug; it can establish one empty destination immediately before the analysis handoff. Bootstrap cannot meet the late, site-scoped posture without learning blueprint- and run-specific policy that it does not currently own. Keep the generalized case in a follow-up only (C5).

# Risks

- A markdown-only `mkdir` instruction could drift from tests or be skipped; C2 makes the ownership step executable and directly testable.
- Creating the directory before crawl verification would leave residue on failed runs; C1 orders creation after the existing C2 evidence checks.
- Reusing the generic fixture generator would satisfy the validator by fabrication and reproduce the original blind spot; C4 requires captured real prior-phase evidence and asserts the output pack is absent.
- Calling the preparer from the general integration would create audit directories for unrelated `seo-spider pull` consumers; C1 keeps invocation in the blueprint-specific crawl phase.
- An empty directory is not Git-tracked, so verification must inspect runtime filesystem state rather than expect a committed destination directory.

# Simpler Alternative

The smallest textual patch is to add `mkdir -p` directly to `whole-skill-crawl.md`. Reject that as the final design: it names the right owner but leaves no reusable executable seam for the required honest-flow test. The next-smallest design—one single-purpose skill-local script plus one crawl-step invocation—adds little code while making the contract mechanically provable. Extending `ensure-spec-exists.ts` is not simpler in net terms because it would require bootstrap to discover the selected blueprint, phase, and site before those values naturally exist.

# Checklist

1. Ground the implementation.
   - [ ] Read `integrations/seo-spider/commands/pull.ts:pull` and `integrations/seo-spider/shared.ts:executeCrawlAndFetch` to preserve the returned normalized `site_slug`. Basis: C1, C2. Verify: implementation cites the live return shape and does not reimplement slug normalization.
   - [ ] Read `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:## Crawl Process` and `.claude/workspaces/seo/blueprints/technical-seo-audit.md:### Crawl -> Analysis` before editing. Basis: C1, C3. Verify: the new step follows successful crawl-output verification and precedes analysis dispatch.
   - [ ] Read `.claude/hooks/tests/test-blueprint-output-declarations.ts:dispatchHandoff` and `validatePhaseOutputPolicy`. Basis: C4. Verify: the positive case uses the canonical construction and validator rather than a parallel validator.

2. Add the narrow executable owner.
   - [ ] Add `.claude/skills/test-audit-technical-seo/scripts/prepare-analysis-directory.ts` as a single-purpose Bun CLI plus exported pure destination resolver; accept the crawl-returned normalized site slug and create only `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site_slug>/`. Basis: C2. Verify: focused test asserts the exact resolved path.
   - [ ] Keep repeat execution idempotent and create no placeholder, marker, `findings.json`, or remediation file. Basis: C2. Verify: invoke twice and assert the directory remains empty.
   - [ ] Do not edit `ensure-spec-exists.ts` or `integrations/seo-spider/commands/pull.ts`. Basis: C1. Verify: `git diff --name-only` excludes both files.

3. Wire and document ownership.
   - [ ] Update `whole-skill-crawl.md` to capture the successful pull result's slug, retain C2 crawl-evidence checks, then invoke the preparer as the final crawl closeout step. Basis: C1, C2. Verify: static contract test finds the invocation after the evidence checks.
   - [ ] Update `technical-seo-audit.md` so phase intent, Crawl-to-Analysis handoff, and the existing blocking contract identify `whole-skill-crawl` as the directory owner and state that creation occurs after crawl verification and before analysis dispatch. Basis: C3. Verify: blueprint phase-contract verification passes.
   - [ ] Preserve both analysis subroutines and their required unclassed `type: path` `deliverable_dir` declarations unchanged. Basis: C3. Verify: focused test resolves both leaves and requires `deliverable_dir` in `verified_inputs`.

4. Prove the honest dispatch path.
   - [ ] Commit one sanitized crawl output tree captured from an actual SEO Spider crawl, including `latest.json`, a complete `manifest.json`, and its declared raw exports; record capture provenance without inventing rows. Basis: C4. Verify: fixture manifest inventory resolves to every committed raw file needed by the test.
   - [ ] Extend `.claude/hooks/tests/test-blueprint-output-declarations.ts` or a focused sibling test to stage that captured tree, run the real directory preparer, construct the `seo-analysis` handoff through `dispatchHandoff`, and call unfiltered `validateHandoffSchema`. Basis: C4. Verify: the test asserts the exact two-subroutine selection, real manifest/raw paths, existing empty `deliverable_dir`, absent `findings.json`, and zero validation errors.
   - [ ] Remove only `seo/technical-seo-audit:seo-analysis` from `SIBLING_BLOCKED_PHASES` after the positive case passes. Basis: C4. Verify: the all-shipped-phase test admits `seo-analysis` with no skip.
   - [ ] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-blueprint-output-declarations.ts`, `bun run hooks:typecheck`, and `bun run hooks:verify`. Basis: C4. Verify: all commands exit 0.

5. Preserve scope and hand off the general observation.
   - [ ] Add a portable follow-up issue report for generalized output-directory ownership, referencing this issue as evidence and proposing no code here. Basis: C5. Verify: current implementation changes no sibling blueprint or framework-wide path validation.
   - [ ] Confirm no edits to the sibling issue's W1-W6 work or plans, no `path_class` reclassification, no validator weakening, and no abort-cleanup machinery. Basis: C1-C5. Verify: inspect `git --no-pager diff --name-only` and the final diff.

## Rebuttal Addendum

### Rebuttal Round 1

- **Agreement and amendment — a-C1, a-C2, a-C3, a-C4.** The peer independently confirms the crawl closeout as the latest site-aware owner, the existing `Crawl -> Analysis` list as the contract surface, and bootstrap/integration changes as wrongly coupled. I adopt the more contract-specific script name `prepare-audit-deliverable-dir.ts`, the existing `ensureDirExists` helper, and the explicit prohibition on declaring the empty directory as the crawl phase's `outputs.deliverable_dir`; these sharpen b-C1 through b-C3 without changing their direction. (`.claude/hooks/infrastructure/paths.ts:ensureDirExists`; `.claude/workspaces/seo/blueprints/technical-seo-audit.md:### Crawl -> Analysis`; `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md:outputs`)

- **Retained disagreement — a-C5.** A new standalone fixture runner plus a new package script is not the smallest proof and does not by itself remove the existing `seo-analysis` admission skip. The shipped-phase harness already owns canonical `dispatchHandoff`, unfiltered `validateHandoffSchema`, and `SIBLING_BLOCKED_PHASES`, and it already runs inside `hooks:selftest`; the focused real-crawl positive belongs there (or in a directly imported helper for that file), followed by removal of only the SEO skip. I retain b-C4 because that path proves acceptance criterion 3 on the exact blocked surface instead of adding a parallel registration lane. (`.claude/hooks/tests/test-blueprint-output-declarations.ts:dispatchHandoff`; `.claude/hooks/tests/test-blueprint-output-declarations.ts:SIBLING_BLOCKED_PHASES`; `package.json:hooks:selftest`)

- **Agreement and amendment — a-C6.** The honest-flow test must assert the destination is absent before invoking the real preparer, present and empty afterward, and `findings.json` absent before canonical validation. This is stricter than b-C4's prior postcondition-only wording and is adopted. (`.claude/hooks/tests/test-blueprint-output-declarations.ts:fixturePath`; `issues/open/output-directory-preexistence/planning/plan.md:## Acceptance Criteria`)

- **Agreement — a-C7.** The implementation synthesis should record the input/output vocabulary tension while preserving both analysis leaves' required path declarations. It is documentary evidence, not authority to broaden this fix or change output ownership. (`.claude/docs/llm-context.md:## Deliverables`; `.claude/workspaces/seo/blueprints/technical-seo-audit.md:### seo-analysis`)

Resulting amendment: b-C1 through b-C3 adopt the peer's naming, helper reuse, and no-crawl-output-declaration precision; b-C4 retains the existing shipped-phase harness as the proof owner, augmented with the peer's absent-before/present-after negative control. The two positions otherwise converge.

## Addendum Log

- 2026-08-11: Placeholder file created during portable seed import.
- 2026-08-11: Slot B recommended late, site-scoped creation by the crawl phase through a testable skill-local executable, with real-crawl canonical admission proof and the generalized pattern deferred.

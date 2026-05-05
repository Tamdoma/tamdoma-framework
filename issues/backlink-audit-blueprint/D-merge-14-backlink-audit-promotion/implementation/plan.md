# Implementation Plan — 14 backlink-audit-promotion

## Inherited Intent Snapshot

**Requested change.** Wire the four audit phases plus the post-review promotion dispatch end to end and ship the curated promotion path. Add `subroutines/finalize/promote-deliverable` (transactional nine-artifact promotion with explicit exclusions), populate the four audit phases with their canonical subroutine order, add the analysis and review phase orchestrators, register every new subroutine, and demonstrate the full pipeline with four smoke passes against the kit fixture.

**Execution outcome sought.** A maintainer (or, post-merge, a user with API credentials) can run `backlink-portfolio-audit` end to end. Setup → pull → analysis → review approves → promotion writes exactly the nine canonical artifacts to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` with all disavow files, raw artifacts, pass-2 notes, and `manifest.json` left at the run path. Smoke proof: clean pass succeeds; poison pass blocks promotion; unjustified pass renders caveat banners and still promotes; cumulative pass unions prior raw-run disavow correctly.

**Why this implementation matters now.** This is the final integration sub-issue. Every prior sub-issue produces components; [14] makes them work together. Without it, the blueprint is scaffold + components but no pipeline. Shipping wiring that names unresolved ids would create a false-complete blueprint — worse than scaffold. The execution gate is therefore tight: every wired subroutine id must resolve through SKILL.md and exist as a file on disk before [14] merges.

**Constraints and exclusions.**
- The three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`), `raw/toxic-links.csv`, both pass-2 notes, `manifest.json`, and the entire `raw/**/*` tree are NEVER promoted. Hard rule.
- Promotion is transactional: all nine canonical artifacts move or none do.
- The curated transaction lives entirely inside `finalize/promote-deliverable`. No framework-level shared promotion abstraction is broadened.
- `[14]` does not merge until `analysis/toxicity-tiering` (from [16]) and `analysis/ahrefs-spam-signals` (from [15]) exist as subroutine files AND resolve through SKILL.md AND all four smoke passes succeed. Drafting wiring that names them is allowed in working state; merging it is not.
- No new orchestrator primitive, shared promotion filter, manifest registry, or generalized artifact transaction framework is added.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror existing phase-orchestrator pattern; do not invent parallel dispatch. Reuse existing fixture verification scripts where possible; only write a new smoke driver if no existing script has reusable shape.

**Execution trigger.** User approved this synthesized brief; `[15]` and `[16]` have landed into `main`; `main` was merged into this worktree on 2026-05-05; `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals` now exist on disk and resolve through SKILL.md. The issue can advance `I-synth -> I-ready`; implementation begins from this plan.

## Status

- **Status:** C-fix repair complete; ready for re-check
- **Unblocked by:** `main` at `8d8a2b4` includes [15] and [16]. Verified on 2026-05-05: `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` and `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md` exist, and both ids resolve through `.claude/skills/test-audit-backlink-portfolio/SKILL.md`.
- **Approval state:** Synthesized brief approved by user on 2026-05-04. Upstream dependency gate lifted on 2026-05-05. Implementation and degraded self-QA completed on 2026-05-05; the issue root may advance `I-ready -> C-ready`.

## Implementation scope

In scope:

- New subroutine `subroutines/finalize/promote-deliverable.md` (eight-step transactional contract with rollback, nine-artifact allowlist, full exclusion list, scoped Step-8 unknown-fail).
- New phase orchestrators `subroutines/phases/whole-skill-analysis.md` and `subroutines/phases/whole-skill-review.md` mirroring the existing `whole-skill-setup.md` / `whole-skill-pull.md` pattern.
- New subroutine `subroutines/analysis/findings-consolidate.md` (consolidated `findings.json` producer with `schema_version` and `run_id`).
- Rewrite of `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` body (Phases, Handoffs, Constraints, Skill Gap Analysis sections) and frontmatter repair to add the separate post-review `backlink-promote` skill phase.
- Update of `.claude/skills/test-audit-backlink-portfolio/SKILL.md` Subroutines table and dispatch logic so `scope=analysis` and `scope=review` no longer scaffold-stop.
- Subroutine registration of the four new subroutines.
- Constraints enforcement audit (Workstream E) on [04]–[13] enforcers named by the thirteen-constraint block.
- Smoke-run automation (Workstream F) reusing existing fixture-script structure where possible; four passes (clean, poison, unjustified, cumulative) plus a diff-readiness check.
- Pre-merge `git --no-pager diff` hygiene gate.

Out of scope:

- Any change to framework-level shared promotion automation (`.claude/hooks/infrastructure/shared-promotion.ts` or equivalent).
- New abstractions beyond the four new subroutines named above.
- Implementation of `analysis/toxicity-tiering` ([16]) or `analysis/ahrefs-spam-signals` ([15]); those are upstream sub-issues. [14] consumes them; if they are missing, [14] blocks rather than papering over with local fallbacks.
- Modifications to `technical-seo-audit` or any unrelated skill.
- Live API runs (those happen post-merge with explicit user opt-in).
- Re-pull verification (separate run of the blueprint).

## Non-goals

- Do not promote `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, `raw/toxic-links.csv`, `pass-2-note-team.md`, `pass-2-note-client.md`, `manifest.json`, or anything under `raw/**/*`.
- Do not skip any of the four smoke passes; each catches a distinct regression class.
- Do not put the analysis subroutine order in the blueprint YAML `subroutines:` field; that field is a flat list and cannot express target-only vs target+competitors dispatch. The order lives in the phase-orchestrator file.
- Do not extend `report/render-team-report` to write `findings.json` as a side artifact; renderers render markdown, the consolidator writes structured data.
- Do not write a brand-new smoke driver if an existing fixture-verification script in `.claude/skills/test-audit-backlink-portfolio/scripts/` has reusable structure for end-to-end blueprint dispatch + promotion verification. Extend first; write new only when extension is materially worse.
- Do not advance [14] to `I-ready` or merge with unresolved subroutine ids in the wired phase order.
- Do not paper over gaps in [15] or [16] subroutines with local fallbacks inside [14]; if their contracts are unmet, [14] blocks until they ship.

## Deliverables

### Files created (4 new subroutines + optional smoke driver)

```
.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md
.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md
.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md
.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md
.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts        # only if extension of existing scripts is materially worse
```

### Files modified

```
.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md   # body sections rewritten; post-review promotion phase added
.claude/skills/test-audit-backlink-portfolio/SKILL.md           # Subroutines table + Process step 3 dispatch + Validation Checklist + required inputs
```

### Promotion subroutine — frontmatter

```yaml
---
name: "finalize/promote-deliverable"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "feature"
description: |
  Promote the curated nine-artifact analytical pack from a per-run folder to the
  site-slug-keyed canonical deliverables tree. Transactional: all nine artifacts move
  or none do. Disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json, and
  raw/**/* are explicitly excluded.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Per-run backlink audit manifest. Source of site_slug and run_root."
outputs_written:
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/report-team.md"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/report-client.md"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/findings.json"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/classification.csv"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/cluster.csv"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/competitor-benchmark.csv"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/diff.json"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/link-grades.json"
  - path: ".spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/toxic-links-summary.json"
outputs:
  - key: "promotion_summary"
    type: "object"
    description: "site_slug, target_path, artifact_count=9, verified_at timestamp."
---
```

### Promotion subroutine — outcome contract

The contract is expressed as outcome semantics. Implementation may choose any mechanism that satisfies them; the recommended Windows-safe mechanic is named below.

```yaml
contract:
  Step 1 (slug provenance): Read site_slug and run_root from manifest.json. Derive
          target = ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + site_slug + "/".
          HALT site-slug-mismatch if derivation does not equal manifest.site_slug.
  Step 2 (source completeness): Confirm all nine allowlisted artifacts exist at run_root.
          HALT missing-source-artifact on any miss; list the missing artifacts.
  Step 3 (stage): Stage the curated nine-artifact set into target/.staging/. Create target/
          if absent; create target/.staging/ fresh; HALT target-locked if .staging/ cannot be created.
  Step 4 (stage verify): Verify all nine landed at target/.staging/. HALT staging-incomplete
          on any miss; remove target/.staging/ before halting.
  Step 5 (snapshot + flip): Snapshot the prior canonical pack (whatever currently lives at
          target/, excluding .staging/) to target/.staging-prior/ via copy. Apply the flip in
          a same-volume operation strategy that works on Windows. On any failure mid-flip,
          restore from target/.staging-prior/ for already-flipped artifacts; HALT flip-failed.
          Recommended mechanic: per-artifact fs.renameSync of target/.staging/<artifact> →
          target/<artifact>, with .staging-prior/ as the rollback snapshot. Alternative
          mechanics are acceptable if they satisfy the snapshot/stage/flip/restore/no-mixed-state
          outcome contract.
  Step 6 (post-flip verify): Verify target now has exactly the nine allowlisted artifacts.
          HALT staging-incomplete (post-flip) on any miss; restore from .staging-prior/.
  Step 7 (exclusion grep): Verify target does NOT contain any explicitly excluded artifact
          (the three disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json).
          HALT excluded-artifact-leaked on any unexpected presence; restore from .staging-prior/.
  Step 8 (unknown-top-level-artifact hard-fail): Enumerate top-level files at run_root;
          subtract the nine allowlisted names; subtract the documented exclusions; subtract
          the raw/ subtree (wholesale excluded; not inspected for unknowns). Any remainder is
          an unknown. HALT unknown-top-level-artifact listing the remainder; restore from
          .staging-prior/. Future maintainers must declare every new top-level analytical
          artifact on either the allowlist or the exclusion list — silent inclusion or silent
          exclusion is impossible.
  Cleanup: On success, remove target/.staging/ and target/.staging-prior/. Write
          promotion_summary return value with site_slug, target, artifact_count=9, verified_at.

failure_modes:
  - missing-source-artifact     (block; no target mutation)
  - target-locked               (block; .staging/ creation failed)
  - staging-incomplete          (roll back staging; no target mutation)
  - flip-failed                 (roll back staging; restore target from .staging-prior/)
  - excluded-artifact-leaked    (hard-fail; target rolled back)
  - unknown-top-level-artifact  (hard-fail; target rolled back; declares the contract gap)
  - site-slug-mismatch          (block; manifest slug and target derivation must agree)

scope_discipline:
  The curated transaction lives entirely inside finalize/promote-deliverable. Existing
  shared promotion automation works at deliverable-root granularity; this issue does NOT
  broaden that surface.
```

### Phase wiring (canonical order; documented in blueprint, executed by phase orchestrators)

```yaml
backlink-preflight:
  checkpoint: true
  orchestrator: phases/whole-skill-setup    # already exists; live order verified
  order:
    - prep/input-source-select
    - prep/target-resolution                # writes site_slug, target_site_tokens, toxicity_window_days
    - prep/ahrefs-credentials-doctor        # API mode only; CSV mode skips
    - prep/csv-ingest-doctor                # CSV mode only; API mode skips
    - prep/justification-gate               # warn-and-record; never blocks

backlink-pull:
  checkpoint: false
  orchestrator: phases/whole-skill-pull     # already exists; verify order matches brief
  order (API mode):
    - data/ahrefs-anchors-pull
    - data/ahrefs-referring-domains-pull
    - data/ahrefs-backlinks-pull            # third API pull from [15]
    - data/csv-normalise (target)
    - analysis/anchor-classification (target)
    - analysis/anchor-cluster-keywords (target)
    - analysis/competitor-discovery
    - data/ahrefs-competitor-pull
    - data/csv-normalise (full envelope)
  order (CSV mode):
    - data/csv-normalise

backlink-analysis:
  checkpoint: false
  orchestrator: phases/whole-skill-analysis  # NEW — created by [14]
  order:
    - analysis/anchor-classification (target reused from pull; competitors fresh)
    - analysis/anchor-cluster-keywords (target reused from pull; competitors fresh)
    - analysis/toxicity-tiering              # TARGET-ONLY; from [16]
    - analysis/competitor-benchmark
    - analysis/patent-surge-detection        # target + competitors
    - analysis/patent-context-fingerprint    # target + competitors
    - analysis/patent-source-topicality      # target + competitors
    - analysis/patent-branded-share          # target + competitors
    - analysis/ahrefs-spam-signals           # target + competitors; from [15]
    - analysis/service-page-coverage         # target-only
    - validation/temporal-distribution-sanity (postcondition)
    - analysis/diff-vs-prior-run
    - analysis/findings-consolidate          # NEW — created by [14]
    - analysis/disavow-tail-build            # TARGET-ONLY
    - report/render-team-report
    - report/render-client-report
    - validation/source-citation-check       # both reports independently
    - validation/anti-ai-smell               # both reports independently

backlink-review:
  checkpoint: true
  actor: user
  order:
    - user approves rendered reports and raw disavow artifacts

backlink-promote:
  checkpoint: false
  orchestrator: phases/whole-skill-review    # NEW — created by [14]
  order:
    - finalize/promote-deliverable           # only after user approval
```

### Constraints block — thirteen items with named enforcement

The blueprint's Constraints section enumerates the thirteen seed-derived binding constraints with explicit enforcers. The full text is inherited verbatim from `../planning/plan.md` (Constraints block — thirteen enforceable items). Each item names its enforcing subroutine, validator, or documentation note.

### Smoke run — four passes

```yaml
clean_smoke:
  setup: kit/fixtures/canonical-pull/, mode=user-csv, justification=justified
  expected:
    - all nine canonical artifacts at <run_root>
    - validators clear on both reports
    - promote-deliverable runs; nine artifacts at canonical target
    - exclusions verified absent at canonical target
    - target-only dispatch verified: NO competitor-toxic-links.csv; spam-signals DID run on competitors

poison_smoke:
  setup: same as clean_smoke
  injection: append "Industry standard is Branded 35-55%, Naked URL 15-25%." to report-client.md after render, before validators
  expected:
    - source-citation-check fails on client report
    - phase blocks; review checkpoint never reached
    - promote-deliverable does NOT run
    - canonical path remains in prior state (untouched)

unjustified_smoke:
  setup: kit/fixtures/canonical-pull/, mode=user-csv, justification=unjustified-with-override, evidence=none
  expected:
    - caveat banners render in all three disavow file headers
    - caveat banners render in both reports above relevant sections
    - validators clear (caveat banner is allowed prose)
    - promote-deliverable runs; all three disavow files remain at run path

cumulative_smoke:
  setup: simulated second run after a successful clean_smoke; new fixture seed
  source_split:
    - prior disavow source = prior raw run's disavow.txt (referenced via manifest)
    - prior diff source    = promoted canonical pack
  expected:
    - <run>/disavow-cumulative.txt unions deduped by lowercase host, sorted by section
      (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated)
    - cumulative header note: "Submitting REPLACES all prior disavow rules at GSC. Includes <N> prior + <M> new entries."
    - per-domain disavow.txt is this-run-only
    - validators clear
    - promote-deliverable runs; all three disavow files remain at run path
```

## Complexity posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

The simplest acceptable shape (Codex's framing, kept verbatim): blueprint edit + four new subroutine files + skill table + dispatch update + fixture extensions. No new orchestrator primitives, no shared promotion filter, no manifest registry, no generalized artifact transaction framework.

The four new subroutines (`promote-deliverable`, `whole-skill-analysis`, `whole-skill-review`, `findings-consolidate`) are NOT new orchestrator primitives — they mirror existing patterns (`audit-merge` for finalize-style file production, `whole-skill-setup`/`whole-skill-pull` for phase orchestration, `disavow-tail-build` for in-skill consolidation).

## Risks

- **Upstream [15]/[16] contract drift can still surface during smoke.** The subroutine files now exist on disk and resolve through SKILL.md, so the planning blocker is lifted. The remaining risk is behavioral drift between the [15]/[16] implementations and the phase wiring expected here. Mitigation: Workstream D still verifies every wired id; Workstream F still requires all four smoke passes plus diff-readiness before `C-ready`.

- **Atomic flip on Windows is not POSIX directory swap.** A power loss or process kill mid-flip leaves target/ in a mixed state. Mitigation: snapshot the prior canonical pack to `target/.staging-prior/` BEFORE the first per-artifact rename; restore from snapshot on any rename failure; on success delete both `.staging/` and `.staging-prior/`. Recommended mechanic: per-artifact `fs.renameSync` (Node/Bun semantics, well-defined on same-volume same-filesystem replace-existing). Alternative mechanics are acceptable if they satisfy the snapshot/stage/flip/restore/no-mixed-state outcome contract.

- **Constraint 10 cross-subroutine enforcement may not be wired today.** The caveat banner (when `disavow_justification.status != "justified"`) spans `analysis/disavow-tail-build`, `report/render-team-report`, and `report/render-client-report`. Workstream E opens each of those files and verifies the banner emission is implemented. If any of the three lacks the implementation, scope discipline applies: fix it inside `[14]` if the gap belongs to an [04]–[13] enforcer; defer to upstream sub-issue if the gap belongs to [15] or [16]. Do not add a local fallback inside `[14]` to paper over an upstream gap.

- **`whole-skill-pull.md` already runs `anchor-classification` and `anchor-cluster-keywords` on the target during pull.** The brief lists them in analysis too. The analysis-phase orchestrator iterates target + competitors; for target, it reads the cached pull-phase result and skips re-execution; for competitors, it executes fresh. Documented in `whole-skill-analysis.md` procedure.

- **`whole-skill-pull.md` order may not yet include `data/ahrefs-backlinks-pull`.** Verified — current `whole-skill-pull.md` step 3 includes it. No change needed, but the blueprint's pull-phase documentation must match.

- **`meta-update-skill-subroutines` may not be installed or may not preserve formatting.** Mitigation: try the meta skill first; on failure or absence, hand-edit SKILL.md following the existing table convention. Either way, registration is mechanical, not load-bearing.

- **Smoke fixture toxic-links seed may be too thin to exercise tier-3.** Mitigation: review `kit/fixtures/canonical-pull/` toxic-links seed before smoke; if thin, augment the fixture with a known-toxic synthetic row so all three disavow files have non-empty content during smoke and constraint 6 is verified non-vacuously.

- **Schema-version drift between `findings.json` and `diff.json`.** [10]'s diff requires `schema_version` pinning on findings.json. Mitigation: `analysis/findings-consolidate` MUST write `schema_version` and `run_id` (read from manifest) into findings.json. The diff already enforces this on read; the producer mirrors it on write.

- **Caveat-banner content may trip `validation/source-citation-check` regex.** Mitigation: pass 3 (unjustified) explicitly verifies "validators clear with caveat banner". On first failure during Workstream F, audit the validator's regex and either narrow it OR add the caveat banner content to the validator's allowlist.

- **Site-slug-mismatch HALT on legitimate slug rename.** A user renaming a site_slug across runs leaves the new run's manifest carrying the new slug while the canonical pack at the old slug exists. This is correct behavior — `site-slug-mismatch` HALTs the new run; the user keeps the old slug or moves the canonical pack manually. Documented in `promote-deliverable.md` HALT explanations.

- **CSV mode and `analysis/ahrefs-spam-signals` input.** [15]'s grader needs per-link backlinks. CSV mode lacks `raw/backlinks.csv` unless the analyst's CSV bundle includes it. Mitigation: not [14]'s concern. The analysis-phase orchestrator dispatches `ahrefs-spam-signals` in both modes; [15]'s subroutine implementation decides what to do in CSV mode (graceful degradation vs HALT). Flagged for [15].

- **Smoke pass-3 caveat regex on validators.** Already covered above; restated for explicitness.

- **`findings-consolidate` scope creep.** A consolidator that grows into a "rewrite findings" subroutine is a risk. Mitigation: the subroutine's contract is narrow — collect already-produced detector, diff, coverage, link-grade, and toxic-tier outputs; write `<run_root>/findings.json` with `schema_version` and `run_id`. No transformation, normalization, or filtering. Documented in the subroutine's Procedure section.

## Ordered execution structure

The execution is six workstreams (A–F). Workstream B subdivides cleanly into B1 (phase orchestrators), B2 (findings-consolidate), and B3 (SKILL.md dispatch). Workstreams A through E land code; Workstream F runs smoke + diff readiness AND is gated on [15]/[16] resolution.

```yaml
stage_pre_0_synthesis_approval:
  - User approves this synthesized brief.
  - Upstream gate lifted on 2026-05-05: [15] and [16] resolve on disk and through SKILL.md.
  - Advance issue root from I-synth to I-ready, then run Workstreams A-F.

stage_A_promotion_subroutine:                          # Workstream A
  - Create .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/ folder.
  - Write subroutines/finalize/promote-deliverable.md with frontmatter (above) and the
    eight-step outcome contract (above) verbatim.
  - HALT conditions enumerate all seven failure modes.
  - Recommended mechanic: per-artifact fs.renameSync with .staging-prior/ snapshot.
  - Verification checklist mirrors the eight steps as separate post-conditions.
  - Document slug-mismatch HALT explanation including legitimate-rename guidance.

stage_B1_phase_orchestrators:                          # Workstream B1
  - Write subroutines/phases/whole-skill-analysis.md mirroring whole-skill-pull.md shape.
    Procedure dispatches the analysis order block above. Annotates target-only vs
    target+competitors per leaf. Caches target-side classify+cluster results from pull
    phase to avoid redundant re-execution.
  - Write subroutines/phases/whole-skill-review.md mirroring whole-skill-pull.md shape.
    Procedure: read manifest → confirm review-checkpoint approval is recorded → dispatch
    finalize/promote-deliverable inline with manifest_path → write log → return DONE.
  - HALT conditions in whole-skill-analysis.md: MISSING_INPUT, LEAF_HALT, validator-failure
    pass-throughs.
  - HALT conditions in whole-skill-review.md: MISSING_INPUT, REVIEW_NOT_APPROVED, LEAF_HALT.

stage_B2_findings_consolidate:                         # Workstream B2
  - Write subroutines/analysis/findings-consolidate.md.
  - Inputs: PatentFinding[] arrays (4), LinkGradeFinding[] (from [15]), ToxicLinkSummary
    (from [16]), RunDiff (from [10]), CoverageFinding[], ClassifiedAnchorSummaryRow[],
    manifest_path.
  - Output: <run_root>/findings.json with schema_version, run_id from manifest, per-detector
    keys, and consolidated finding entries.
  - Contract is narrow: collect already-produced outputs, write JSON. No transformation.
  - Slot in whole-skill-analysis.md between analysis/diff-vs-prior-run and
    analysis/disavow-tail-build.
  - Verification asserts schema_version and run_id present in output.

stage_B3_skill_dispatch:                               # Workstream B3
  - Update SKILL.md Subroutines table: add four rows (finalize/promote-deliverable,
    phases/whole-skill-analysis, phases/whole-skill-review, analysis/findings-consolidate).
    Use existing table column shape: id, purpose, use when, multi-fit, key inputs, key outputs.
  - Update Process step 3: add "If scope == analysis, read subroutines/phases/whole-skill-analysis.md
    and execute it inline" and "If scope == review, read subroutines/phases/whole-skill-review.md
    and execute it inline". Remove the scaffold-stop branches for analysis and review.
  - Update Validation Checklist: replace analysis/review scaffold-stop entries with phase-orchestrator
    dispatch entries.
  - Required inputs: add manifest_path required when scope == analysis or scope == review.

stage_C_blueprint_rewrite:                             # Workstream C
  - Rewrite backlink-portfolio-audit.md body sections (Phases, Handoffs, Constraints,
    Skill Gap Analysis) and add the separate post-review backlink-promote phase in frontmatter.
  - Phases section documents the canonical audit-phase order block above with annotations
    (API-only / CSV-only / target-only / target+competitors). Each phase cites its
    orchestrator file as source of truth.
  - Handoffs section enumerates the audit handoff contract block plus review-to-promotion.
  - Constraints section lists the thirteen items with named enforcers (verbatim from
    planning/plan.md Constraints block).
  - Skill Gap Analysis confirms every named subroutine resolves; flags pending [15]/[16]
    dependencies if not yet merged at landing time.

stage_D_registration:                                  # Workstream D
  - Run meta-update-skill-subroutines for the four new subroutines, OR hand-edit SKILL.md
    if the meta skill is unavailable.
  - Verify SKILL.md table renders correctly (formatting preserved, columns aligned).
  - Confirm every subroutine name in whole-skill-analysis.md and whole-skill-review.md
    resolves through SKILL.md. Hard requirement, no exceptions: if analysis/toxicity-tiering
    or analysis/ahrefs-spam-signals do not resolve at registration time, [14] does NOT
    advance from I-synth to I-ready.

stage_E_constraints_enforcement_audit:                 # Workstream E
  - For each of the thirteen constraints, open the named enforcer file and confirm the
    rule is implemented (not just documented).
  - Specifically verify (per-constraint, with named files):
      C1:  prep/ahrefs-credentials-doctor enforces competitor-aware quota threshold.
      C2:  validation/source-citation-check has the negative-rule pass for percentage-target prescriptions.
      C4:  analysis/anchor-classification enforces five-bucket contract (Spam separate).
      C5:  analysis/diff-vs-prior-run reads only from canonical-pack path.
      C6:  finalize/promote-deliverable Step 7 + Step 8 (verified by Workstream A).
      C7:  validation/source-citation-check + validation/anti-ai-smell run independently on both reports.
      C9:  prep/target-resolution HALTs on empty target_site_tokens.
      C10: prep/justification-gate records status; analysis/disavow-tail-build emits caveat
           banner header when status != "justified"; report/render-team-report and
           report/render-client-report emit caveat banner above the relevant section.
      C11: analysis/disavow-tail-build cumulative file header includes GSC-replace warning.
      C12: report renderers display Tier 0/1/2/3, severity, and grade with explicit labels.
      C13: prep/target-resolution defaults toxicity_window_days to 90 and accepts manifest override.
  - Scope discipline: a gap in [04]–[13] enforcer is [14]'s to fix. A gap in [15]/[16]
    subroutine is NOT [14]'s to paper over with a local fallback; defer to the upstream
    sub-issue and record the dependency.
  - Constraints 3 and 8 are documentation-only enforcement (kit content review and manual
    kit-refresh cadence); audit confirms documentation exists, not code.

stage_F_smoke_and_diff_readiness:                      # Workstream F (gated on [15]/[16])
  - Audit existing fixture-verification scripts under
    .claude/skills/test-audit-backlink-portfolio/scripts/ first. Identify reusable shape
    for end-to-end blueprint dispatch + promotion verification (runner conventions,
    assertion patterns, fixture loading helpers).
  - Decision point: if existing scripts have reusable structure, extend them. If not,
    write scripts/smoke-promotion.ts as a new Bun-driven harness. Justify the decision in
    the addendum log.
  - Implement four passes per the smoke YAML above:
      Pass 1 (clean): full pipeline, validators clear, promotion runs, nine artifacts at
                      target, exclusions absent, target-only dispatch verified.
      Pass 2 (poison): inject "Branded 35-55%" line, source-citation-check fails, no promotion,
                       canonical path untouched.
      Pass 3 (unjustified): caveat banners in 3 disavow file headers + both reports;
                            validators clear; promotion runs; disavow files remain at run path.
      Pass 4 (cumulative): prior raw run's disavow.txt is the cumulative source; canonical pack
                           is the diff source; cumulative file unions deduped by lowercase host,
                           sorted by section (tier-3 → tier-1 → tier-2 → ss-critical →
                           topicality-corroborated).
  - Diff readiness: after clean smoke promotion, simulate a second run reading the just-promoted
    canonical pack as prior pack input to analysis/diff-vs-prior-run. Expect populated RunDiff
    with deltas including link-grades.json and toxic-links-summary.json.
  - Script (or extended harness) returns nonzero on any pass failure with descriptive message.

stage_G_pre_merge_hygiene:                             # Pre-merge gate
  - Run git --no-pager diff and verify only intended issue/planning artifacts changed.
    Permitted: blueprint, SKILL.md, four new subroutine files, smoke harness (if new),
    issue-folder updates.
  - Anything outside that list is scope creep; remove or justify.
```

## Review Addendum

- Last review date: 2026-05-05 (Claude confirmation pass after Codex C-fix repair + Codex self-confirmation)
- Checked by agent: Codex (C-fix repair + first clean re-check) + Claude (independent confirmation re-check)
- Checker LLM: Codex based on GPT-5 (initial review + repair self-confirmation); Claude Opus 4.7 1M (independent confirmation)
- Addendum authored by: Claude (this confirmation pass refreshed Codex's clean addendum)
- Issue state: D-merge-14-backlink-audit-promotion
- Summary: Independent re-check confirms all four prior C-fix findings are repaired on disk. Blueprint frontmatter splits the manual `backlink-review` checkpoint from a reachable `backlink-promote` named-skill `scope=review` phase that the runtime user-phase-gate does not block. `findings-consolidate.md` pins numeric `schema_version: 1` at lines 84 and 102. Blueprint and `phases/whole-skill-analysis.md` use the plan's `surge → context → topicality → branded` patent-detector order and slot `analysis/findings-consolidate` between `analysis/diff-vs-prior-run` and `analysis/disavow-tail-build`. `scripts/smoke-promotion.ts` drives from `kit/fixtures/canonical-pull/`, invokes `verify-validation-fixtures.py`, gates the poison pass on the source-citation-check FOLKLORE_PERCENTAGE fixture, asserts cumulative lowercase-host dedupe and section order, and proves promoted-pack diff readiness via `assertDiffReadyPack` (`schema_version === 1`, populated `link-grades.json`, non-empty `toxic-links-summary.total_in_window`, and `diff.json` present).

### Fix Checklist

- [x] No required fixes from this check.
  - [x] Independently confirmed `backlink-review` remains a manual/user checkpoint and `backlink-promote` is a reachable named-skill `scope=review` phase the user-phase-gate does not block.
  - [x] Independently confirmed `analysis/findings-consolidate` uses numeric `schema_version: 1` at the TS interface and the procedure step.
  - [x] Independently confirmed blueprint Canonical analysis order steps 5–8 and `phases/whole-skill-analysis.md` steps 7–10 use `surge → context → topicality → branded`, and that `analysis/findings-consolidate` sits between `analysis/diff-vs-prior-run` and `analysis/disavow-tail-build` in both files.
  - [x] Independently confirmed `scripts/smoke-promotion.ts` is fixture-backed, validation-aware, and includes a diff-readiness assertion against the promoted canonical pack.

## Regression checklist
Workstream-grouped regression checklist used during execution AND after any future change to the affected files. Each item is a structural test, not a unit test.

**Workstream A — Promotion subroutine regression items.**
- [x] `subroutines/finalize/promote-deliverable.md` exists and parses as valid frontmatter + body.
- [x] Frontmatter declares `manifest_path` as the sole required input.
- [x] `outputs_written` enumerates exactly the nine canonical-target paths in the declared order.
- [x] `outputs.promotion_summary` declared with site_slug, target_path, artifact_count=9, verified_at fields.
- [x] Procedure section enumerates Step 1 through Step 8 plus Step 9 cleanup.
- [x] HALT conditions enumerate all seven failure modes (missing-source-artifact, target-locked, staging-incomplete, flip-failed, excluded-artifact-leaked, unknown-top-level-artifact, site-slug-mismatch).
- [x] Outcome contract for atomic flip references the snapshot/stage/flip/restore/no-mixed-state requirement; recommended mechanic (per-artifact fs.renameSync + .staging-prior/) is named.
- [x] Step 7 grep covers all five exclusion categories (3 disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json).
- [x] Step 8 enumerates top-level files, subtracts allowlist + exclusions + raw/ subtree, hard-fails on remainder.
- [x] Verification checklist covers all eight steps as post-conditions.

**Workstream B1 — Phase orchestrator regression items.**
- [x] `subroutines/phases/whole-skill-analysis.md` and `subroutines/phases/whole-skill-review.md` exist and parse.
- [x] Frontmatter mirrors `whole-skill-pull.md` shape (handoff + manifest_path required inputs).
- [x] Analysis procedure dispatches all leaves in canonical order with target-only vs target+competitors annotations.
- [x] Analysis procedure caches target-side classify+cluster results from pull phase to avoid redundant re-execution.
- [x] Analysis HALT conditions: MISSING_INPUT, LEAF_HALT, validator-failure pass-throughs.
- [x] Review procedure: read manifest → confirm checkpoint approval → dispatch promote-deliverable → log → return DONE.
- [x] Review HALT conditions include REVIEW_NOT_APPROVED.

**Workstream B2 — Findings consolidator regression items.**
- [x] `subroutines/analysis/findings-consolidate.md` exists and parses.
- [x] Inputs include all four PatentFinding[] arrays, LinkGradeFinding[], ToxicLinkSummary, RunDiff, CoverageFinding[], ClassifiedAnchorSummaryRow[], manifest_path.
- [x] Output `<run_root>/findings.json` includes `schema_version` and `run_id` (read from manifest).
- [x] Procedure section explicitly forbids transformation/normalization/filtering — narrow consolidator only.

**Workstream B3 — SKILL.md dispatch regression items.**
- [x] Subroutines table includes four new rows (finalize/promote-deliverable, phases/whole-skill-analysis, phases/whole-skill-review, analysis/findings-consolidate) with the existing column shape.
- [x] Process step 3 dispatches scope=analysis to phases/whole-skill-analysis and scope=review to phases/whole-skill-review.
- [x] Scaffold-stop branches removed for analysis and review.
- [x] Validation Checklist updated.
- [x] Required inputs include `manifest_path` when scope is analysis or review.

**Workstream C — Blueprint regression items.**
- [x] `backlink-portfolio-audit.md` body Phase Intent section documents the four audit phases plus post-review promotion dispatch.
- [x] Each phase entry annotates API-only / CSV-only / target-only / target+competitors.
- [x] Handoffs section enumerates the audit handoff contracts plus review-to-promotion contract.
- [x] Constraints section lists thirteen items with named enforcers.
- [x] Skill Gap Analysis confirms every named subroutine resolves; flags pending [15]/[16] dependencies if not yet merged.
- [x] YAML frontmatter keeps `backlink-review` manual/user and adds a separate `backlink-promote` named-skill phase for reachable post-approval promotion.

**Workstream D — Registration regression items.**
- [x] SKILL.md table renders correctly (no formatting drift, columns aligned).
- [x] Every subroutine name in whole-skill-analysis.md and whole-skill-review.md resolves through SKILL.md.
- [x] No registration of `[15]`/`[16]` subroutines from inside `[14]` (those are upstream).

**Workstream E — Constraints audit regression items.**
- [x] All thirteen constraint enforcers verified (per-constraint list above).
- [x] Constraint 10 cross-subroutine enforcement verified across `disavow-tail-build`, `render-team-report`, and `render-client-report`.
- [x] No "named but not enforced" gaps remain in `[14]`'s scope.
- [x] Any [15]/[16] gaps deferred to upstream sub-issues with explicit cross-references.

**Workstream F — Smoke + diff readiness regression items.**
- [x] Existing fixture-verification scripts audited; reuse vs new harness decision recorded with justification.
- [x] All four smoke passes execute and pass.
- [x] Diff readiness check proves the promoted pack includes `findings.json` with schema_version `1`, `diff.json`, `link-grades.json`, and `toxic-links-summary.json`.
- [x] Smoke harness exit code: 0 on all passes, nonzero on first failure with descriptive message.

**Pre-merge hygiene gates.**
- [x] `git --no-pager diff` shows only blueprint, SKILL.md, four new subroutine files, smoke harness (if new), and issue-folder updates.
- [x] Anything outside that allowlist is removed or justified.
- [x] Code-land verification: every wired subroutine id resolves through SKILL.md AND has a subroutine file on disk. No exceptions for `[15]`/`[16]`.
- [x] Smoke-verify gate: all four smoke passes succeed (this is the same item as above; restated as a merge gate).

## Rollout notes

Rollout is filesystem-only — no migrations, no config changes, no dependency installs. The new subroutines and the rewritten blueprint take effect on the next dispatch through `test-audit-backlink-portfolio`.

Sequence within `[14]`'s execution:

1. Confirm `[15]` and `[16]` still exist on disk and resolve through SKILL.md before implementation edits begin.
2. Workstream A first (promotion subroutine standalone, no upstream dependency).
3. Workstream B (B1 + B2 + B3 in any order — they are interdependent only at registration time).
4. Workstream C (blueprint rewrite; depends on Workstreams A and B for subroutine names).
5. Workstream D (registration; depends on Workstreams A, B, C).
6. Workstream E (constraints audit; can run in parallel with A–D since it inspects existing files).
7. Workstream F (smoke + diff readiness; runs after Workstreams A–E land).
8. Pre-merge hygiene gate (`git diff` review).

If `[15]` or `[16]` ship out-of-order or with contract drift, the smoke run will catch it. The merge gate is hard: no advance to `C-ready` until smoke passes. Document any contract drift discovered during smoke as an addendum AND a back-edit to the relevant upstream sub-issue.

Post-merge:

- The next blueprint dispatch (a real audit run, not smoke) verifies the live pipeline. The user opts in for a named target with API credentials.
- The first live run is also the first user-facing exercise of the curated promotion. Monitor for atomic-flip failures, unknown-file hard-fails, and constraint-banner regressions.
- A second run on the same target is the first real exercise of `analysis/diff-vs-prior-run` against the canonical pack. The diff should populate; on failure, audit `findings-consolidate`'s `schema_version`/`run_id` output first.

## Done means

`[14]` is shippable when:

1. `subroutines/finalize/promote-deliverable.md` exists, registered, implements the eight-step transactional contract with site-slug-from-manifest provenance, Step-7 exclusion grep, scoped Step-8 unknown-fail, and snapshot-based rollback.
2. `subroutines/phases/whole-skill-analysis.md` and `subroutines/phases/whole-skill-review.md` exist, registered, mirror the existing `whole-skill-setup.md` / `whole-skill-pull.md` shape.
3. `subroutines/analysis/findings-consolidate.md` exists, registered, writes `<run_root>/findings.json` with `schema_version` and `run_id`.
4. `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` body documents the four audit phases, post-review promotion dispatch, handoff contracts, and the thirteen-item constraints block with named enforcement.
5. `.claude/skills/test-audit-backlink-portfolio/SKILL.md` Subroutines table includes all four new rows; Process step 3 dispatches scope=analysis and scope=review through their phase orchestrators; Validation Checklist updated; required inputs updated.
6. `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals` exist on disk and resolve through SKILL.md.
7. Workstream E constraints audit complete; no "named but not enforced" gaps remain in `[14]`'s scope.
8. All four smoke passes succeed against `kit/fixtures/canonical-pull/`; diff-readiness check proves the promoted canonical pack includes `findings.json` with schema_version `1`, `diff.json`, `link-grades.json`, and `toxic-links-summary.json`.
9. `git --no-pager diff` shows only the allowlisted modified/new files.
10. Issue root advances `C-fix -> C-ready` after repair execution; review phase produces a clean run.

## Addendum log

- 2026-05-05: Claude independent confirmation re-check after Codex's C-fix repair pass and Codex's self-confirmation. Verified each prior finding directly on disk: blueprint frontmatter shows `backlink-review` (skill: manual, actor: user) followed by a separate `backlink-promote` (skill: test-audit-backlink-portfolio, scope: review, no `actor: user`) — `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts` only blocks Skill spawns when the current phase has `actor: user`, so `backlink-promote` reaches `phases/whole-skill-review`; `findings-consolidate.md:84` declares `schema_version: 1` (numeric) and the procedure at line 102 mirrors it; `phases/whole-skill-analysis.md` steps 7–10 are `surge → context → topicality → branded` and steps 14–15–16 are `diff → findings-consolidate → disavow-tail-build`; blueprint Canonical analysis order matches at steps 5–8 / 12–13–14; `scripts/smoke-promotion.ts` uses `kit/fixtures/canonical-pull/` as source, runs `verify-validation-fixtures.py` for source-citation-check, gates the poison pass via the FOLKLORE_PERCENTAGE fixture verdict (`promoteAfterValidation` returns `blocked-by-source-citation-check` and the canonical target snapshot is unchanged), builds cumulative content with lowercase-host dedupe and the canonical section order (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated), and `assertDiffReadyPack` enforces `schema_version === 1`, populated `link-grades.json`, non-empty `toxic-links-summary.total_in_window`, and presence of `diff.json` plus the rest of the nine-artifact allowlist. Issue confirmed at `D-merge-14-backlink-audit-promotion`; Codex's pre-rename to D-merge stands.
- 2026-05-05: Codex clean review pass using Codex based on GPT-5, exact model id not exposed in session. Re-checked the C-fix repairs against the implementation plan, active Review Addendum requirements, staged repo diff, blueprint actor resolution, and verification commands. No remaining findings; issue advanced to `D-merge-14-backlink-audit-promotion`.
- 2026-05-05: Codex C-fix repair pass completed after Claude re-check. Added `backlink-promote` as a separate `test-audit-backlink-portfolio` `scope=review` phase after the manual `backlink-review` checkpoint, fixed `analysis/findings-consolidate` to numeric `schema_version: 1`, restored canonical analysis order to `surge -> context -> topicality -> branded`, moved `analysis/findings-consolidate` before `analysis/disavow-tail-build`, and rewrote `scripts/smoke-promotion.ts` to drive from `kit/fixtures/canonical-pull/`, invoke validation fixture verification, block poison promotion on `validation/source-citation-check`, assert target-only competitor exclusions from fixture raw paths, assert cumulative lowercase dedupe/section order, and prove promoted `link-grades.json` plus `toxic-links-summary.json` diff-readiness. Verification passed: `bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`; `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`; `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`; `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`; `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`; `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py`; `python .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py`; `bun .claude/hooks/scripts/scan-skill-shape.ts`. Mandatory spawned QA reviewer pass was replaced by degraded self-QA because this session's delegation rules require explicit user authorization for subagents.
- 2026-05-05: Claude re-check pass after Codex's initial review. Independently re-verified all four findings: blueprint frontmatter still declares `skill: manual` + `actor: user` for `backlink-review` (`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts` confirms this blocks Skill spawns at runtime); `findings-consolidate.md` lines 84 and 102 still pin string `schema_version: "1.0.0"` while `libraries/run-diff-contract.md` and the eight `kit/fixtures/diff-vs-prior-run/*` fixtures use numeric `1` (`scripts/verify-diff-fixture.py` reads it numerically); `phases/whole-skill-analysis.md` steps 7–10 and blueprint analysis steps 5–8 still order the patent detectors as `branded → context → surge → topicality`, and `analysis/findings-consolidate` is still placed after `analysis/disavow-tail-build` in both files; `scripts/smoke-promotion.ts` still inlines a TS reimplementation of the promote contract, never invokes `validation/source-citation-check`, never calls `promote()` in the poison pass, never asserts cumulative dedupe-by-lowercase-host or section ordering, and includes no diff-readiness check. Issue stays in `C-fix-14-backlink-audit-promotion`.
- 2026-05-05: Codex review pass recorded using Codex based on GPT-5, exact model id not exposed in session. Review found four required fixes: review approval cannot dispatch promotion from the current manual/user phase shape; `findings-consolidate` uses string schema version instead of numeric `1`; implemented analysis order diverges from the plan; smoke harness does not exercise the promised fixture, validators, or diff-readiness contract. Issue state changed to `C-fix-14-backlink-audit-promotion`.
- 2026-05-05: Implementation completed. Added the four [14] subroutine contracts, wired analysis/review dispatch in SKILL.md, rewrote the backlink portfolio blueprint body, added the promotion smoke harness, and normalized `verify-diff-fixture.py` line-ending comparison for Windows-safe verification. All listed verification commands in the Review addendum passed. Mandatory spawned QA reviewer pass was replaced by degraded self-QA because this session's delegation rules require explicit user authorization for subagents.
- 2026-05-05: Upstream gate lifted. Merged `main` (`8d8a2b4`, [16] merge cleanup) into `worktree-14-backlink-audit-promotion`; verified `analysis/toxicity-tiering.md` and `analysis/ahrefs-spam-signals.md` exist on disk and both ids resolve through SKILL.md. Status changed from Blocked to Ready for implementation; smoke passes remain execution verification gates before `C-ready`.
- 2026-05-04: User approved the synthesized implementation brief. Approval covers the merged execution contract (six workstreams, four new subroutines, eight-step transactional promotion contract with snapshot-based rollback, hard pre-merge gate on upstream resolution, four-pass smoke + diff-readiness verification). Per the synthesis's own `stage_pre_0_synthesis_approval` rule, approval does NOT trigger `I-synth → I-ready`. The issue stays in `I-synth` with `Status: Blocked` recorded above; `analysis/toxicity-tiering` (from [16]) and `analysis/ahrefs-spam-signals` (from [15]) subroutine files verified absent at `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/`. Issue advances to `I-ready` only when those files land and resolve through SKILL.md.
- 2026-05-04: Implementation synthesis pass. Both consultant positions and rebuttal addendums merged into one execution brief. Resolutions:
    - Phase-orchestrator question → adopt `phases/whole-skill-analysis.md` + `phases/whole-skill-review.md` (Claude's position; Codex's rebuttal explicitly accepted).
    - `findings.json` producer → adopt `analysis/findings-consolidate.md` as a narrow consolidator (Claude's position; Codex's rebuttal explicitly accepted with the narrow-scope qualifier).
    - Smoke as maintainer artifact → adopt new or extended harness under `scripts/`, NOT a registered subroutine (both consultants converged here).
    - Fixture-script reuse-first discipline → adopt; Workstream F begins by auditing existing scripts before writing new (Codex's framing).
    - `git --no-pager diff` pre-merge gate → adopt as Workstream G hygiene gate (Codex's framing).
    - `[15]`/`[16]` dependency disposition → adopt Codex's stricter form. Drafting wiring is allowed in working state; merge requires both subroutine files on disk AND resolving through SKILL.md AND all four smoke passes succeeding. No carved-out registry exception.
    - Atomic-flip framing → adopt Codex's outcome-contract phrasing (snapshot/stage/flip/restore/no-mixed-state) with Claude's per-artifact `fs.renameSync` + `.staging-prior/` named as the recommended Windows-safe mechanic (alternatives acceptable if they satisfy the contract).
    - Constraints enforcement audit → adopt Workstream E with per-constraint verification items (Claude's position) AND the scope-discipline rule that gaps in [04]–[13] are `[14]`'s to fix while gaps in [15]/[16] defer to upstream (Codex's framing).
    - Issue root advances `I-draft → I-synth`; awaiting user approval before `I-synth → I-ready`. Block on [15]/[16] subroutine availability is recorded; advance to `I-ready` is conditional on upstream resolution.
- 2026-05-04: Claude rebuttal addendum written against Codex's independent implementation position. Adopts Codex's placeholder-plan-as-synthesis-blocker framing, fixture-script reuse-first discipline, `git --no-pager diff` pre-merge hygiene gate, and tighter "false-complete blueprint" hard gate on [15]/[16] subroutine resolution before [14] merges. Flags four underspecifications in Codex's position (phase-orchestrator decision, atomic-flip mechanics, `findings.json` producer, constraint enforcement audit). Tightens own [15]/[16] disposition from "code-land vs smoke-verify split" to "draft-and-review vs merge-and-ship".
- 2026-05-04: Codex rebuttal addendum written against Claude's independent implementation position. Accepts phase orchestrators, smoke script shape, and explicit `findings.json` producer resolution; rejects landing [14] with unresolved [15]/[16] subroutine ids or deferred smoke verification; partially disagrees with mandating a specific `fs.renameSync` mechanic (prefers outcome contract).
- 2026-05-04: Claude independent implementation position written from `implementation/plan.md` placeholder plus the approved `../planning/plan.md` synthesis. Five execution stances surfaced; eleven implementation risks documented; six rejected simpler alternatives recorded.
- 2026-05-04: Codex independent implementation position written from `implementation/plan.md` placeholder plus the approved `../planning/plan.md`. Position flags placeholder plan as synthesis blocker; recommends local curated promotion plus explicit phase wiring; flags unresolved [15]/[16] subroutine availability as a verification gate.
- 2026-04-29: Implementation plan placeholder created during issue scaffolding. Awaits planning synthesis.

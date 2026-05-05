# Position

The execution work is small in surface area but high in coordination cost. Three concrete artifacts change: one new subroutine (`subroutines/finalize/promote-deliverable.md`), the blueprint markdown (`backlink-portfolio-audit.md`), and the SKILL.md dispatch table. Two new phase orchestrators (`phases/whole-skill-analysis.md` and `phases/whole-skill-review.md`) mirror the existing setup/pull pattern. Everything else is verification.

I take five positions on execution shape:

1. **Mirror the existing phase-orchestrator pattern. Do not invent a parallel dispatch path.** `phases/whole-skill-setup.md` and `phases/whole-skill-pull.md` already encode mode-specific branching, target-only dispatch, and HALT propagation. Analysis and review need the same shape. Adding `phases/whole-skill-analysis.md` and `phases/whole-skill-review.md` is the lowest-net-complexity path that satisfies the planning's "phase wiring is canonical" requirement. The blueprint YAML stays free of `subroutines:` lists — the SKILL keeps dispatching to the phase orchestrator file by scope. Consistency with the existing two phases beats lateral cleverness.

2. **Land [14] without waiting on [15] or [16] subroutine implementations, but gate the smoke run on their merge.** `analysis/toxicity-tiering` (from [16]) and `analysis/ahrefs-spam-signals` (from [15]) are referenced by the planning brief but do not exist as subroutine files in this worktree (verified — `subroutines/analysis/` lacks both). Their contracts are already cited from `disavow-tail-build.md` and the report renderers, but the implementations are not landed. The right execution shape is: write the analysis-phase orchestrator to dispatch them by name, write the constraints, write `promote-deliverable`, write the blueprint, and run registry verification ONLY against subroutines that exist today (everything from [04]–[13]). The smoke run is conditional on [15] and [16] merging first. Acceptance criteria split into "land code now" and "verify smoke after upstream merges". This avoids the stub-then-replace churn and avoids landing dead code.

3. **The promotion subroutine is a single flat file at `subroutines/finalize/promote-deliverable.md`.** Mirror the layout of `subroutines/analysis/disavow-tail-build.md` and `subroutines/finalize/audit-merge.md` (peer skill `test-audit-technical-seo`). No `SUBROUTINE.md`-in-folder pattern; this skill uses flat `.md` files under category folders. The subroutine declares: `manifest_path` as the only required input, the nine-artifact allowlist, the eight-step transactional contract verbatim from the planning brief, the seven failure modes, and the rollback semantics. No optional configuration (avoid the YAGNI trap of pre-building a future allowlist override).

4. **Atomic flip uses per-artifact `fs.renameSync` (Node/Bun semantics), not directory swap.** The planning brief says "atomic flip — replace target/<artifact> with target/.staging/<artifact>". On Windows (this dev platform), POSIX-style directory swap is unreliable; per-file rename through `fs.renameSync` is well-defined and handles same-volume same-filesystem replace-existing. Each of the nine artifacts is renamed individually as the flip step. Failure during multi-file flip leaves the target in a mixed state; the rollback restores from the staging copy of the prior canonical pack (snapshot taken before flip, kept in `.staging-prior/` until verification passes). This is the only place implementation deviates structurally from the planning brief — the brief says "atomic flip"; I implement "atomic per-artifact rename with prior-state snapshot". Same outcome contract; different mechanics.

5. **Smoke run automation is a Bun-driven test script, not a registered subroutine.** Add `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts` that drives all four passes (clean, poison, unjustified, cumulative) against `kit/fixtures/canonical-pull/`. The script is a maintainer artifact under `scripts/` (matching the existing `scripts/` folder convention), not a registered subroutine. It does not appear in SKILL.md and is not dispatched by the blueprint. It is what maintainers run to prove [14] before merge and what regression catchers run on subsequent changes. Treating the smoke as a subroutine would entangle test orchestration with production dispatch — wrong shape.

The trap on this sub-issue is treating the implementation as nine independent surface changes. The order of operations matters: promotion subroutine and blueprint must land together, because the blueprint's review phase wiring references `finalize/promote-deliverable` and `meta-update-skill-subroutines` registers it. SKILL.md dispatch update for analysis/review must come with the new phase orchestrators, because the SKILL hardcodes scope-to-orchestrator mapping. Smoke run can only execute after [15]/[16] subroutine implementations exist; until then, registry verification only confirms the names that already resolve. If implementation lands in the wrong order, partial state is published.

A second trap is over-implementing the constraints block as documentation that nothing reads. Each of the thirteen constraints names an enforcer; I flag during implementation any constraint whose enforcer subroutine doesn't already implement the rule. Constraints 9 (`target_site_tokens` mandatory) and 10 (caveat banner across three disavow files plus both reports) are most at risk of "named but not enforced" rot — `target-resolution.md` and `disavow-tail-build.md` already exist and need verification that they actually block on these conditions. Three subroutines (`render-team-report`, `render-client-report`, `disavow-tail-build`) need independent verification that the unjustified caveat banner is implemented, since constraint 10 has cross-subroutine enforcement.

A third trap is `findings.json` consolidation. The planning brief lists `findings.json` as the first canonical artifact ("consolidated structured findings from all detectors + diff") but does not name an assembling subroutine. Today the four `analysis/patent-*` detectors write `PatentFinding[]` to in-memory return values; the report renderers consume them. No subroutine writes a single `findings.json`. Implementation must decide: (a) add a new `analysis/findings-consolidate` subroutine that runs after all detectors and writes `findings.json`, or (b) extend `report/render-team-report` to write `findings.json` as a side artifact alongside the markdown. I recommend (a) — single responsibility, single output, registered separately. Calling this out as a planning underspecification that implementation surfaces; flagging it for synthesis to confirm.

# Recommended Direction

## Execution surfaces

```
NEW FILES:
  .claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md
  .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md
  .claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-review.md
  .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/findings-consolidate.md   # if Position #5 trap accepted
  .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts

MODIFIED FILES:
  .claude/workspaces/seo/blueprints/backlink-portfolio-audit.md  (full rewrite of body; YAML phases unchanged)
  .claude/skills/test-audit-backlink-portfolio/SKILL.md          (subroutine table + dispatch logic for analysis/review)
```

## Ordered execution structure

```yaml
stage_1_promotion_subroutine:                # Workstream A
  - Write subroutines/finalize/promote-deliverable.md with the eight-step transactional contract.
  - Frontmatter: name, parent_skill, version, subroutine_kind=feature, inputs (manifest_path required),
    outputs_written (nine artifacts at canonical target), outputs (return summary).
  - Body: Procedure section enumerates Step 1 through Step 8 verbatim from planning brief.
  - HALT conditions: missing-source-artifact, target-locked, staging-incomplete, flip-failed,
    excluded-artifact-leaked, unknown-top-level-artifact, site-slug-mismatch.
  - Verification checklist mirrors the eight steps as separate post-conditions.

stage_2_phase_orchestrators:                 # Workstream B
  - Write subroutines/phases/whole-skill-analysis.md following the whole-skill-pull.md pattern.
    Procedure orchestrates: classify (target+competitors) → toxicity-tiering (target-only) →
    benchmark → patent detectors (target+competitors) → spam-signals (target+competitors) →
    coverage → temporal-distribution-sanity → diff → findings-consolidate → disavow-tail-build →
    render-team → render-client → source-citation-check → anti-ai-smell.
    Annotates target-only vs target+competitors dispatch per leaf.
  - Write subroutines/phases/whole-skill-review.md. Procedure: read manifest, confirm review
    checkpoint approval is recorded, dispatch finalize/promote-deliverable inline with manifest_path,
    propagate HALT, write log entry.

stage_3_findings_consolidation:              # Workstream B prerequisite (if accepted)
  - Write subroutines/analysis/findings-consolidate.md.
  - Inputs: PatentFinding[][] from four detectors, LinkGradeFinding[], ToxicLinkSummary, RunDiff,
    coverage findings, anchor-classification rows.
  - Output: <run_root>/findings.json (consolidated, schema_version, run_id from manifest).
  - Slot in whole-skill-analysis between diff and disavow-tail-build.

stage_4_skill_dispatch:                      # Workstream B
  - Update SKILL.md Subroutines table: add finalize/promote-deliverable, phases/whole-skill-analysis,
    phases/whole-skill-review, analysis/findings-consolidate.
  - Update Process step 3 (Dispatch Setup, Explicit Targets, or Preserve Scaffold Stop):
    add "If scope == analysis, read subroutines/phases/whole-skill-analysis.md and execute inline"
    and "If scope == review, read subroutines/phases/whole-skill-review.md and execute inline".
    Remove the scaffold-stop branches for analysis and review.
  - Update Validation Checklist: replace "Analysis scope executes explicit subroutine targets and
    otherwise remains a scaffold stop" with "Analysis scope dispatches to phases/whole-skill-analysis".
    Replace "Review scope remains a scaffold stop" with "Review scope dispatches to phases/whole-skill-review".
  - Required inputs: add manifest_path required when scope == analysis or scope == review.

stage_5_blueprint_rewrite:                   # Workstream C
  - Rewrite backlink-portfolio-audit.md body sections (Phases, Handoffs, Constraints, Skill Gap Analysis).
  - YAML frontmatter unchanged (phases array stays as-is; subroutines remain SKILL-side).
  - Phases section documents per-phase canonical subroutine order with target-only vs target+competitors
    annotations from the planning brief, citing the phase orchestrator file as the source of truth.
  - Constraints section enumerates the thirteen constraints with named enforcement subroutines.
  - Handoffs section documents the four-phase handoff contract block from planning brief.
  - Skill Gap Analysis updated: every named subroutine resolves; flag the [15]/[16] dependencies
    if not yet merged at landing time.

stage_6_registration:                        # Workstream D
  - Run meta-update-skill-subroutines (or follow its registration steps manually if the meta skill
    is not installed) to add finalize/promote-deliverable, phases/whole-skill-analysis,
    phases/whole-skill-review, and analysis/findings-consolidate to the SKILL.md table.
  - Verify every name in the analysis-phase orchestrator resolves.
  - Defer [15]/[16] resolution check until those subroutines merge.

stage_7_constraints_enforcement_audit:       # Workstream E
  - For each of the thirteen constraints, open the named enforcer file and confirm the rule is
    actually implemented (not just documented).
  - Specifically verify:
      Constraint 9: prep/target-resolution HALTs when target_site_tokens is empty.
      Constraint 10: prep/justification-gate records status; analysis/disavow-tail-build emits
                     caveat banner header when status != "justified"; both report renderers
                     emit caveat banner above the relevant section when status != "justified".
      Constraint 11: analysis/disavow-tail-build cumulative file header includes the GSC-replace warning.
      Constraint 12: report renderers display Tier 0/1/2/3 + severity + grade with explicit labels.
      Constraint 13: prep/target-resolution defaults toxicity_window_days to 90 and accepts override.
  - Record any "named but not enforced" gap as an addendum to the planning brief AND open
    follow-up sub-issues against the enforcer subroutine.

stage_8_smoke_run_script:                    # Workstream F (gated on [15]/[16] merge)
  - Write scripts/smoke-promotion.ts that drives four passes against kit/fixtures/canonical-pull/.
  - Pass 1 (clean): copy fixture into a fresh run folder under a temp deliverables tree;
    run blueprint through review checkpoint (auto-approve in smoke); promotion runs;
    verify nine artifacts at target; verify exclusions absent; verify target-only dispatch
    (no competitor-toxic-links.csv); verify spam-signals ran on competitors (mirrors patents).
  - Pass 2 (poison): re-run pass 1 setup; after report-client.md is rendered, append the line
    "Industry standard is Branded 35-55%, Naked URL 15-25%."; expect source-citation-check to
    fail; expect promote-deliverable not to run; expect canonical path untouched.
  - Pass 3 (unjustified): re-run pass 1 setup with disavow_justification.status="unjustified-with-override";
    expect caveat banner in all three disavow file headers; expect caveat banner in both reports;
    expect validators to clear; expect promotion to run; expect disavow files to remain in raw/.
  - Pass 4 (cumulative): re-run pass 1 to populate the canonical pack and a prior raw run path;
    drop a second fixture into a fresh run folder; configure the new run's manifest to reference
    the prior raw run; expect cumulative file unions deduped by lowercase host, sorted by section;
    expect per-domain disavow.txt to be this-run-only.
  - Script returns nonzero on any pass failure.

stage_9_diff_readiness:                      # Workstream F
  - After clean smoke promotion, simulate a second run by reading the just-promoted canonical pack
    as the prior pack input to analysis/diff-vs-prior-run.
  - Expect populated RunDiff with deltas including link-grades.json and toxic-links-summary.json.
```

## Promotion subroutine — concrete frontmatter and procedure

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
    description: "Object recording site_slug, target_path, count of artifacts promoted, and verification timestamps."
---
```

Procedure (eight steps, verbatim semantics):

```text
1. Read site_slug and run_root from manifest.json. Derive target =
   ".spec/shared/deliverables/seo/backlink-portfolio-audit/" + site_slug + "/".
   HALT site-slug-mismatch if derivation does not equal manifest.site_slug.
2. Confirm all nine allowlisted artifacts exist at run_root. HALT missing-source-artifact
   on any miss. List the missing artifacts in the HALT payload.
3. Stage curated nine-artifact set into target/.staging/. Create target/ if it does not
   exist. Create target/.staging/ fresh; HALT target-locked if .staging/ cannot be created.
4. Verify all nine landed at target/.staging/. HALT staging-incomplete on any miss; remove
   target/.staging/ before halting.
5. Snapshot the prior canonical pack (whatever currently lives at target/, excluding .staging/)
   to target/.staging-prior/ via copy. Atomic flip: for each of the nine artifacts, fs.renameSync
   target/.staging/<artifact> -> target/<artifact>. On any rename failure mid-flip, restore from
   target/.staging-prior/ for already-flipped artifacts; HALT flip-failed.
6. Verify target now has exactly the nine allowlisted artifacts. HALT staging-incomplete with
   a "post-flip" qualifier on any miss; restore from .staging-prior/.
7. Verify target does NOT contain any explicitly excluded artifact (the three disavow files,
   raw/toxic-links.csv, pass-2 notes, manifest.json). HALT excluded-artifact-leaked on any
   unexpected presence; restore from .staging-prior/.
8. Hard-fail on unknown top-level run-folder analytical files. Scope: enumerate top-level files
   at run_root; subtract the nine allowlisted names; subtract the documented exclusions; subtract
   raw/ subtree (wholesale excluded). Any remainder is an unknown. HALT unknown-top-level-artifact
   listing the remainder; restore from .staging-prior/.
9. On success: remove target/.staging/ and target/.staging-prior/. Write promotion_summary
   return value with site_slug, target, artifact_count=9, verified_at timestamp.
```

## Phase orchestrator skeletons

`subroutines/phases/whole-skill-analysis.md` (procedure):

```text
1. Resolve manifest_path from handoff.inputs.manifest_path; HALT MISSING_INPUT if absent.
2. Read manifest; require site_slug, target_url, target_site_tokens populated, disavow_justification recorded.
3. Resolve the target BacklinkPullResult and the optional competitor BacklinkPull[] from the pull-phase return envelope.
4. For target and each competitor: execute analysis/anchor-classification, then analysis/anchor-cluster-keywords. Cache outputs in run-scoped state.
5. Target-only: execute analysis/toxicity-tiering with the target BacklinkPull and target_site_tokens. Produces raw/toxic-links.csv and toxic-links-summary.json.
6. Execute analysis/competitor-benchmark with target + competitor classifications/clusters.
7. For target and each competitor: execute the four analysis/patent-* detectors (surge, context, topicality, branded-share). Collect PatentFinding[][] into a target-keyed map.
8. For target and each competitor: execute analysis/ahrefs-spam-signals. Produces LinkGradeFinding[] for each scope. Aggregate into link-grades.json.
9. Execute analysis/service-page-coverage (target-only) with the target's clustered anchors.
10. Execute validation/temporal-distribution-sanity against the target's PatentFinding[] (postcondition for surge detector).
11. Execute analysis/diff-vs-prior-run with the run's RunArtifacts and the manifest site_slug. Produces diff.json with baseline=true on first run.
12. Execute analysis/findings-consolidate with all detector outputs, link-grades, toxic-tier summary, coverage, and run metadata. Produces findings.json.
13. Target-only: execute analysis/disavow-tail-build with toxic-links.csv (PRIMARY), critical LinkGradeFinding[] (AUGMENTER), source-topicality PatentFinding[] (AUGMENTER), and disavow_justification status. Produces three disavow files.
14. Execute report/render-team-report with all run artifacts. Produces report-team.md.
15. Execute report/render-client-report with all run artifacts. Produces report-client.md.
16. Execute validation/source-citation-check against both rendered reports. HALT on failure.
17. Execute validation/anti-ai-smell against both rendered reports. HALT on failure.
18. Propagate every HALT from leaf subroutines.
19. Return analysis-phase summary (artifact paths and validator status).
```

`subroutines/phases/whole-skill-review.md` (procedure):

```text
1. Resolve manifest_path from handoff.inputs.manifest_path; HALT MISSING_INPUT if absent.
2. Read manifest; require analysis-phase completion markers (findings.json present at run_root).
3. Confirm review checkpoint approval is recorded in the orchestrator's checkpoint state. HALT REVIEW_NOT_APPROVED if not.
4. Execute finalize/promote-deliverable inline with manifest_path. Propagate HALT verbatim.
5. Write log entry recording the promotion_summary at handoff.outputs.log_path.
6. Return DONE.
```

# Risks

- **[15]/[16] subroutine implementations are not yet landed.** Registry verification fails on `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals` until those issues merge. Mitigation: split [14] acceptance into "code-land" and "smoke-verify" gates. Code-land checks every name that exists today resolves. Smoke-verify is conditional on [15]/[16] merging upstream and runs the full smoke script. Document this gating explicitly in the implementation plan and addendum log so the next maintainer doesn't get confused by partial state.

- **Atomic flip on Windows is per-file rename, not directory swap.** A power loss or process kill mid-flip leaves target/ in a mixed state (some artifacts new, some old). Mitigation: take a snapshot of the prior canonical pack into `target/.staging-prior/` BEFORE the first flip, restore from the snapshot on any per-file rename failure, and on success delete both `.staging/` and `.staging-prior/`. The rollback is per-artifact restore from snapshot, not transactional database semantics. The contract still holds — target ends in either the new state (all nine new) or the prior state (all nine prior); never mixed.

- **`findings.json` consolidation is unowned in the planning brief.** Today no subroutine writes `<run_root>/findings.json`. The detectors return PatentFinding[] in-memory; the renderers consume them. Adding `analysis/findings-consolidate` is the right shape but escalates the implementation surface. Mitigation: flag this as a planning underspecification needing synthesis sign-off; default to adding the new subroutine; if synthesis prefers the inline-in-renderer alternative, drop the new subroutine and extend `render-team-report` to write the side artifact.

- **Constraint 10 cross-subroutine enforcement might not be wired today.** The caveat banner spans `disavow-tail-build`, `render-team-report`, and `render-client-report`. Implementation must verify all three already implement the banner emission when `disavow_justification.status != "justified"`. If any of the three lacks the implementation, that becomes a [14]-blocker fix in the relevant subroutine OR a follow-up sub-issue. Mitigation: dedicate Stage 7 of execution to constraints-enforcement audit; each gap is recorded and dispositioned before [14] merges.

- **`whole-skill-pull.md` already runs `anchor-classification` and `anchor-cluster-keywords` on the target.** The planning brief lists these in the analysis phase too. The analysis-phase orchestrator must run them again on competitors (target was done in pull) — re-running on target is redundant but harmless. Mitigation: the analysis-phase orchestrator's classify step iterates target + competitors; for target it reads from the pull-phase return envelope cache and skips re-execution, for competitors it executes fresh. Document this in the orchestrator's procedure as "target results are reused from pull phase; competitors are classified here for the first time".

- **`meta-update-skill-subroutines` may not be installed or may write a non-canonical table.** The skill is a meta-skill that updates the Subroutines table in SKILL.md. If it's not installed in this checkout or doesn't preserve formatting, manual update of SKILL.md is the fallback. Mitigation: try the meta skill first; on failure or absence, hand-edit SKILL.md following the existing table convention. Either way, the registration is mechanical, not load-bearing.

- **Smoke fixture might not include enough toxic links to exercise tier-3.** The clean smoke proves pipeline; if the fixture's toxic-links seed is too thin, tier-3 disavow entries are empty and constraint 6 (disavow non-promotion) is verified vacuously. Mitigation: review `kit/fixtures/canonical-pull/` toxic-links seed before smoke; if thin, augment the fixture with a known-toxic synthetic row to ensure all three disavow files have non-empty content during smoke.

- **Schema-version drift between `findings.json` and `diff.json`.** [10]'s diff requires schema_version pinning on findings.json. If `findings-consolidate` doesn't write schema_version, the next run's diff fails immediately. Mitigation: the new `findings-consolidate` subroutine MUST write `schema_version` and `run_id` (from manifest) into findings.json. The diff-vs-prior-run subroutine already enforces this on read; the producer must mirror it on write.

- **Caveat-banner regex in validators.** `validation/source-citation-check` blocks unsupported claims; the unjustified-smoke caveat banner contains pseudo-citations to Mueller's stance. If the validator's regex is overly aggressive, it might flag the caveat banner itself. Mitigation: test pass 3 (unjustified) explicitly verifies "validators clear with caveat banner"; on first failure, audit the validator's regex and either narrow it OR add the caveat banner content to the validator's allowlist.

- **Site-slug-mismatch HALT on legitimate slug rename.** A user renames a site_slug across runs (e.g., "acme" → "acme-pestcontrol-test"); the new run's manifest carries the new slug but the canonical pack at the old slug exists. Mitigation: this is correct behavior — site_slug-mismatch HALTs the new run and forces the user to either keep the old slug or move the canonical pack manually. The contract is "manifest is source of truth"; renaming is an out-of-band operation. Document this in the promote-deliverable HALT explanations.

- **CSV mode pull-phase already skips `data/ahrefs-backlinks-pull`.** Per [15], API mode produces `raw/backlinks.csv` for grader input. CSV mode does not — the user's CSV is the source. Therefore `analysis/ahrefs-spam-signals` (the [15] grader) needs alternate input in CSV mode OR CSV mode skips the grader entirely. Mitigation: this is a [15] contract question, not a [14] question. [14]'s analysis-phase orchestrator dispatches `ahrefs-spam-signals` in both modes by default; [15]'s subroutine implementation decides what to do in CSV mode (graceful degradation vs. HALT). Flag this for the [15] sub-issue's implementation phase.

- **Implementation lands but smoke is deferred indefinitely.** [15] and [16] could stall in P-draft or get descoped, leaving [14] in a "code-landed but smoke-unverified" state. Mitigation: the I-ready gate requires all four smoke passes to execute and pass. If [15]/[16] aren't merging within a defined window, [14] does not advance to I-ready; the code stays in I-draft until upstream is unblocked. The implementation plan should make this explicit so [14] does not slip past the smoke gate.

# Simpler Alternative

A simpler path: declare `subroutines:` directly in the blueprint YAML for analysis and review phases, skipping the new phase orchestrators entirely. This leverages the SKILL.md's existing "If `handoff.subroutines` is non-empty" branch and avoids creating two new files. Rejected because: the blueprint YAML's `subroutines:` is a flat ordered list — it cannot express target-only vs target+competitors dispatch, mode-specific branching, or HALT propagation rules. The existing `phases/whole-skill-setup.md` and `phases/whole-skill-pull.md` need procedure-level logic for those branches. Forcing analysis (which has the most complex dispatch in the entire blueprint) into a flat list creates either a runner-side dispatch hack or per-subroutine scope inference. Both are worse than mirroring the existing pattern.

A second simpler path: skip `analysis/findings-consolidate` and have `report/render-team-report` write `findings.json` as a side artifact alongside the markdown. Rejected because: render-team-report's responsibility is rendering markdown, not writing structured data; mixing those is the kind of multi-mode behavior the global rules forbid. A consolidator subroutine is one input → one output → one responsibility. The marginal complexity of one more subroutine file is far less than the maintenance cost of a renderer that secretly also writes JSON.

A third simpler path: defer the smoke run entirely to a follow-up issue. Land [14]'s code, verify registry resolution, and let [15]/[16] each ship their own smoke fixtures. Rejected because: the planning brief's acceptance criteria require all four smoke passes to demonstrate, and the smoke is the only structural test that catches disavow-exclusion regressions, target-only dispatch regressions, and unknown-file leakage. Skipping it is "passed all tests" theater. The right answer is to gate the smoke on [15]/[16] merging, not to skip it.

A fourth simpler path: combine `whole-skill-analysis.md` and `whole-skill-review.md` into a single phase orchestrator that runs analysis through promotion in one shot. Rejected because: the review phase has `actor: user` and a mandatory checkpoint before promotion. Combining the two would either bypass the user checkpoint (semantic regression) or require the analysis orchestrator to know about user-actor pause semantics (cross-cutting concern). Two orchestrators preserve the four-phase blueprint shape and the checkpoint contract.

A fifth simpler path: write `promote-deliverable` as a Bash script under `scripts/` instead of a registered subroutine. Rejected because: the blueprint's review phase needs to dispatch promotion through the SKILL.md table just like every other phase artifact. A script outside the dispatch table is invisible to the orchestrator. Subroutine registration is the framework's promotion path; bypassing it creates a special case that the next maintainer has to discover by reading the script source.

A sixth simpler path: implement directory-swap atomic flip via `os.rename` on the parent directory. Rejected for Windows compatibility — `os.rename` on a non-empty directory that already exists at the destination fails with EEXIST. Implementing per-platform swap (POSIX rename vs. Windows MoveFileEx with REPLACE_EXISTING) bloats the implementation. Per-artifact rename with snapshot rollback is the same outcome contract with simpler mechanics.

# Checklist

**Workstream A — Promotion subroutine.**
- [ ] Create `subroutines/finalize/` folder.
- [ ] Write `subroutines/finalize/promote-deliverable.md` with the eight-step transactional contract.
- [ ] Frontmatter declares `manifest_path` as the only required input.
- [ ] Frontmatter `outputs_written` enumerates the nine canonical-target paths.
- [ ] Frontmatter `outputs` declares `promotion_summary` return value.
- [ ] Procedure section enumerates Step 1 through Step 8 verbatim from the planning brief, plus Step 9 cleanup.
- [ ] HALT conditions enumerate all seven failure modes.
- [ ] Step 5 implements per-artifact `fs.renameSync` flip with prior-pack snapshot to `.staging-prior/`.
- [ ] Step 7 grep verifies no excluded artifact landed at canonical target (three disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json).
- [ ] Step 8 enumerates top-level files, subtracts allowlist + exclusions + raw/ subtree, hard-fails on remainder.
- [ ] Verification checklist covers all eight steps as post-conditions.

**Workstream B — Phase orchestrators and dispatch.**
- [ ] Write `subroutines/phases/whole-skill-analysis.md` mirroring `whole-skill-pull.md` shape.
- [ ] Procedure dispatches: classify (target+competitors) → toxicity-tiering (target-only) → benchmark → patent detectors (target+competitors) → spam-signals (target+competitors) → coverage (target-only) → temporal-distribution-sanity → diff → findings-consolidate → disavow-tail-build (target-only) → render-team → render-client → source-citation-check → anti-ai-smell.
- [ ] Procedure annotates target-only vs target+competitors dispatch per leaf.
- [ ] Procedure caches target-side classify+cluster results from pull phase to avoid redundant re-execution.
- [ ] Verification checklist asserts all leaves dispatched in canonical order.
- [ ] HALT conditions: MISSING_INPUT, LEAF_HALT, plus validator-failure pass-throughs.
- [ ] Write `subroutines/phases/whole-skill-review.md` mirroring `whole-skill-pull.md` shape.
- [ ] Procedure: read manifest → confirm review-checkpoint approval → dispatch finalize/promote-deliverable → log → return DONE.
- [ ] HALT conditions include REVIEW_NOT_APPROVED.

**Workstream B prerequisite — Findings consolidator.**
- [ ] Write `subroutines/analysis/findings-consolidate.md` (assuming synthesis confirms this shape).
- [ ] Inputs: PatentFinding arrays (4), LinkGradeFinding[], ToxicLinkSummary, RunDiff, CoverageFinding[], ClassifiedAnchorSummaryRow[], manifest_path.
- [ ] Output: `<run_root>/findings.json` with `schema_version`, `run_id` from manifest, and per-detector keys.
- [ ] Verification asserts schema_version and run_id present in output.

**Workstream B — SKILL.md dispatch.**
- [ ] Add table rows for `finalize/promote-deliverable`, `phases/whole-skill-analysis`, `phases/whole-skill-review`, and `analysis/findings-consolidate`.
- [ ] Replace analysis scaffold-stop branch with `phases/whole-skill-analysis` dispatch.
- [ ] Replace review scaffold-stop branch with `phases/whole-skill-review` dispatch.
- [ ] Update Validation Checklist entries for analysis and review.
- [ ] Add `manifest_path` to required inputs when scope is analysis or review.

**Workstream C — Blueprint rewrite.**
- [ ] Rewrite the Phases section of `backlink-portfolio-audit.md` body with the four canonical phase orderings from the planning brief.
- [ ] Annotate each subroutine with API-only / CSV-only / target-only / target+competitors as applicable.
- [ ] Rewrite Handoffs section to enumerate the four-phase handoff contracts from the planning brief.
- [ ] Rewrite Constraints section with the thirteen enumerated constraints, each tied to its enforcer.
- [ ] Rewrite Skill Gap Analysis: confirm every named subroutine resolves; flag pending [15]/[16] dependencies if not yet merged.
- [ ] YAML frontmatter unchanged (phases array stays scaffold-shaped; `subroutines:` remains absent in YAML; SKILL dispatches by scope).

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` (or hand-edit SKILL.md) for the new subroutines.
- [ ] Verify SKILL.md table rows render correctly with version, purpose, use-when, multi-fit, key-inputs, key-outputs.
- [ ] Confirm every subroutine name in `whole-skill-analysis.md` and `whole-skill-review.md` resolves through SKILL.md (excluding [15]/[16] dependencies if not yet merged).

**Workstream E — Constraints enforcement audit.**
- [ ] Verify constraint 1: `prep/ahrefs-credentials-doctor` enforces competitor-aware quota threshold (already lives there).
- [ ] Verify constraint 2: `validation/source-citation-check` includes the negative-rule pass for percentage-target prescriptions.
- [ ] Verify constraint 4: `analysis/anchor-classification` enforces the five-bucket contract (Spam separate).
- [ ] Verify constraint 5: `analysis/diff-vs-prior-run` reads only from canonical-pack path.
- [ ] Verify constraint 6 enforcement: `finalize/promote-deliverable` Step 7 + Step 8.
- [ ] Verify constraint 7: both validators run independently on both reports.
- [ ] Verify constraint 9: `prep/target-resolution` HALTs on empty `target_site_tokens`.
- [ ] Verify constraint 10: `prep/justification-gate` records status; `analysis/disavow-tail-build` emits caveat banner header when status != "justified"; `report/render-team-report` and `report/render-client-report` emit caveat banner above relevant sections when status != "justified".
- [ ] Verify constraint 11: `analysis/disavow-tail-build` cumulative file header includes GSC-replace warning.
- [ ] Verify constraint 12: report renderers display Tier 0/1/2/3, severity, and grade with explicit labels.
- [ ] Verify constraint 13: `prep/target-resolution` defaults `toxicity_window_days` to 90; manifest override accepted.
- [ ] Record any "named but not enforced" gap as a planning addendum AND open follow-up sub-issues.

**Workstream F — Smoke run (gated on [15]/[16] merge).**
- [ ] Write `scripts/smoke-promotion.ts` (Bun, executes `bun run scripts/smoke-promotion.ts`).
- [ ] Pass 1 (clean): full pipeline against `kit/fixtures/canonical-pull/`, validators clear, promotion runs, verify nine artifacts at target, verify exclusions absent, verify target-only dispatch (no competitor-toxic-links.csv; spam-signals ran on competitors).
- [ ] Pass 2 (poison): inject "Branded 35-55%" line into client report; expect source-citation-check to fail; expect promote-deliverable not to run; expect canonical path untouched.
- [ ] Pass 3 (unjustified): justification=unjustified-with-override; expect caveat banner in three disavow file headers and both reports; validators clear; promotion runs; disavow files remain in raw/.
- [ ] Pass 4 (cumulative): simulated second run reads prior raw run's disavow.txt; cumulative file unions deduped by lowercase host, sorted by section; per-domain disavow.txt is this-run-only.
- [ ] Script exit code: 0 on all passes, nonzero on first failure with descriptive message.

**Workstream F — Diff readiness.**
- [ ] After clean smoke promotion, simulate a second run reading the just-promoted canonical pack as prior pack input to `analysis/diff-vs-prior-run`.
- [ ] Expect populated RunDiff with deltas including `link-grades.json` and `toxic-links-summary.json`.

**Pre-merge gates.**
- [ ] Code-land gate: every subroutine name in `whole-skill-analysis.md` and `whole-skill-review.md` resolves through SKILL.md (excepting `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals` if [15]/[16] not yet merged — this exception is recorded in the addendum log).
- [ ] Code-land gate: blueprint constraints block lists thirteen items; each item has named enforcer.
- [ ] Code-land gate: promote-deliverable subroutine registered.
- [ ] Smoke-verify gate (post-[15]/[16] merge): all four smoke passes succeed.
- [ ] Smoke-verify gate: diff readiness check produces populated RunDiff with [15]/[16] deltas.
- [ ] Constraints audit complete; no "named but not enforced" gaps remain in [14]'s scope (any gaps in [15]/[16] subroutines are dispositioned to the relevant sub-issue).

## Rebuttal Addendum

Codex's independent implementation position converges with mine on the load-bearing decisions: keep promotion narrow to `finalize/promote-deliverable`, do not touch framework-level shared promotion automation, blueprint-rewrite with explicit phase wiring, manifest-derived site_slug provenance, eight-step transactional contract with Step 7 exclusion grep and scoped Step 8 unknown-fail, explicit nine-artifact allowlist in declared order, full exclusion list, both checkpoints active, four smoke variants with the prior-raw-run vs prior-canonical-pack source split correctly identified, and target-only/API-only/CSV-only dispatch annotated explicitly. That is the right convergence and the synthesis should adopt it as the core decision rather than re-debating it.

Four places where Codex's independent position adds something I want to incorporate, four places where it underspecifies something my position covers more concretely, and one place where Codex's discipline is tighter than mine and the merge should adopt the stricter form.

**What Codex contributes that I should adopt.**

1. **Placeholder-plan-as-synthesis-blocker framing.** Codex names something I underweighted: `implementation/plan.md` is still placeholder text and execution should NOT be approved from it as-is. The synthesized implementation brief is the gate, not the consultant files. My position implies this by treating the planning synthesis as inherited context, but Codex states it bluntly as a procedural rule. The synthesis should adopt this framing explicitly: `I-draft` does not advance to `I-synth` until both consultant files have substantive rebuttals; `I-synth` does not advance to `I-ready` until `implementation/plan.md` is rewritten from placeholder into a concrete execution contract. This is the right gate discipline.

2. **Reuse existing fixture scripts where possible.** Codex flags that the skill already has fixture verification scripts under `.claude/skills/test-audit-backlink-portfolio/scripts/`. My position proposed a fresh `scripts/smoke-promotion.ts`; Codex's framing is "extend existing fixture verification first, write new only where necessary". This is the lower-net-complexity path per the planning's complexity posture. The synthesis should adopt: implementation Stage 8 starts by auditing what's already in `scripts/` (fixture verification shape, runner conventions, assertion patterns), then extends rather than parallels. A brand-new `smoke-promotion.ts` is justified only if no existing script has reusable structure for end-to-end blueprint dispatch + promotion verification.

3. **`git --no-pager diff` discipline as a pre-merge gate.** Codex's checklist includes "Run `git --no-pager diff` and verify only intended issue/planning artifacts changed during this consult pass." This is good hygiene I omitted. The synthesis should add it as a pre-merge gate item: before [14] advances to `C-ready`, the diff must show only blueprint, SKILL.md, four new subroutine files (promote-deliverable, whole-skill-analysis, whole-skill-review, findings-consolidate), the smoke script, and issue-folder updates. Anything outside that list is scope creep that needs justification or removal.

4. **"False-complete blueprint" risk as a structural concern.** Codex's framing on the [15]/[16] dependency — "wiring unresolved ids would create a false-complete blueprint" — is sharper than my "registry verification fails today" framing. A blueprint that wires names that cannot resolve through the skill table is worse than scaffold; it advertises completion that is not real. The synthesis should adopt the structural rule: `[14]` does not merge until every wired subroutine id resolves through SKILL.md AND has a corresponding subroutine file on disk. This makes the upstream gate hard rather than soft.

**Where Codex's independent position underspecifies relative to mine.**

1. **Phase-orchestrator question is unaddressed.** Codex's blueprint wiring approach is "explicit four-phase subroutine order" but doesn't say WHERE the order lives — blueprint YAML `subroutines:`, blueprint markdown body, or new phase orchestrator files. This is the load-bearing implementation decision because `whole-skill-setup.md` and `whole-skill-pull.md` already exist and encode mode-specific branching, target-only dispatch, and HALT propagation. Analysis has the most complex dispatch in the entire blueprint (target-only toxicity-tiering AND disavow-tail-build, target+competitors classify and patent detectors and spam-signals, two validators each running on both reports). The blueprint YAML `subroutines:` field is a flat ordered list and cannot express scope discipline; forcing analysis into a flat list creates either a runner-side dispatch hack or per-subroutine scope inference. My position resolves this by adding `phases/whole-skill-analysis.md` and `phases/whole-skill-review.md` that mirror the existing two phase orchestrators. Synthesis must adopt this OR explicitly resolve the alternative; silence here ships the wrong shape.

2. **Atomic flip mechanics are prose, not contract.** Codex's recommendation says "staging and target flip semantics" without specifying mechanics. On Windows (the dev platform per CLAUDE.md), POSIX-style directory swap is unreliable; per-file rename through `fs.renameSync` is well-defined and handles same-volume same-filesystem replace-existing. My position specifies per-artifact rename with prior-pack snapshot to `.staging-prior/` for rollback, with the rule that rollback restores from snapshot on any per-file rename failure. Synthesis should adopt my mechanics; otherwise "atomic flip" remains an aspiration that breaks the first time a flip fails partway.

3. **`findings.json` consolidation has no producer.** Codex enumerates `findings.json` as the first canonical artifact but does not name an assembling subroutine. Today the four `analysis/patent-*` detectors return `PatentFinding[]` in-memory; the renderers consume them; nothing writes a single consolidated `findings.json`. Two options: (a) new `analysis/findings-consolidate` subroutine that runs after all detectors and writes the file, or (b) extend `report/render-team-report` to write `findings.json` as a side artifact. My position recommends (a) on single-responsibility grounds; Codex's silence leaves implementation unable to produce the artifact at all. Synthesis must resolve. The right answer is (a) because a renderer that secretly also writes structured data violates the global-rules ban on multi-mode behavior.

4. **Constraint enforcement audit is missing.** Codex's checklist includes "add the thirteen constraints and enforcement surfaces to the blueprint" but does NOT include verifying that each named enforcer subroutine actually implements the rule. My Stage 7 opens each enforcer file (e.g. `prep/target-resolution.md` for constraint 9, `analysis/disavow-tail-build.md` + `report/render-*.md` for constraint 10, `prep/justification-gate.md` for constraint 10's record step) and confirms the rule is implemented, not just documented. Without this audit step, constraints rot into pure documentation that nothing reads — exactly the trap I named in Position. Synthesis should adopt Stage 7 as a first-class workstream (Workstream E in my checklist), with specific verification items per constraint, not a generic "verify enforcement" line.

**Where I think Codex's discipline is tighter than mine and the synthesis should adopt the stricter form.**

5. **[15]/[16] dependency disposition.** Codex's rule is "stop at the concrete blocker rather than shipping wiring to ids that cannot resolve". My position split acceptance into a code-land gate (everything that resolves today) and a smoke-verify gate (post-[15]/[16] merge), implying the wiring code can land before upstream is merged. On reflection, my framing is too permissive: a blueprint that wires `analysis/toxicity-tiering` and `analysis/ahrefs-spam-signals` while those files do not exist is the false-complete-blueprint risk Codex named. The merged disposition: implementation CAN draft the wiring in working files (so reviewers see the intended shape), but [14] does not advance past `I-synth → I-ready` until every wired id resolves through SKILL.md AND has a subroutine file on disk. The code-land vs smoke-verify split I proposed becomes "draft-and-review" vs "merge-and-ship"; the merge gate is hard, not soft. This adopts Codex's structural discipline while preserving my "draft now, don't block upstream" intent.

**Where I think Codex's framing of the simpler-alternative section is correct enough to keep.**

6. **"Documentation-driven wiring + fixture verification inside the existing skill structure" as the simplest acceptable shape.** Codex's framing — blueprint edit + one new subroutine + skill table update + fixture extensions, no new orchestrator primitives, no shared promotion filter, no manifest registry, no generalized artifact transaction framework — is the right framing for the synthesis's complexity posture. My six rejected alternatives covered the same ground but in a different shape. The synthesis should adopt Codex's positive framing of "this is the simplest path that works" alongside my list of rejected expansions. They are complementary, not competing. The one place I add to Codex's framing is the phase-orchestrator decision: the simpler path includes adding `whole-skill-analysis.md` and `whole-skill-review.md`, because they mirror existing pattern and are NOT new orchestrator primitives.

**Net.** The synthesis should land on a single execution brief that adopts Codex's placeholder-plan-as-synthesis-blocker rule, fixture-script reuse discipline, `git diff` pre-merge gate, false-complete-blueprint hard gate on [15]/[16] resolution, and "documentation-driven wiring + fixture extensions" simpler-alternative framing. It should keep my phase-orchestrator decision (`phases/whole-skill-analysis.md` and `phases/whole-skill-review.md`), per-artifact `fs.renameSync` atomic-flip mechanics with `.staging-prior/` snapshot, `analysis/findings-consolidate` as a new producer for `findings.json` with schema_version + run_id pinning, Workstream E constraint-enforcement audit with per-constraint verification items, and the eleven implementation risks with mitigations including the cross-subroutine caveat-banner verification (constraint 10 across `disavow-tail-build` + `render-team-report` + `render-client-report`). That is one coherent execution contract, implementable in five workstreams (A: promotion subroutine; B: phase orchestrators + dispatch + findings-consolidate; C: blueprint rewrite; D: registration; E: constraints audit; F: smoke + diff readiness — six, actually, but B subdivides cleanly), with hard gates on upstream [15]/[16] resolution and concrete pre-merge diff hygiene.

## Addendum Log

- 2026-05-04: Claude rebuttal addendum written against Codex's independent implementation position. Adopts Codex's placeholder-plan-as-synthesis-blocker framing (procedural gate discipline), fixture-script reuse-first discipline (extend existing scripts/ before writing smoke-promotion.ts from scratch), `git --no-pager diff` pre-merge hygiene gate, and tighter "false-complete blueprint" hard gate on [15]/[16] subroutine resolution before [14] merges. Flags four underspecifications in Codex's position: phase-orchestrator decision (proposes `phases/whole-skill-analysis.md` + `whole-skill-review.md` mirroring existing pattern), atomic-flip mechanics (per-artifact `fs.renameSync` with `.staging-prior/` snapshot for Windows-safe rollback), `findings.json` producer (proposes new `analysis/findings-consolidate` subroutine on single-responsibility grounds), and constraint enforcement audit (per-constraint verification items, not a generic "verify enforcement" line). Tightens my own [15]/[16] disposition from "code-land vs smoke-verify split" to "draft-and-review vs merge-and-ship" with hard merge gate on upstream resolution. Keeps Codex's "documentation-driven wiring + fixture verification inside existing skill structure" as the canonical simpler-alternative framing.
- 2026-05-04: Independent implementation position written from `implementation/plan.md` placeholder plus the approved `../planning/plan.md` synthesis. Position takes five execution stances: mirror existing phase-orchestrator pattern (don't invent parallel dispatch); land [14] code now and gate smoke run on [15]/[16] merge; flat-file `promote-deliverable.md` under `subroutines/finalize/`; per-artifact `fs.renameSync` with prior-pack snapshot for atomic flip on Windows; smoke run is a Bun maintainer script under `scripts/`, not a registered subroutine. Surfaces three traps: nine-surfaces-as-independent-changes ordering (must land together); constraints-as-decoration risk (Stage 7 enforcement audit catches "named but not enforced"); `findings.json` consolidation unowned in the planning brief (recommends new `analysis/findings-consolidate` subroutine; flagged for synthesis). Identifies eleven implementation risks with concrete mitigations including [15]/[16] gating, atomic-flip rollback semantics, schema-version drift, and caveat-banner cross-subroutine enforcement.
- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.

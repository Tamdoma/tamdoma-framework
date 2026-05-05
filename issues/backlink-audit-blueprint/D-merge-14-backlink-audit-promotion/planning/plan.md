# Planning Plan — 14 backlink-audit-promotion

## User Intent Snapshot

**Requested change.** Wire the blueprint end to end and ship the promotion path. `finalize/promote-deliverable` moves the curated canonical artifact set to the shared deliverables tree on review approval, while explicitly skipping all disavow artifacts (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`), `raw/toxic-links.csv`, both pass-2 notes, `manifest.json`, and the entire `raw/` tree. Populate the blueprint's four phases with all subroutines from [04] through [13] plus the late additions from [15] and [16], activate both checkpoints, and demonstrate the full pipeline against the [05] fixture set.

**Outcome sought.** A complete, working blueprint. A user invokes `backlink-portfolio-audit` from the `seo` workspace and walks through preflight → pull → analysis → review, ending with promoted client and team reports plus the run's raw artifacts in their canonical locations. The smoke run against fixtures produces both reports, all three disavow files, and the per-link toxic CSV, with [13]'s validators clearing the smoke run cleanly and correctly rejecting an injected poison variant.

**Why this matters now.** This is the final sub-issue. Every prior sub-issue produces components; this sub-issue makes them work together. Without [14], the blueprint has phases but no pipeline; subroutines but no checkpoint wiring; deliverables but no promotion path.

**Constraints and exclusions.**
- `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` are explicitly excluded from promotion. Hard rule; promotion logic that touches any of them is a regression.
- Promotion is transactional — all nine canonical artifacts move or none do.
- The smoke run must demonstrate four passes: clean (validators clear), poison (validators correctly fail), unjustified-override (caveat banners render and disavow files stay raw-only), and cumulative (second-run disavow union from prior raw run).
- Preflight checkpoint is mandatory; review checkpoint is mandatory with `actor: user`.
- `finalize/promote-deliverable` owns the curated transaction. Do not broaden any framework-level shared promotion abstraction to solve this issue.

**Decision trigger.** Both consultants converged on the canonical artifact list, the promotion transactional contract, the disavow exclusion enforcement, the fully populated phase wiring, the four-pass smoke shape, the enumerated thirteen-constraint block, and the registry verification step. User approves before I-draft.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The promotion contract lives entirely inside `finalize/promote-deliverable`; no framework-wide abstraction is added for this work.

## Scope

In scope:

- `subroutines/finalize/promote-deliverable` — the curated transactional promotion subroutine.
- Complete phase wiring inside `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — all four phases populated with the live subroutine list, both checkpoints active.
- End-to-end smoke run against fixture set producing both reports, all three disavow files, and `raw/toxic-links.csv`.
- Smoke run validation across four passes: clean, poison, unjustified-override, cumulative.
- Update the blueprint constraints block (left empty by [01]) with the thirteen seed-derived binding constraints, each tied to its enforcement surface.
- Subroutine registry verification confirming every wired leaf resolves.

Out of scope:

- Live API runs (those happen post-merge with explicit user opt-in for a named target).
- Re-pull verification (separate run of the blueprint).
- Modifications to `technical-seo-audit`.
- Any change to framework-level shared promotion automation; the curated transaction is local to `finalize/promote-deliverable`.

## Non-goals

- Do not promote `disavow.txt`, `disavow-tld-aggressive.txt`, or `disavow-cumulative.txt`. Ever.
- Do not promote `raw/toxic-links.csv` (per-link CSV is run-internal; only the aggregate `toxic-links-summary.json` promotes).
- Do not skip either validator on the smoke run.
- Do not introduce new promotion subroutines beyond `promote-deliverable`. Phase wiring uses the existing shipped audit subroutines from [04] through [13] plus the [15] and [16] additions named in this brief.
- Do not generalize promotion filtering into a framework-wide abstraction.

## Deliverables

### Canonical artifact list — nine artifacts

Promoted to `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`:

- `report-team.md`
- `report-client.md`
- `findings.json` (consolidated structured findings from all detectors + diff)
- `classification.csv` (per-anchor classification table from [06])
- `cluster.csv` (cluster shape table)
- `competitor-benchmark.csv` (from [07])
- `diff.json` (RunDiff from [10])
- `link-grades.json` (from [15])
- `toxic-links-summary.json` (from [16])

The order of declaration matters — it is the contract every future blueprint version must respect. Changes to this list require a blueprint version bump.

### Explicit exclusion list

Stays at the raw run path; never promoted:

- `disavow.txt` (per-domain disavow)
- `disavow-tld-aggressive.txt` (TLD-collapsed disavow)
- `disavow-cumulative.txt` (cumulative disavow)
- `raw/toxic-links.csv` (per-link CSV from [16])
- `pass-2-note-team.md` (audit artifact)
- `pass-2-note-client.md` (audit artifact)
- `manifest.json` (run-internal)
- entire `raw/**/*` tree (anchors.csv, referring-domains.csv, competitor folders)

### Promotion target

```
.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/
  report-team.md
  report-client.md
  findings.json
  classification.csv
  cluster.csv
  competitor-benchmark.csv
  diff.json
  link-grades.json
  toxic-links-summary.json
```

This pack becomes the prior pack consumed by `analysis/diff-vs-prior-run` on the next run. The prior disavow source for cumulative union is the prior **raw run** path (referenced via manifest), not this canonical pack — disavow files are never promoted.

### Promotion transactional contract

```yaml
contract:
  Step 1: Read site_slug and run_root from the run's manifest.json. Derive the
          target path .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/
          and assert the derivation matches the manifest-recorded slug.
  Step 2: Confirm all nine allowlisted artifacts exist at the run root. Block on any missing.
  Step 3: Stage the curated nine-artifact set into target/.staging/.
  Step 4: Verify all nine landed at target/.staging/.
  Step 5: Atomic flip — replace target/<artifact> with target/.staging/<artifact>;
          remove target/.staging/.
  Step 6: Verify target now has exactly the nine allowlisted artifacts.
  Step 7: Verify target does NOT contain any explicitly excluded artifact
          (the three disavow files, raw/toxic-links.csv, pass-2 notes, manifest.json).
          Hard-fail on any unexpected presence; roll back.
  Step 8: Hard-fail on unknown top-level run-folder analytical files. Scope: the
          set of top-level files in the run root that are neither allowlisted nor
          declared on the exclusion list. raw/**/* is wholly excluded by the raw
          rule and is NOT inspected for unknowns. Future maintainers must declare
          every new top-level analytical artifact on either list — silent inclusion
          or silent exclusion is impossible.
  On any step failure: roll back. Roll back means: target returned to its
  pre-promotion state; staging removed; no canonical-pack mutation persists.

failure_modes:
  - missing-source-artifact (block, no target mutation)
  - target-locked (block)
  - staging-incomplete (roll back staging, no target mutation)
  - flip-failed (roll back staging, restore target to prior state)
  - excluded-artifact-leaked (hard-fail; target rolled back)
  - unknown-top-level-artifact (hard-fail; target rolled back; declares the contract gap)
  - site-slug-mismatch (block; manifest slug and target derivation must agree)

scope_discipline:
  The curated transaction lives entirely inside finalize/promote-deliverable.
  Existing shared promotion automation works at deliverable-root granularity;
  this issue does NOT broaden that surface. If implementation evidence later
  shows the shared automation is the right host, that becomes a separate
  framework issue.
```

### Phase wiring (canonical order in `backlink-portfolio-audit.md`)

```yaml
backlink-preflight:
  checkpoint: true
  order:
    - prep/input-source-select
    - prep/target-resolution             # writes site_slug, target_site_tokens, toxicity_window_days
    - prep/ahrefs-credentials-doctor     # API mode only; CSV mode skips
    - prep/csv-ingest-doctor             # CSV mode only; API mode skips
    - prep/justification-gate            # warn-and-record; never blocks
  handoff_contract:
    - manifest.json present with site_slug, target_url, input_source,
      target_site_tokens, toxicity_window_days, disavow_justification populated
    - in API mode: credentials valid, competitor-aware quota sufficient
    - in CSV mode: target CSVs present and headers valid

backlink-pull:
  checkpoint: false
  order:
    # API mode:
    - data/ahrefs-anchors-pull
    - data/ahrefs-referring-domains-pull
    - data/ahrefs-backlinks-pull         # third API pull, from [15]
    - analysis/competitor-discovery
    - data/ahrefs-competitor-pull
    # both modes:
    - data/csv-normalise
  handoff_contract:
    - raw/anchors.csv and raw/referring-domains.csv exist
    - in API mode: raw/backlinks.csv exists for [15] grader input
    - with competitors: raw/competitors/<slug>/anchors.csv and referring-domains.csv exist

backlink-analysis:
  checkpoint: false
  order:
    # classify (target + each competitor):
    - analysis/anchor-classification
    - analysis/anchor-cluster-keywords
    # toxicity tiering (TARGET-ONLY; runner skips on competitor passes):
    - analysis/toxicity-tiering          # produces raw/toxic-links.csv + toxic-links-summary.json
    # benchmark:
    - analysis/competitor-benchmark
    # patent detectors (target + each competitor):
    - analysis/patent-surge-detection
    - analysis/patent-context-fingerprint
    - analysis/patent-source-topicality
    - analysis/patent-branded-share
    # vendor-signals grader (target + each competitor):
    - analysis/ahrefs-spam-signals       # produces LinkGradeFinding[] + link-grades.json
    # coverage:
    - analysis/service-page-coverage
    # sanity check (postcondition):
    - validation/temporal-distribution-sanity
    # diff:
    - analysis/diff-vs-prior-run
    # disavow build (TARGET-ONLY; consumes toxicity-tiering PRIMARY + spam-signals critical AUGMENTER + topicality AUGMENTER):
    - analysis/disavow-tail-build        # produces three disavow files
    # rendering:
    - report/render-team-report
    - report/render-client-report
    # validators (both reports independently, across five kits):
    - validation/source-citation-check
    - validation/anti-ai-smell
  handoff_contract:
    - findings.json, report-team.md, report-client.md exist
    - link-grades.json and toxic-links-summary.json exist
    - both validators cleared on both reports
    - diff section populated or baseline notice rendered
    - all three disavow files present at the raw run path

backlink-review:
  checkpoint: true
  actor: user
  order:
    - finalize/promote-deliverable       # only on user approval
  handoff_contract:
    - exactly the nine canonical artifacts at .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/
    - all three disavow files remain at the raw run path
    - raw/toxic-links.csv, pass-2 notes, manifest.json remain at the raw run path
```

**Dispatch annotations.** `analysis/toxicity-tiering` runs target-only — the runner reads `scope` from the per-subroutine contract and skips on competitor passes. `analysis/disavow-tail-build` runs target-only (consumers of disavow are target-scoped). `analysis/ahrefs-spam-signals` and the four patent detectors run on target plus each competitor.

**Preflight order rationale.** This order matches the live `phases/whole-skill-setup` contract, verified at `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:74-75,92`. `target-resolution` runs before the source-specific doctor so `site_slug`, `target_site_tokens`, and `toxicity_window_days` are present in the manifest before downstream phases trust them.

### Constraints block — thirteen enforceable items

```markdown
## Constraints

1. API mode requires credential-and-quota dry run; cannot be skipped on caller convenience.
   Quota threshold accounts for anchors + referring-domains + backlinks pulls plus competitor cap.
   Enforcement: prep/ahrefs-credentials-doctor.
2. No percentage-target prescriptions in deliverables. Output is pattern-risk findings.
   Enforcement: validation/source-citation-check (negative-rule pass).
3. No SEO-blog primary sources in any kit. Blogs admissible only when they cite a
   patent or a published study with sample size, and only as commentary.
   Enforcement: kit content review (manual) + validation/source-citation-check.
4. Spam bucket is always broken out separately. Never folded into Branded, Naked URL,
   Exact Match, or Generic.
   Enforcement: analysis/anchor-classification (5-bucket contract).
5. Diff vs prior run uses only the existing canonical-pack path at
   `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/`. No parallel registry.
   Enforcement: analysis/diff-vs-prior-run.
6. All three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`,
   `disavow-cumulative.txt`) write to the raw folder. NEVER promoted. NEVER copied
   to the canonical pack. `raw/toxic-links.csv` (per-link CSV from [16]) also stays
   in raw; only the aggregate `toxic-links-summary.json` promotes.
   Enforcement: finalize/promote-deliverable allowlist + Step 7 grep + Step 8 unknown-fail.
7. Both reports must clear both validators independently. Skipping the team report
   from validation is a regression.
   Enforcement: validation/source-citation-check + validation/anti-ai-smell.
8. Kit refresh is manual every six months. No automated kit-update path in this blueprint.
   Enforcement: documentation; not code.
9. `target_site_tokens` (per-target vocabulary for [16]) is mandatory. Empty block
   blocks the phase at preflight.
   Enforcement: prep/target-resolution.
10. The justification gate is non-blocking. When `disavow_justification.status !=
    "justified"`, all three disavow file headers AND both rendered reports surface
    an explicit caveat banner.
    Enforcement: prep/justification-gate (record) + analysis/disavow-tail-build
    (banner) + report/render-* (banner).
11. Master-cumulative warning is baked into all three disavow file headers
    ("A new upload to GSC REPLACES the entire previous disavow").
    Enforcement: analysis/disavow-tail-build.
12. Tier vocabulary (Tier 0/1/2/3 from [16]) is fixed and distinct from severity
    (info/low/medium/high/critical from [08]) and grade (clean/low/medium/high/
    critical/ungraded from [15]). Reports show all three with explicit labels.
    Enforcement: analysis/toxicity-tiering + analysis/ahrefs-spam-signals + report/render-*.
13. `toxicity_window_days` defaults to 90 (quarterly cadence). Per-target manifest
    may override before phase start.
    Enforcement: prep/target-resolution.
```

### Smoke run — four passes

```yaml
clean_smoke:
  setup: kit/fixtures/canonical-pull/, mode=user-csv, justification=justified
  steps:
    1. Drop fixture's raw files into a fresh run folder; manifest carries
       target_site_tokens populated and disavow_justification.status="justified".
    2. Invoke blueprint. preflight checkpoint clears (auto in smoke).
    3. Run pull phase: csv-normalise produces BacklinkPull (with links array).
    4. Run analysis phase to completion (toxicity-tiering target-only;
       ahrefs-spam-signals on target + each competitor).
    5. Confirm files exist at the run root:
       - findings.json, report-team.md, report-client.md
       - classification.csv, cluster.csv, competitor-benchmark.csv
       - diff.json (with baseline=true on first run)
       - link-grades.json (from [15])
       - toxic-links-summary.json (from [16])
       - raw/toxic-links.csv (NOT promoted)
       - disavow.txt, disavow-tld-aggressive.txt, disavow-cumulative.txt (NOT promoted)
       - pass-2-note-team.md, pass-2-note-client.md (NOT promoted)
    6. Confirm both validators cleared (resolution against all five kits).
    7. Review checkpoint approves (auto).
    8. promote-deliverable runs.
    9. Verify canonical path has exactly the nine allowlisted artifacts.
    10. Verify all three disavow files did NOT promote (still at raw path).
    11. Verify raw/toxic-links.csv did NOT promote.
    12. Verify pass-2 notes did NOT promote.
    13. Verify manifest.json did NOT promote.
    14. Verify NO caveat banner in either rendered report (justification=justified).
    15. Target-only dispatch verification: fixture includes at least one competitor;
        confirm NO competitor-toxic-links.csv exists (toxicity-tiering target-only).
        Confirm spam-signals DID run on competitors (mirrors patent-detector dispatch).

poison_smoke:
  setup: same as clean_smoke
  injection: after report-client.md is rendered but before validators run, append the line
             "Industry standard is Branded 35-55%, Naked URL 15-25%."
  expected:
    - validation/source-citation-check fails on client report.
    - phase blocks. Review checkpoint never reached.
    - promote-deliverable does not run.
    - canonical path remains in its prior state (untouched).
  rationale:
    Clean smoke proves valid reports CAN pass; only poison proves invalid reports
    BLOCK promotion. Skipping poison ships a pipeline that "passed all tests" but
    might not catch the very failure mode the validators exist to catch.

unjustified_smoke:
  setup: kit/fixtures/canonical-pull/, mode=user-csv, justification=unjustified-with-override
  steps:
    Same as clean_smoke through step 5, but with disavow_justification.status set to
    "unjustified-with-override" and evidence "none".
  expected:
    - All three disavow files render WITH explicit caveat banner in headers
      (referencing Mueller's stance and the override).
    - report-team.md surfaces caveat banner above the [15] vendor-signals and
      [16] 4-tier sections.
    - report-client.md surfaces caveat banner above Recommended actions.
    - Validators clear (caveat banner is allowed prose).
    - promote-deliverable runs and promotes all nine artifacts.
    - All three disavow files remain in raw/ (banner does not change non-promotion).

cumulative_smoke:
  setup: simulated second run after a successful clean_smoke
  steps:
    1. Take clean_smoke's promoted canonical pack as the prior pack for diff input.
    2. Reference the prior raw run's disavow.txt as the prior disavow source
       (NOT the canonical pack — disavow files are never promoted).
    3. Drop a new fixture (slightly different toxic-links seed) into a fresh run folder.
    4. Invoke blueprint through analysis phase.
    5. analysis/disavow-tail-build reads the prior raw run's disavow.txt and
       unions it with this run's per-domain output.
  expected:
    - <run>/disavow-cumulative.txt contains union, deduped by lowercase host,
      sorted by section (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated).
    - Header note: "Cumulative file. Submitting REPLACES all prior disavow rules at GSC.
      Includes <N> prior entries plus <M> new entries from this run."
    - Per-domain disavow.txt does NOT include prior entries (this-run-only).
    - Validators clear.
    - promote-deliverable runs; all three disavow files still excluded from canonical pack.
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-technical-seo/` for promotion conventions.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md` for live preflight order.
- All prior sub-issue plans for subroutine names and contracts.

## Findings

- Promotion conventions for `technical-seo-audit` exist; mirror the site-slug-keyed shared deliverables tree pattern. The existing shared promotion automation operates at deliverable-root granularity; this issue's curated, site-slug-specific promotion lives entirely inside `finalize/promote-deliverable` and does not require broadening framework-level abstractions.
- Phase wiring depends on every prior sub-issue having registered its subroutines through `meta-update-skill-subroutines`. The verification step lists every subroutine name and confirms it resolves through the backlink skill table.
- The blueprint's constraints block was left empty by [01] for [14] to fill; this is intentional, since constraints could not be authored before the kits existed to enforce them.
- The live `phases/whole-skill-setup` contract already runs preflight in the order `input-source-select → target-resolution → source-doctor → justification-gate`. The blueprint phase wiring must match this order so `site_slug`, `target_site_tokens`, and `toxicity_window_days` are written to the manifest before downstream phases trust them.
- The canonical artifact list grew from the seed's seven to nine after [15] (`link-grades.json`) and [16] (`toxic-links-summary.json`) landed. The exclusion list grew correspondingly to cover all three disavow files plus `raw/toxic-links.csv`.

## Judge synthesis

Both consultants converged on the load-bearing decisions: nine-artifact curated allowlist, transactional staging-and-flip with rollback, expanded exclusion list, late-addition phase inserts, four smoke variants, registry verification, two checkpoints, and a curated promotion contract local to `finalize/promote-deliverable` rather than a framework-wide abstraction. The synthesis adopts that convergence as decided.

Three minor forks resolved on evidence and merge:

1. **Preflight order.** Codex's order (`input-source-select → target-resolution → source-doctor → justification-gate`) wins over Claude's order (which placed source-doctors before `target-resolution`). Codex grounded the claim in the live `phases/whole-skill-setup` contract; verification at `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md:74-75,92` confirms the live contract uses Codex's order. Adopted.

2. **Cumulative smoke disavow source.** Claude's original wording ("reads prior canonical pack's disavow.txt") contradicted the canonical-pack exclusion rule — disavow files are never in the canonical pack. The merged contract: prior disavow source for cumulative union is the prior **raw run** path (referenced via manifest or smoke setup), and the canonical pack carries only the nine analytical artifacts.

3. **Hard-fail on unknown files scope.** Claude's blanket "any file not on either list" risked turning future logs, execution metadata, or in-progress raw evidence into promotion blockers. The merged rule: hard-fail applies only to top-level run-folder analytical files that are neither allowlisted nor declared excluded. `raw/**/*` is wholly excluded by the raw rule and is not inspected for unknowns.

Three additions Claude contributed that the synthesis keeps as first-class items: target-only dispatch verification (smoke fixture must include at least one competitor and assert no competitor-toxic-links.csv); the enumerated thirteen-constraint block with named enforcement points; and the structural Step-7 grep plus Step-8 unknown-fail in the promotion contract. Codex's rebuttal accepted these in scope.

Three additions Codex contributed that the synthesis keeps: the framework-fit boundary (curated transaction stays local to `finalize/promote-deliverable`; do not broaden shared promotion automation); the site-slug-from-manifest provenance step (manifest is the source of truth for slug, target derivation is verified); the validators-prove-blocking framing (poison smoke is mandatory because clean alone proves only that valid reports pass).

## Decision

Proceed to I-draft on the merged contract above. Specifically:

- `finalize/promote-deliverable` is a curated transactional subroutine with a fixed nine-artifact allowlist, a fixed exclusion list, site-slug-from-manifest provenance, eight-step transactional contract, structural Step-7 grep, scoped Step-8 unknown-fail, and rollback semantics. The subroutine owns the curated transaction end to end; no framework-wide abstraction is added.
- Phase wiring uses the live preflight order (matching `phases/whole-skill-setup`), the API-mode pull triple including `data/ahrefs-backlinks-pull`, the analysis dependency order with `analysis/toxicity-tiering` (target-only) before benchmark/detectors and `analysis/ahrefs-spam-signals` (target + competitors) before disavow build, and explicit dispatch annotations.
- The constraints block enumerates thirteen items, each tied to its enforcing subroutine or validator.
- The smoke acceptance covers four passes: clean (pipeline + nine-artifact promotion + target-only dispatch assertion), poison (validators block), unjustified (caveat banners render, disavow stays raw), cumulative (prior-raw-run disavow union with dedup-by-lowercase-host and section sort).
- `meta-update-skill-subroutines` registers `promote-deliverable`; the verification step confirms every named leaf resolves through the backlink skill table.

## Detailed checklist

**Workstream A — Promotion subroutine.**
- [ ] `subroutines/finalize/promote-deliverable/SUBROUTINE.md` written with the eight-step transactional contract.
- [ ] Allowlist contains exactly the nine canonical artifacts in the declared order.
- [ ] Exclusion list names all three disavow files, `raw/toxic-links.csv`, both pass-2 notes, `manifest.json`, and `raw/**/*`.
- [ ] Step 1 reads `site_slug` and `run_root` from the manifest; target derivation verified against manifest.
- [ ] Step 7 grep verifies no excluded artifact landed at the canonical target.
- [ ] Step 8 hard-fails on unknown top-level run-folder analytical files; `raw/**/*` not inspected for unknowns.
- [ ] Rollback restores the canonical target to its pre-promotion state on any step failure.
- [ ] Failure modes enumerated: missing-source-artifact, target-locked, staging-incomplete, flip-failed, excluded-artifact-leaked, unknown-top-level-artifact, site-slug-mismatch.

**Workstream B — Phase wiring.**
- [ ] `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` updated with full per-phase subroutine lists.
- [ ] Preflight order: `input-source-select → target-resolution → source-doctor → justification-gate` (matches live `phases/whole-skill-setup`).
- [ ] Pull API-mode order includes `data/ahrefs-backlinks-pull` between referring-domains-pull and competitor discovery.
- [ ] Analysis includes `analysis/toxicity-tiering` (target-only) between anchor-cluster-keywords and competitor-benchmark.
- [ ] Analysis includes `analysis/ahrefs-spam-signals` (target + competitors) between patent-source-topicality and disavow-tail-build.
- [ ] `analysis/disavow-tail-build` runs after both toxicity-tiering AND ahrefs-spam-signals; runs target-only.
- [ ] API-only vs CSV-only annotations on per-subroutine basis.
- [ ] Target-only vs target+competitors annotations on per-subroutine basis.
- [ ] Both checkpoints active (preflight true, review true with `actor: user`).
- [ ] All four phase handoff contracts populated.

**Workstream C — Constraints block.**
- [ ] Constraints block populated with the thirteen items above.
- [ ] Each constraint linked to its enforcing subroutine, validator, or documentation note.

**Workstream D — Smoke run.**
- [ ] Clean smoke pass: end-to-end against fixture (justification=justified), validators clear, promotion runs, no caveat banner.
- [ ] Verify the nine canonical artifacts at the promotion target.
- [ ] Verify all three disavow files, `raw/toxic-links.csv`, pass-2 notes, and `manifest.json` are NOT at the promotion target.
- [ ] Target-only dispatch verification: fixture includes at least one competitor; confirm no competitor-toxic-links.csv; confirm spam-signals ran on competitors.
- [ ] Poison smoke pass: inject `Branded 35-55%` into client report; validators fail; promotion does not run; canonical path untouched.
- [ ] Unjustified smoke pass: justification=unjustified-with-override; all three disavow files render with caveat banner; both reports surface caveat banner; validators clear; promotion runs; non-promotion of disavow files preserved.
- [ ] Cumulative smoke pass: simulated second run reads prior **raw run's** disavow.txt; cumulative file unions correctly with dedup (lowercase host) and section sort (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated).

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `finalize/promote-deliverable`.

**Workstream F — Verification.**
- [ ] Every subroutine in phase wiring resolves through the backlink skill registry, including `prep/justification-gate`, `data/ahrefs-backlinks-pull`, `analysis/toxicity-tiering`, `analysis/ahrefs-spam-signals`, and `finalize/promote-deliverable`.
- [ ] After clean smoke promotion, simulate a second run: confirm `analysis/diff-vs-prior-run` finds the prior pack and produces a populated RunDiff including deltas for `link-grades.json` and `toxic-links-summary.json`.

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/finalize/promote-deliverable` exists, is registered, and implements the eight-step transactional contract with site-slug-from-manifest provenance, Step-7 exclusion grep, and scoped Step-8 unknown-fail.
2. The blueprint's four phases are fully wired with the live subroutine list, including the late additions from [15] and [16] in the correct dependency order.
3. Preflight order matches the live `phases/whole-skill-setup` contract.
4. Both checkpoints active.
5. Constraints block populated with the thirteen items, each with named enforcement.
6. Promotion is transactional: all nine canonical artifacts or none.
7. Disavow files (×3), `raw/toxic-links.csv`, pass-2 notes, `manifest.json`, and `raw/` are explicitly excluded from promotion.
8. Smoke run against fixture: clean pass, poison fail, unjustified caveat-banner pass, and cumulative-union pass all demonstrated.
9. Target-only dispatch verification confirmed in the clean smoke (fixture includes a competitor; no competitor-toxic-links.csv).
10. Registry verification confirms every named leaf resolves.
11. The promoted pack at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` is consumable by [10]'s next-run diff.
12. No framework-level shared promotion abstraction was modified; the curated transaction lives entirely inside `finalize/promote-deliverable`.

## Done means

The blueprint is shippable. A user with API credentials can invoke it on a real target and produce promoted client and team reports plus all three disavow files at the raw run path. Re-running on the same target produces a populated diff and a correctly unioned cumulative disavow file. The validators block bad outputs at the phase level; the curated promotion locks good outputs into the shared deliverables tree without ever touching disavow artifacts. Every constraint from the seed is enforced through structure rather than convention.

## Addendum log

- 2026-05-04: Cross-reference back-edit from [15] backlink-audit-link-grading implementation. Phase wiring must insert `analysis/ahrefs-spam-signals` after `analysis/patent-source-topicality` and before `analysis/disavow-tail-build` for the target pull and for each competitor pull. Promotion adds `analysis/link-grades.json` / `link-grades.json` to the promoted prior-pack contract. [14]'s implementation owns the wiring and promotion edits; this addendum only records the dependency.
- 2026-05-04: Planning synthesis pass. Both consultant positions and rebuttal addendums merged into one decision brief. Forks resolved: preflight order (Codex wins on live `phases/whole-skill-setup` evidence — verified at `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-setup.md`); cumulative smoke disavow source (corrected from "prior canonical pack" to "prior raw run" — disavow files never promote); hard-fail-on-unknowns scope (narrowed to top-level analytical files; `raw/**/*` not inspected). Adopted Codex's framework-fit boundary, site-slug-from-manifest provenance, and validators-prove-blocking framing. Adopted Claude's enumerated thirteen-constraint block, target-only dispatch verification, and structural Step-7 grep + Step-8 unknown-fail. Issue root advances `P-draft → P-synth`; awaiting user approval before I-draft.
- 2026-05-04: Claude rebuttal addendum written against Codex's independent planning position. Adopts Codex's framework-fit boundary on shared promotion automation, the site-slug-from-manifest provenance step, and the validators-prove-blocking framing. Flags three underspecifications in Codex's position (missing explicit target-only dispatch verification, missing hard-fail on unknown run-folder files, no enumerated constraint list) and tightens the cumulative-smoke disavow source language.
- 2026-05-04: Codex rebuttal addendum written against Claude's independent planning position. Codex agrees with the expanded four-smoke, nine-artifact, target-only dispatch, and enforceable-constraints direction; asks for preflight order correction, cumulative-smoke disavow provenance correction, and scope of unknown-file hard-fail behavior.
- 2026-05-04: Codex independent planning position written from `planning/plan.md` and live repo surfaces. Position recommends curated transactional promotion, full late-addition phase wiring, enforceable constraints, four smoke variants, and registry verification before implementation approval.
- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. The canonical prior pack consumed by `analysis/diff-vs-prior-run` must be promoted transactionally with `findings.json` carrying `run_id` and `schema_version`, `classification.csv`, `cluster.csv` carrying `cluster_signature`, `competitor-benchmark.csv`, the prior `diff.json`, and `toxic-links-summary.json` plus `link-grades.json` once [15]/[16] land.
- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. Phase wiring extension: insert `analysis/ahrefs-spam-signals` between `analysis/patent-source-topicality` and `analysis/disavow-tail-build`. Promotion list grows from seven to eight artifacts by adding `link-grades.json`. Smoke run extends with link-grades verification and tampered-vendor-metric variant.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Five additions: phase wiring inserts toxicity-tiering between anchor-cluster-keywords and competitor-benchmark (target-only); preflight gains `prep/justification-gate` (5th, non-blocking); promotion list grows from eight to nine artifacts by adding `toxic-links-summary.json` (raw `toxic-links.csv` NOT promoted; three disavow files NOT promoted); constraints block gains four target-only/justification/disavow rules; smoke run extends with unjustified-smoke and cumulative-smoke variants.

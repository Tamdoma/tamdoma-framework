# Planning Plan — 14 backlink-audit-promotion

## User Intent Snapshot

**Requested change.** Wire the blueprint end to end and ship the promotion path: `finalize/promote-deliverable` moves the canonical artifact set to the shared deliverables tree on review approval, while explicitly skipping all disavow artifacts: `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt`. Populate the blueprint's four phases with all subroutines from [04] through [13] plus the shipped [15], [16], and [11] analysis additions, activate both checkpoints, and demonstrate the full pipeline end-to-end via a smoke run against the [05] fixture set.

**Outcome sought.** A complete, working blueprint. A user can invoke `backlink-portfolio-audit` from the `seo` workspace and walk through preflight -> pull -> analysis -> review, ending with promoted client and team reports plus the run's raw artifacts in their canonical locations. The smoke run against fixtures produces both reports plus the three raw-run disavow files, with [13]'s validators clearing the smoke run cleanly and correctly rejecting an injected poison variant.

**Why this matters now.** This is the final sub-issue. Every prior sub-issue produces components; this sub-issue makes them work together. Without [14], the blueprint has phases but no pipeline; subroutines but no checkpoint wiring; deliverables but no promotion path.

**Constraints and exclusions.**
- `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` are explicitly excluded from promotion. This is a hard rule; promotion logic that touches any of them is a regression.
- Promotion is transactional — all canonical artifacts move or none do.
- The smoke run must demonstrate both happy path (clean fixtures clear) and poison path (injected violation correctly fails).
- Preflight checkpoint is mandatory; review checkpoint is mandatory with `actor: user`.

**Decision trigger.** Both consultants agree the canonical artifact list, the promotion transactional contract, the disavow exclusion enforcement, the phase wiring fully populated, and the smoke run acceptance shape. User approves before I-draft.

## Scope

In scope:

- `subroutines/finalize/promote-deliverable` — the promotion subroutine.
- Complete phase wiring inside `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` — all four phases populated, both checkpoints active.
- End-to-end smoke run against fixture set producing both reports plus all three raw-run disavow files.
- Smoke run validation: clean fixtures clear validators; injected poison variant correctly fails.
- Update blueprint constraints block (left empty by [01]) with the seed's binding constraints.

Out of scope:

- Live API runs (those happen post-merge with explicit user opt-in for a named target).
- Re-pull verification (separate run of the blueprint).
- Modifications to `technical-seo-audit`.

## Non-goals

- Do not promote `disavow.txt`, `disavow-tld-aggressive.txt`, or `disavow-cumulative.txt`. Ever.
- Do not skip either validator on the smoke run.
- Do not introduce new promotion subroutines beyond `promote-deliverable`. Phase wiring uses the existing shipped audit subroutines from [04] through [13] plus the shipped [15], [16], and [11] analysis additions named in this brief.

## Deliverables

**Canonical artifact list** (what gets promoted):

- `report-team.md`
- `report-client.md`
- `findings.json` (consolidated structured findings from all detectors + diff)
- `classification.csv` (the per-anchor classification table from [06] in CSV form)
- `cluster.csv` (the cluster shape table)
- `competitor-benchmark.csv` (from [07])
- `diff.json` (the RunDiff from [10])
- `link-grades.json` (from [15])
- `toxic-links-summary.json` (from [16])

**Explicitly NOT promoted:**

- `disavow.txt` (stays in raw folder)
- `disavow-tld-aggressive.txt` (stays in raw folder)
- `disavow-cumulative.txt` (stays in raw folder)
- `pass-2-note-team.md`, `pass-2-note-client.md` (audit artifacts; stay in raw folder)
- `manifest.json` (run-internal; stays in raw folder)
- `raw/` folder contents (anchors.csv, referring-domains.csv, competitor folders) — those stay in the run's raw path, never promoted

**Promotion target:**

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

This becomes the prior pack for [10]'s next run.

**Promotion transactional contract:**

```yaml
contract:
  All nine promoted artifacts must exist in the run folder.
  Compute a target path under .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/.
  Stage move (atomic at filesystem level; copy + verify + replace if cross-volume).
  Verify all nine promoted artifacts landed at target before considering promotion complete.
  If any artifact fails to move, roll back: target path returned to prior state.
failure_modes:
  - missing-artifact (block)
  - target-path-locked (block)
  - partial-move-rollback-required (block + roll back)
explicit_exclusions:
  - disavow.txt MUST NOT be touched.
  - disavow-tld-aggressive.txt MUST NOT be touched.
  - disavow-cumulative.txt MUST NOT be touched.
  - pass-2-note-*.md MUST NOT be touched.
  - manifest.json MUST NOT be touched.
  - raw/ MUST NOT be touched.
```

**Phase wiring inside `backlink-portfolio-audit.md`:**

```
phases:
  backlink-preflight:
    checkpoint: true
    subroutines (in order):
      - prep/input-source-select
      - prep/ahrefs-credentials-doctor (API mode)
      - prep/csv-ingest-doctor (CSV mode)
      - prep/target-resolution
    handoff_contract:
      - input_source recorded in manifest.json
      - in API mode: credentials valid, quota sufficient
      - in CSV mode: target CSVs present and headers valid
      - target_url resolved

  backlink-pull:
    checkpoint: false
    subroutines (in order):
      - data/ahrefs-anchors-pull (API mode) | (CSV mode skips)
      - data/ahrefs-referring-domains-pull (API mode) | (CSV mode skips)
      - analysis/competitor-discovery (API mode)
      - data/ahrefs-competitor-pull (API mode) | (CSV mode skips)
      - data/csv-normalise (both modes)
    handoff_contract:
      - manifest.json present
      - raw/anchors.csv and raw/referring-domains.csv exist
      - in either mode with competitors: raw/competitors/<slug>/anchors.csv and referring-domains.csv exist

  backlink-analysis:
    checkpoint: false
    subroutines (in order):
      - analysis/anchor-classification (target + each competitor)
      - analysis/anchor-cluster-keywords
      - analysis/toxicity-tiering
      - analysis/competitor-benchmark
      - analysis/patent-surge-detection (target + each competitor)
      - analysis/patent-context-fingerprint (same)
      - analysis/patent-source-topicality (same)
      - analysis/ahrefs-spam-signals
      - analysis/patent-branded-share (same)
      - analysis/service-page-coverage
      - validation/temporal-distribution-sanity
      - analysis/diff-vs-prior-run
      - analysis/disavow-tail-build
      - report/render-team-report
      - report/render-client-report
      - validation/source-citation-check (both reports)
      - validation/anti-ai-smell (both reports)
    handoff_contract:
      - findings.json, report-team.md, report-client.md exist
      - both validators cleared
      - diff section populated or baseline notice rendered
      - disavow.txt, disavow-tld-aggressive.txt, and disavow-cumulative.txt at the raw run path

  backlink-review:
    checkpoint: true
    actor: user
    subroutines:
      - finalize/promote-deliverable (on user approval)
    handoff_contract:
      - canonical artifacts at .spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/
      - all three disavow files remain at the raw run path (not promoted)
```

**Constraints block** (fills the empty block from [01]):

- API path mandatory dry run (no skip on caller convenience).
- No percentage-target prescriptions in deliverables.
- No SEO-blog primary sources in any kit.
- Spam bucket never folded into legitimate buckets.
- Diff uses only the existing canonical-pack path; no parallel registry.
- `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` never promoted.
- Both reports must clear both validators independently.
- Kit refresh is manual every six months.

**Smoke run** (acceptance test):

```yaml
smoke:
  setup: kit/fixtures/canonical-pull/ as the run input
  mode: user-csv
  steps:
    1. Run preflight checkpoint (auto-cleared by fixture).
    2. Run pull phase against fixture CSVs.
    3. Run analysis phase end to end.
    4. Confirm both reports rendered.
    5. Confirm validators pass.
    6. Confirm all three disavow files at the raw run path.
    7. User checkpoint approves (auto-approved in smoke).
    8. Run promote-deliverable.
    9. Confirm nine promoted artifacts at canonical path.
    10. Confirm none of the three disavow files promoted.
poison_variant:
  setup: same as smoke, but inject "Branded 35-55%" into report-client.md before validators run.
  expected: validators fail; phase blocks; promotion does not run.
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-technical-seo/` for promotion conventions.
- All prior sub-issue plans for subroutine names and contracts.

## Findings (initial)

- Promotion conventions for `technical-seo-audit` exist; mirror them. The site-slug-keyed shared deliverables tree is the existing pattern.
- Phase wiring depends on every prior sub-issue having registered its subroutines through `meta-update-skill-subroutines`. Verification step lists every subroutine name and confirms it resolves.
- The blueprint's constraints block was left empty by [01] for [14] to fill; this is intentional, since constraints couldn't be authored before the kits existed to enforce them.

## Decision framing

Three real decisions:

1. **Atomic vs idempotent promotion.** Recommend atomic (all nine promoted artifacts move or none) because partial promotion produces incoherent prior packs that break [10]'s diff. Idempotent (re-run safe) is also true: promoting twice with the same artifacts is fine.

2. **Smoke run scope.** Recommend two passes: clean smoke (validators clear) and poison smoke (validators correctly fail). Skipping the poison case means we can't prove the validators actually catch failures.

3. **Constraints block content.** Recommend lifting directly from the seed's "Constraints And Exclusions" section, distilled. The constraints aren't decoration — they're the canonical contract for future maintainers.

## Detailed checklist

**Workstream A — Promotion subroutine.**
- [ ] `subroutines/finalize/promote-deliverable/SUBROUTINE.md` — artifact list, transactional contract, exclusions list.
- [ ] Documented exclusions: `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, `pass-2-note-*.md`, `manifest.json`, `raw/`.

**Workstream B — Phase wiring.**
- [ ] Update `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` with full subroutine lists per phase.
- [ ] Confirm both checkpoints active.
- [ ] Confirm handoff contracts complete.

**Workstream C — Constraints block.**
- [ ] Fill blueprint constraints block from seed's Constraints And Exclusions.

**Workstream D — Smoke run.**
- [ ] Run blueprint end to end against fixture in CSV mode.
- [ ] Confirm both reports plus all three disavow files produced.
- [ ] Confirm validators pass.
- [ ] Confirm promotion lands nine promoted artifacts.
- [ ] Confirm all three disavow files and pass-2 notes excluded.
- [ ] Run poison variant: inject "Branded 35-55%" into client report; confirm validators fail and promotion does not run.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `promote-deliverable`.

**Workstream F — Verification.**
- [ ] Verify every subroutine in phase wiring resolves through the skill registry.
- [ ] Verify the canonical pack at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` is consumable by [10]'s diff on a hypothetical second run.

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/finalize/promote-deliverable` exists and is registered.
2. The blueprint's four phases are fully wired with all prior subroutines.
3. Both checkpoints active.
4. Constraints block populated.
5. Promotion is transactional: all nine promoted artifacts or none.
6. `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`, `pass-2-note-*.md`, `manifest.json`, and `raw/` are explicitly excluded from promotion.
7. Smoke run against fixture: clean pass and poison fail both demonstrated.
8. The promoted pack at `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/` is consumable by [10]'s next-run diff.

## Done means

The blueprint is shippable. A user with API credentials can invoke it on a real target and produce promoted client and team reports plus `disavow.txt`, `disavow-tld-aggressive.txt`, and `disavow-cumulative.txt` at the raw run path. Re-running on the same target produces a populated diff. The validators block bad outputs at the phase level; the promotion locks good outputs into the shared deliverables tree. Every constraint from the seed is enforced through structure rather than convention.

## Addendum log

- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. The canonical prior pack consumed by `analysis/diff-vs-prior-run` must be promoted transactionally with `findings.json` carrying `run_id` and `schema_version`, `classification.csv`, `cluster.csv` carrying `cluster_signature`, `competitor-benchmark.csv`, the prior `diff.json`, and `toxic-links-summary.json` plus `link-grades.json` once [15]/[16] land.
- 2026-04-29: Imported from parent seed. Initial planning brief drafted.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. Phase wiring extension: insert `analysis/ahrefs-spam-signals` between `analysis/patent-source-topicality` and `analysis/disavow-tail-build` in the `backlink-analysis` phase. Promotion list grows from seven to eight artifacts by adding `link-grades.json` (consolidated LinkGradeFinding[] + LinkGradeSummary). Smoke run extends: clean smoke verifies link-grades.json promoted; poison smoke adds a variant where vendor metric values are tampered with to confirm the grader produces ungraded findings without inventing values, and a variant where critical-tier links should be flagged for disavow.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering. Five additions: (1) Phase wiring: insert `analysis/toxicity-tiering` between `analysis/anchor-cluster-keywords` and `analysis/competitor-benchmark` in the `backlink-analysis` phase. Target-only scope; the runner does NOT dispatch on competitor pulls. The wiring places toxicity-tiering BEFORE the patent-detector group so the tiering output is available as context (informational) for [08]'s detectors and as the primary input for `analysis/disavow-tail-build` (which still runs after the patent group + ahrefs-spam-signals). (2) Preflight: `prep/justification-gate` is the new fifth subroutine in the `backlink-preflight` phase (runs after `prep/target-resolution`). Non-blocking; records `disavow_justification` in manifest. The phase still clears even when justification is unevaluated or unjustified-with-override. (3) Promotion list grows from eight to nine artifacts — adds `toxic-links-summary.json` (the in-memory `manifest.toxicity_summary` block flattened into a JSON artifact for diff consumption by [10]). The per-link `raw/toxic-links.csv` itself is NOT promoted (raw-folder only). The three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`) are also NOT promoted — the original disavow exclusion now covers all three. (4) Constraints block gains: "Toxicity tiering runs target-only; competitor disavow is not a deliverable." and "Justification gate is mandatory in preflight; non-blocking but always recorded." and "Disavow files (per-domain, TLD-aggressive, cumulative) NEVER promoted." (5) Smoke run extends: clean smoke verifies `toxic-links-summary.json` promoted but NONE of the three disavow files; an `unjustified-smoke` variant confirms the disavow files are produced WITH explicit caveat banner headers when `disavow_justification.status == "unjustified-with-override"`; a `cumulative-smoke` variant simulates a second run with a prior canonical pack's disavow.txt and confirms `disavow-cumulative.txt` correctly unions with it. The original poison smoke (Branded 35-55% injection) still runs unchanged.

# Planning Plan — 11 backlink-audit-disavow-build

## User Intent Snapshot

**Requested change.** Generate `disavow.txt` from the toxic tail flagged by [08]'s `patent-source-topicality`, grounded in primary-source research that the consult-issue planning step performs at planning time. Write the file to the raw folder; never promote it.

**Outcome sought.** A Google-Search-Console-ready `disavow.txt` lives at `seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt`. The disavow rules used to build it are pinned in `kit/disavow-rules/` from primary-source research conducted during this sub-issue's planning. Sources are weighted Ahrefs official → Google Search Central → patent kit → other case-study-backed publications. Opinion pieces are inadmissible.

**Why this matters now.** The disavow file is a deliverable the user explicitly mentioned. Without [11], either the audit lacks a disavow output or it falls back to ad hoc generation. The seed is also explicit that this sub-issue's consult-issue planning step must perform the source research before drafting the implementation contract.

**Constraints and exclusions.**
- `disavow.txt` writes to the raw folder, NEVER to the canonical pack. [14]'s promotion explicitly skips it.
- Source weighting: Ahrefs official → Google Search Central → patent kit → reputable publications with case studies or published datasets. Opinion blogs are inadmissible.
- The consult-issue planning step records the considered sources and the adopted rules in `kit/disavow-rules/`.
- The disavow rules are research-derived, not invented.

**Decision trigger.** Both consultants complete primary-source research and agree the rules adopted into `kit/disavow-rules/`. Both consultants agree the subroutine contract and the `disavow.txt` format. User approves before I-draft.

## Scope

In scope:

- Consult-issue planning research pass: pull Ahrefs official guidance on disavow, Google Search Central documentation, the patent kit's relevant entries, plus admissible third-party case studies. The Buffalo methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`) is now an inherited research artifact — it cites Ahrefs, Google Search Central, John Mueller's 2026 statements, and Glenn Gabe's case study, all of which are admissible primary sources.
- `kit/disavow-rules/` populated with the considered sources, the adopted rules (including the new tier-based rule and SS-based rule), and explicit "what was rejected and why."
- `subroutines/analysis/disavow-tail-build` — produces three disavow files from [16]'s 4-tier toxic-links CSV (primary), [15]'s LinkGradeFinding[] critical (augmenter), and [08]'s `patent-source-topicality` findings (augmenter). Outputs:
  - `disavow.txt` — per-domain disavow.
  - `disavow-tld-aggressive.txt` — TLD-collapsed where collapse rule applies.
  - `disavow-cumulative.txt` — union of prior canonical pack's disavow + this run's new entries.
- All three files write to `seo/<site-slug>/backlink-pulls/<timestamp>/`. None are promoted by [14].

Out of scope:

- Promotion of `disavow.txt` ([14] explicitly skips it).
- Re-pull verification after disavow submission (separate run of the blueprint).
- Disavow submission to GSC itself (the user submits manually).

## Non-goals

- Do not aggregate without research. The seed mandates the research pass; cutting it would re-create the folklore problem.
- Do not include "low-confidence flag, defensive disavow" entries. Disavow is conservative; only flagged-by-research patterns belong.
- Do not promote `disavow.txt`. [14]'s skip rule is enforced.

## Deliverables

**Research artifacts** (in `kit/disavow-rules/`):

- `kit/disavow-rules/sources-considered.md` — every source the planning step pulled, with admissibility verdict.
- `kit/disavow-rules/rules-adopted.md` — the set of rules driving disavow inclusion, each with provenance.
- `kit/disavow-rules/rules-rejected.md` — patterns considered but rejected, with reasoning (so future maintainers don't re-litigate).

**Subroutine** (`subroutines/analysis/disavow-tail-build/SUBROUTINE.md`):

```yaml
inputs:
  - PRIMARY: raw/toxic-links.csv (from [16] toxicity-tiering; rows where Tier ∈ {1, 2, 3})
  - AUGMENTER A: LinkGradeFinding[] (from [15] ahrefs-spam-signals; grade=critical)
  - AUGMENTER B: patent-source-topicality findings (from [08])
  - kit/disavow-rules/rules-adopted.md
  - manifest.json (for run path, disavow_justification status)
  - prior canonical pack's disavow.txt (for cumulative file; null on first run)
output_paths:
  - seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt                     # per-domain
  - seo/<site-slug>/backlink-pulls/<timestamp>/disavow-tld-aggressive.txt      # TLD-collapsed
  - seo/<site-slug>/backlink-pulls/<timestamp>/disavow-cumulative.txt          # union with prior canonical run
output_format: GSC-compatible disavow file format
  - "domain:<host>" lines for full-domain disavow
  - "domain:.<tld>" lines for TLD-aggressive when collapse rule applies
  - "<full-url>" lines for per-URL disavow
  - "#" comment lines preserved for human audit
  - UTF-8, max 100,000 lines, max 2 MB, max 2,048 chars per URL
side_effects:
  - writes disavow.txt, disavow-tld-aggressive.txt, disavow-cumulative.txt
  - writes a side note to manifest.json: disavow_summary { per_domain_count, tld_aggressive_count, cumulative_count, disavow_paths, source_breakdown { tier_1, tier_2, tier_3, ss_critical, topicality } }
failure_modes:
  - rules-not-found (block)
  - empty-toxic-tail (still emit header-only files with comment "no candidates flagged"; do not block)
  - prior-disavow-not-found (continue; cumulative file equals current run's disavow.txt; manifest notes "no prior canonical run")
  - cumulative-line-limit-exceeded (block: cumulative file exceeds 100,000 lines or 2 MB; analyst must triage)
```

**Three disavow files (rationale and contract):**

The Google Search Console disavow tool replaces the entire previous disavow on each upload. This is the master-cumulative-file requirement: any new upload must include the contents of every prior disavow plus the new entries. The blueprint emits three files so the analyst can choose:

- `disavow.txt` (per-domain, this-run-only) — the safe choice. Only blocks what this run's data observed.
- `disavow-tld-aggressive.txt` (TLD-collapsed where applicable) — the future-proof choice. Pre-empts new spawns of the same network. Must be reviewed by the analyst before submission.
- `disavow-cumulative.txt` (this-run-only union'd with prior canonical run) — what the analyst should submit if they have already submitted a prior disavow for this property. Includes header comment warning that submission replaces all prior disavow rules.

**TLD collapse rule:**

A TLD collapses to a single `domain:.<tld>` line when:
- At least `TLD_COLLAPSE_MIN_TOXIC = 5` toxic roots fall on that TLD inside the window, AND
- Toxic roots account for at least `TLD_COLLAPSE_MIN_TOXIC_SHARE = 95%` of all referring-domain roots seen on that TLD anywhere in the full backlinks export (in-window plus out-of-window).

The 95% share rule absorbs out-of-window members of the same network. Commodity TLDs (`.com`, `.org`, `.net`) almost never satisfy it; PBN-dominated TLDs (`.win`, `.shop` in some networks) do. When a TLD collapses, every per-domain line that would have fallen on that TLD is suppressed. The collapsed-TLD comment includes the toxic-root sample and the stray legit roots so the human reviewer can verify the call.

`root_domain()` strips leading subdomains and handles two-level public suffixes explicitly (`co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`). Beyond two-level suffixes, the rule is "last two parts of the dotted hostname." The list is documented in the subroutine.

**Cumulative file behaviour:**

```
On first run for a target (no prior canonical pack):
  disavow-cumulative.txt = disavow.txt
  Header note: "Baseline run. No prior canonical disavow to merge."

On subsequent runs:
  prior_disavow = read seo/<site-slug>/canonical-pack/disavow.txt
  cumulative = union(prior_disavow lines, this_run.disavow.txt lines)
  Dedupe by (line type, normalised entry).
  Sort by section (Tier 3 → Tier 1 → Tier 2, then alphabetical).
  Header note: "Cumulative file. Submitting this REPLACES all prior disavow rules at GSC.
  Includes <N> prior entries plus <M> new entries from this run."
```

The cumulative file lives in the run folder, not in the canonical pack. [14] does not promote it. Promoting it would shadow the prior canonical run's disavow with each new run, which would lose the audit trail of "what changed across runs."

**Disavow file format example** (per-domain):

```
# Backlink portfolio audit — disavow candidates (per-domain)
# Generated: 2026-04-29T...
# Run: <run_id>
# Justification: <disavow_justification.status>: <evidence>
# Sources: kit/disavow-rules/rules-adopted.md
#   - 4-tier toxicity classifier ([16] toxic-links.csv): N entries
#   - Ahrefs SS critical ([15] LinkGradeFinding): M entries
#   - Patent-source-topicality ([08] findings): K entries
# Submit to: https://www.google.com/webmasters/tools/disavow-links-main
# WARNING: A new upload to Google Search Console REPLACES the entire previous disavow.
# Always submit the cumulative file (disavow-cumulative.txt) when re-uploading,
# OR maintain your own master cumulative file outside this run folder.

# Tier 3 — direct spam (Telegram, vendor blurbs, content scrapes)
domain:bad-example1.com
domain:bad-example2.net

# Tier 1 — exact-match keyword anchors (surge cluster)
domain:surge-pbn-1.win
domain:surge-pbn-2.win

# Tier 2 — programmatic concatenations (context-fingerprint repetition)
domain:concat-pbn-1.com

# Ahrefs SS critical (augmenter findings, not redundant with above)
domain:ss-critical-only.com

# specific URLs flagged
http://otherwise-fine-site.com/spammy-page.html
```

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- Ahrefs official disavow guidance (planner pulls during research pass).
- Google Search Central documentation on disavow (planner pulls during research pass).
- `kit/patent-reference/us-7603345.md` and `kit/patent-reference/us-10235423.md` (the topicality patents).
- Admissible third-party publications with case studies / datasets (planner identifies during research pass).

## Findings (initial)

- The seed mandates the research pass before drafting the implementation contract. This is unusual for the consult-issue workflow but it's the right shape: rules without research are folklore.
- Ahrefs and Google Search Central are the two primary authorities on disavow. The patent kit informs the patterns but does not directly prescribe disavow rules.
- Modern Google guidance (post-Penguin algorithmic) is more conservative about disavow than older guidance. The research pass must capture the current state, not legacy advice.

## Decision framing

Three real decisions:

1. **What is "admissible" research?** The seed gives a hierarchy. Recommend the planner records each considered source with verdict (`primary-authority`, `case-study-backed`, `opinion-rejected`). The verdict drives whether the source's recommendations enter `rules-adopted.md`.

2. **What rule shape goes in `rules-adopted.md`?** Recommend each rule has: a name, a description, a citation chain (which sources support it), an applies-to filter (which `patent-source-topicality` findings it includes/excludes). The subroutine reads this structure at runtime.

3. **Conservative vs aggressive disavow.** Modern guidance is conservative — disavow only patterns the user is confident are harmful. Recommend the kit defaults to conservative: rules-adopted.md picks patterns where ≥2 admissible sources agree, plus the patent kit's source-topicality finding. Aggressive disavow can be a per-target manifest override.

## Detailed checklist

**Workstream A — Primary-source research (consult-issue planning step).**
- [ ] Pull Ahrefs official guidance on disavow. Record verdict.
- [ ] Pull Google Search Central documentation on disavow. Record verdict.
- [ ] Read `kit/patent-reference/us-7603345.md` and `us-10235423.md` for relevant pattern hooks.
- [ ] Pull at least three case-study-backed third-party sources. Record verdicts (admissible / inadmissible).
- [ ] Document everything pulled in `kit/disavow-rules/sources-considered.md`.
- [ ] Document rejected patterns in `kit/disavow-rules/rules-rejected.md`.

**Workstream B — Rule synthesis.**
- [ ] Synthesize `kit/disavow-rules/rules-adopted.md` from the admissible sources.
- [ ] Each rule has: name, description, citation chain, applies-to filter.
- [ ] Conservative default: rules require ≥2 admissible sources OR direct support from the patent kit.
- [ ] Tier-based rule (from [16]): patterns matching Tier 1, Tier 2, or Tier 3 in `raw/toxic-links.csv` are eligible for disavow inclusion. Tier 3 is sufficient on its own (direct spam, two-patent-supported). Tier 1 and Tier 2 require at least one corroborating signal: ≥3 same-pattern links in the run window OR a same-domain Ahrefs SS critical finding.
- [ ] SS-based rule (from [15]): LinkGradeFinding with grade=critical is sufficient on its own (single primary-source signal: Ahrefs SS spec).
- [ ] Topicality-based rule (from [08]): patent-source-topicality finding requires corroboration by either Tier 1/2/3 or SS-critical. Topicality alone does not enter the disavow set.
- [ ] TLD-collapse rule (from Mueller March 2026 + ALM Corp transcript): TLD collapses when ≥5 toxic roots AND ≥95% toxic share of all observed roots on that TLD.

**Workstream C — Subroutine.**
- [ ] `subroutines/analysis/disavow-tail-build/SUBROUTINE.md` — reads toxic-links CSV (primary), LinkGradeFinding[] critical (augmenter), patent-source-topicality findings (augmenter), prior canonical run's disavow.txt; produces three output files.
- [ ] Output format documented and GSC-compatible. Format limits enforced (UTF-8, max 100,000 lines, max 2 MB, max 2,048 chars per URL).
- [ ] Empty-toxic-tail handling: emit header-only disavow files with explanatory comment.
- [ ] `root_domain()` function with two-level public suffix handling documented.
- [ ] TLD-aggressive variant produced alongside per-domain. Collapse rule evaluated against full backlinks export, not just in-window data.
- [ ] Cumulative file produced. On first run: equals per-domain. On subsequent runs: union with prior canonical pack's disavow.txt, deduped, sorted by tier section.
- [ ] Master-cumulative warning baked into all three file headers.
- [ ] Justification status from `manifest.disavow_justification` rendered in file headers.

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register.

**Workstream E — Verification.**
- [ ] Run against fixture's off-topic + Tier 3 + SS-critical clusters: per-domain disavow produced with correct entries grouped by source.
- [ ] Run on clean baseline (no toxic links): header-only files produced; no error.
- [ ] TLD-aggressive variant: synthetic fixture with 5+ toxic roots on a single fake TLD (`.test-pbn`) and ≥95% toxic share triggers TLD collapse; commodity-TLD fixture (mixed clean+toxic on `.com`) does NOT collapse.
- [ ] Cumulative file: simulated second run reads prior canonical pack's disavow.txt and unions correctly; dedup verified; sort order verified.
- [ ] First-run cumulative equals per-domain disavow.
- [ ] All three files live at `seo/<site-slug>/backlink-pulls/<timestamp>/`.
- [ ] Confirm [14]'s promotion explicitly skips all three disavow files (cross-reference in [14]'s plan).
- [ ] `manifest.disavow_summary` populated with counts and source breakdown.
- [ ] When `manifest.disavow_justification.status != "justified"`, all three file headers carry an explicit caveat banner.

## Acceptance criteria

This sub-issue lands when:

1. `kit/disavow-rules/` populated with sources-considered.md, rules-adopted.md, rules-rejected.md.
2. Every adopted rule has provenance from admissible sources.
3. No opinion-piece sources entered the kit.
4. `subroutines/analysis/disavow-tail-build` exists, registered, produces three GSC-compatible disavow files: `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`.
5. Outputs write to the raw run folder only; [14]'s promotion explicitly skips all three.
6. Conservative default rule set (≥2 admissible sources OR patent kit) documented, with the tier-based rule, SS-based rule, topicality rule, and TLD-collapse rule each carrying explicit provenance.
7. The 4-tier toxic-links CSV from [16] is the primary disavow source. [15]'s SS-critical findings and [08]'s topicality findings are augmenters.
8. TLD-aggressive collapse rule (≥5 toxic, ≥95% share) implemented and verified against synthetic fixture.
9. Cumulative-file logic implemented: first-run baseline produces a cumulative file equal to per-domain; subsequent runs union with prior canonical pack's disavow.txt.
10. Master-cumulative warning baked into all three file headers (Google replaces entire previous disavow on each upload).
11. Justification banner: when `manifest.disavow_justification.status != "justified"`, all three files surface an explicit caveat in the header.

## Done means

The blueprint produces a `disavow.txt` the user can submit to Google Search Console. The rules are auditable: any future maintainer can read `kit/disavow-rules/rules-adopted.md`, see which sources support each rule, and see what was considered and rejected. The file lives in the raw folder; it is not promoted.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted. Cross-reference: [14] must explicitly skip `disavow.txt` in its promotion list.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. The disavow builder must consume BOTH `patent-source-topicality` findings AND `ahrefs-spam-signals` LinkGradeFinding[]. `kit/disavow-rules/rules-adopted.md` adopts a new SS-based rule: "Disavow at the link level for any LinkGradeFinding with grade=critical; promote to domain-level disavow when multiple critical links share a referring domain." Provenance for the new rule chains through Ahrefs SS documentation (from kit/ahrefs-signal-reference/) and the patent kit's us-7603345. The disavow builder produces the union of the two finding streams (deduped by source domain or URL). Existing rule synthesis discipline (≥2 admissible sources or patent kit support) extends to the new rule.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and the user-provided methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`). Five material changes: (1) The 4-tier toxic-links CSV (Tier 1 / Tier 2 / Tier 3 from [16]) is now the PRIMARY disavow source, not [08]'s patent-source-topicality. SS-critical findings ([15]) and topicality findings ([08]) are augmenters. (2) Disavow output is now THREE files: `disavow.txt` (per-domain, this-run-only), `disavow-tld-aggressive.txt` (TLD-collapsed where the rule applies), and `disavow-cumulative.txt` (this-run union'd with the prior canonical pack's disavow). (3) The TLD-collapse rule is adopted from John Mueller's March 2026 statements (verified via ALM Corp transcript) plus the methodology's `disavow_build.py` thresholds: collapse when ≥5 toxic roots AND ≥95% toxic share of all observed roots on that TLD anywhere in the full backlinks export. The 95% share rule absorbs out-of-window members of the same network and prevents commodity TLDs (`.com`, `.org`, `.net`) from accidentally collapsing. (4) Master-cumulative warning is baked into all three file headers: Google replaces the entire previous disavow on each upload; the analyst must submit the cumulative file (or maintain their own master cumulative externally). (5) `kit/disavow-rules/rules-adopted.md` gains: a tier-based rule (Tier 3 sufficient on its own; Tier 1/Tier 2 require corroboration); the SS-based rule (already present from [15]); the topicality rule (now requires corroboration since [16] supplies the primary signal); and the TLD-collapse rule. All three output files write to the run folder; [14]'s promotion explicitly excludes all three. The original "≥2 admissible sources OR patent kit support" rule synthesis discipline extends to all new rules. Additionally, the disavow file headers surface `manifest.disavow_justification.status` from [04]'s justification-gate as an explicit caveat banner when the status is not "justified".

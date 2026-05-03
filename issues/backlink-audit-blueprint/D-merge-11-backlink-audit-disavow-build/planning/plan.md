# Planning Plan — 11 backlink-audit-disavow-build

## User Intent Snapshot

**Requested change.** Generate `disavow.txt` from the toxic tail flagged by [16]'s 4-tier toxic-links CSV, augmented by [15]'s normalized link-grade critical findings and [08]'s patent-source-topicality findings, grounded in primary-source research that the consult-issue planning step performs at planning time. Write the output files to the raw run folder; never promote any of them.

**Outcome sought.** Three Google-Search-Console-aware files live at `seo/<site-slug>/backlink-pulls/<timestamp>/`: `disavow.txt` (per-domain, this-run-only — safe reference), `disavow-cumulative.txt` (this-run union'd with prior raw-run history — what the analyst submits when a prior submission exists), and `disavow-tld-aggressive.txt` (TLD-collapsed where the rule applies). The rules used to build them are pinned in `kit/disavow-rules/` from primary-source research. Source authority is split: GSC is the singular authority for FILE-FORMAT rules; Ahrefs official, the patent kit, and case-study-backed publications are sources for INCLUSION rules. Opinion blogs are inadmissible.

**Why this matters now.** The disavow file is a deliverable the user explicitly mentioned. Without [11], the audit either lacks a disavow output or falls back to ad hoc generation. The seed mandates that the consult-issue planning step performs the source research before drafting the implementation contract.

**Constraints and exclusions.**
- All three disavow output files write to the raw run folder. [14]'s promotion explicitly skips all three.
- File-format rules are sourced exclusively from Google Search Central (https://support.google.com/webmasters/answer/2648487).
- Inclusion rules are sourced from Ahrefs official, the patent kit, and case-study-backed third-party publications. Opinion-only sources are rejected to `rules-rejected.md`.
- The consult-issue planning step records the research CONTRACT (which sources, admissibility verdicts, rule shapes) in this `plan.md`. The actual `kit/disavow-rules/` artifacts are produced as the first workstream of implementation, executing the contract from this brief.
- The disavow rules are research-derived, not invented.
- [11] does not consume vendor-native column names. [15]'s normalized `LinkGradeFinding[]` is the only link-grade input shape; [15] owns vendor provenance via `LinkGradeFinding.citation_chain`.

**Decision trigger.** Synthesis below resolves the six real forks between the two consultants. User approves before P-synth → I-draft transition. The actual research execution (materializing `kit/disavow-rules/` files) is the first I-ready workstream.

## Scope

In scope:

- Synthesize the research contract: which sources are admissible, which verdict tiers apply, which rules enter `rules-adopted.md`, how each rule cites its provenance, what gets rejected and why.
- Define the subroutine `subroutines/analysis/disavow-tail-build` contract: inputs (PRIMARY [16] toxic-links.csv; AUGMENTERS [15] LinkGradeFinding[] critical, [08] patent-source-topicality), outputs (the three files), failure modes, manifest update.
- Define the typed `DisavowCandidate` intermediate shape that all three output passes consume, and the single formatter that owns normalization, dedup keys, and limit enforcement.
- Pin the GSC file-format contract.
- Pin the cumulative-file source path: prior raw-run's `disavow.txt`, NOT the canonical pack.
- Define cumulative dedup semantics: dedup KEY (normalized lowercase host) distinct from rendered LINE (first-seen textual form preserved for audit trail).
- Schedule the TLD-collapse rule's exact upload-syntax token resolution as the first research-execution task, against Mueller's transcript-level wording.

Out of scope:

- Promotion of any disavow file ([14] explicitly skips all three).
- Re-pull verification after disavow submission (separate run of the blueprint).
- Disavow submission to GSC itself (the user submits manually).
- Future `disavow_aggressiveness: aggressive` manifest override and/or alternate `kit/disavow-rules/aggressive/` rule set. Not a current requirement; out of scope.
- Per-target manifest override for changing the rule set.

## Non-goals

- Do not aggregate without research. The seed mandates the research pass; cutting it would re-create the folklore problem.
- Do not include "low-confidence flag, defensive disavow" entries. Disavow is conservative; only flagged-by-research patterns belong.
- Do not promote any disavow file. [14]'s skip rule is enforced for all three.
- Do not encode vendor-native column names from Ahrefs (e.g., "SS" / "Spam Score") anywhere in [11]'s artifacts. [15] owns vendor provenance.
- Do not pre-adopt a `per-url-on-isolated-page` rule. It is candidate-pending-research; it enters `rules-adopted.md` only if the research finds direct GSC support for the isolated-spam-page-on-otherwise-clean-domain pattern.
- Do not call `disavow-tld-aggressive.txt` GSC-compatible until the exact upload-syntax token is pinned at transcript level.

## Deliverables

**Research contract (this `plan.md`):** the synthesis below names the source weighting, the rule shapes, and the verification gates that the implementation phase's research-execution workstream must satisfy.

**Research artifacts (first I-ready workstream — implementation-phase outputs of the planning contract):**
- `kit/disavow-rules/sources-considered.md` — every source pulled, with admissibility verdict.
- `kit/disavow-rules/rules-adopted.md` — split into `## Inclusion rules` and `## File-format rules`. Each rule has name, description, citation chain, applies-to filter, disavow-line format. File-format section is sourced exclusively from GSC.
- `kit/disavow-rules/rules-rejected.md` — patterns considered but rejected, with reasoning.

**Subroutine (`subroutines/analysis/disavow-tail-build/SUBROUTINE.md`):**

```yaml
inputs:
  - PRIMARY: raw/toxic-links.csv (from [16] toxicity-tiering; rows where Tier ∈ {1, 2, 3})
  - AUGMENTER A: LinkGradeFinding[] (from [15] ahrefs-spam-signals; grade=critical;
                  each finding carries a citation_chain field — [15] owns vendor provenance)
  - AUGMENTER B: patent-source-topicality findings (from [08])
  - kit/disavow-rules/rules-adopted.md
  - manifest.json (run path, site_slug, disavow_justification)
  - prior raw-run's disavow.txt (when present)
        path: seo/<site-slug>/backlink-pulls/<most-recent-prior-timestamp>/disavow.txt
        NOT: canonical pack (which never holds disavow files; see [14] non-promotion)
        override: optional --prior-disavow <explicit path> for analyst-saved-externally case
  - full backlinks export (for TLD-aggressive share computation)
intermediate_shape:
  DisavowCandidate {
    entry_type: "domain" | "url" | "tld";
    entry: string;
    source_ids: string[];   # e.g. ["[16]/toxic-links.csv#row-N", "[15]/<finding-id>"]
    rule_ids: string[];     # e.g. ["tier-3", "link-grade-critical-disavow"]
    confidence: "high" | "review-required";
    section: "tier-3" | "tier-1" | "tier-2"
           | "link-grade-critical" | "topicality-corroborated"
           | "tld-collapse" | "per-url-on-isolated-page";
  }
  All three output passes consume the same DisavowCandidate list. A single
  formatter owns lowercase-host normalization, protocol stripping for
  domain: lines, URL normalization for url lines, dedup key computation,
  rendered-line preservation, and GSC-format limit enforcement.
output_paths:
  - seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt                     # per-domain
  - seo/<site-slug>/backlink-pulls/<timestamp>/disavow-tld-aggressive.txt      # TLD-collapsed
  - seo/<site-slug>/backlink-pulls/<timestamp>/disavow-cumulative.txt          # union with prior raw-run
output_format: per kit/disavow-rules/rules-adopted.md `## File-format rules` section
side_effects:
  - writes the three output files
  - updates manifest.disavow_summary {
        per_domain_count, url_count, tld_aggressive_count, cumulative_count,
        disavow_paths,
        source_breakdown { tier_1, tier_2, tier_3,
                            link_grade_critical, topicality_corroborated,
                            per_url_on_isolated_page (if rule adopted) },
        justification_status,
        tld_syntax_status: "pinned" | "reviewer-only-fallback"
      }
failure_modes:
  - rules-not-found (BLOCK)
  - empty-toxic-tail (still emit header-only files; do not block)
  - prior-disavow-not-found-and-not-baseline (BLOCK so the cumulative file does not
        accidentally replace a real prior submission with an incomplete list;
        analyst confirms baseline status or supplies --prior-disavow override)
  - prior-disavow-malformed (BLOCK; analyst triages line-by-line; no silent skipping)
  - cumulative-line-limit-exceeded (BLOCK: cumulative file exceeds 100,000 lines)
  - cumulative-file-size-exceeded (BLOCK: cumulative file exceeds 2 MB)
  - per-url-line-length-exceeded (BLOCK on any URL > 2,048 chars)
  - tld-syntax-unresolved (NON-BLOCKING but explicit: when planning research could not
        pin Mueller's exact token, disavow-tld-aggressive.txt is emitted with a
        "REVIEWER-ONLY — not GSC-compatible until syntax verified" header banner)
```

**File-format rules (pinned to Google Search Central — singular authority):**

- Source: https://support.google.com/webmasters/answer/2648487
- Encoding: UTF-8 or 7-bit ASCII.
- Extension: `.txt`.
- Line forms: `domain:<host>` (full domain or subdomain) and bare URL lines.
- Comments: lines starting with `#`.
- Limits: max 100,000 lines, max 2 MB file size, max 2,048 chars per URL.
- Property scope: URL-prefix property only; analyst is responsible for property selection at upload time.
- Replacement semantics: a new upload at GSC REPLACES the entire previous disavow.

These are non-negotiable output rules and are verified by fixtures.

**Inclusion rules (adopted at planning, materialized at implementation):**

```
Rule: tier-based (PRIMARY — from [16] toxic-links.csv)
  Description: Disavow at the domain level for any row in toxic-links.csv where:
    - tier == 3 (sufficient on its own — direct spam, two-patent-supported), OR
    - tier in {1, 2} AND a corroborating signal (≥3 same-pattern same-domain
      links in the run window OR a same-domain LinkGradeFinding with grade=critical).
  Provenance: us-7603345, us-10235423, us-8577893, us-8407231, methodology document.
  Confidence: tier-3 → high; tier-1/2-corroborated → review-required.
  Disavow-line format: "domain:<host>"

Rule: link-grade-critical-disavow (AUGMENTER — from [15] LinkGradeFinding)
  (Renamed from `ss-critical`; [11] does NOT encode any vendor-native column name.
   [15] owns vendor provenance via LinkGradeFinding.citation_chain.)
  Description: Disavow at the link level for any LinkGradeFinding with grade=critical;
    promote to domain-level when ≥2 critical links share a referring domain.
  Provenance: rendered from finding.citation_chain into file headers; [11] does not
    re-research [15]'s vendor signals.
  Override: sponsored / UGC-tagged links from [15]'s baseline override are NOT emitted
    even when grade=critical (cited link types are not penalized under Google's spam guidance).
  Confidence: review-required.
  Disavow-line format: "domain:<host>" if domain-promoted; bare URL otherwise.

Rule: topicality-corroborated (AUGMENTER — from [08])
  Description: Disavow at the domain level when patent-source-topicality flags a finding
    AND the same domain appears in tier-based OR link-grade-critical-disavow buckets.
    Topicality alone does NOT disavow.
  Provenance: us-7603345 (phrase-based off-topic), us-10235423 (site-classification
    off-topic), methodology corroboration discipline.
  Confidence: review-required.
  Disavow-line format: "domain:<host>"

Rule: tld-collapse (STRUCTURAL — from Mueller March 2026 + methodology)
  Description: Collapse a TLD into a single TLD-disavow line when ≥5 toxic roots fall
    on the TLD AND toxic roots account for ≥95% of all observed roots on that TLD
    (in-window plus out-of-window from the full backlinks export).
  Provenance: John Mueller, March 2026 statements (ALM Corp transcript, Bluesky);
    methodology TLD_COLLAPSE_MIN_TOXIC=5, TLD_COLLAPSE_MIN_TOXIC_SHARE=0.95.
  Syntax token resolution: PENDING. Research-execution workstream pins the exact
    upload token (`domain:abc` vs `domain:.abc`) against Mueller's transcript-level
    wording. If pinned, the file is GSC-compatible. If unpinnable, the file emits with
    a REVIEWER-ONLY header banner.
  Output file: only `disavow-tld-aggressive.txt`. Per-domain `disavow.txt` never collapses.
  Suppression: per-domain lines on a collapsed TLD are NOT also emitted in the aggressive
    file — the collapse line replaces them.
  Confidence: review-required.

Candidate rule: per-url-on-isolated-page (PENDING RESEARCH)
  Description: When a single page on an otherwise clean referring domain is the only
    flagged signal, disavow at the URL level rather than the domain.
  Status: candidate. Enters `rules-adopted.md` only if research execution finds direct
    GSC support for the isolated-spam-page-on-otherwise-clean-domain pattern.
    Otherwise rejected to `rules-rejected.md`.
  Provenance gate: GSC documentation on disavow granularity must explicitly support
    URL-level disavow as the right granularity for an isolated spam page.
```

**Cumulative-file behaviour:**

```
Source path resolution:
  PRIOR_DISAVOW_PATH = the most recent prior raw-run's disavow.txt at
    seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt
  OR --prior-disavow <explicit path> override (analyst-saved-externally case)
  NOT the canonical pack ([14] forbids promoting any disavow file).

Baseline detection:
  IF no prior raw-run exists for this site_slug AND no --prior-disavow override:
    cumulative.txt = disavow.txt (per-domain content)
    header: "Baseline run. No prior raw-run disavow to merge."
  ELSE IF a prior raw-run exists but its disavow.txt is missing or unreadable
       AND no --prior-disavow override:
    BLOCK with prior-disavow-not-found-and-not-baseline.
    Analyst confirms baseline status or supplies --prior-disavow path.
  ELSE:
    PROCEED with merge.

Merge (subsequent runs):
  prior_lines    = parse(PRIOR_DISAVOW_PATH)
  this_run_lines = parse(this-run/disavow.txt)   # per-domain content, never collapsed
  union          = dedupe(prior_lines + this_run_lines)
                   dedup_key:    (line_type, lowercase host with protocol/path stripped)
                   rendered_line: first-seen textual form preserved for audit trail
                                  (so historical entries are not silently rewritten
                                  into a synthesized canonical form)
  sort           = section (tier-3 → tier-1 → tier-2 →
                            link-grade-critical → topicality-corroborated
                            → per-url-on-isolated-page if rule adopted)
                   then alphabetical within section
  header         = "Cumulative file. Submitting REPLACES all prior disavow rules at GSC.
                    Includes <N> prior entries plus <M> new entries from this run."
  + cumulative file's banner cross-references the prior submission's justification
    status recorded in the prior raw-run's disavow header (audit trail across runs).
```

**Justification banner:**

```
When manifest.disavow_justification.status != "justified":
  All three file headers prepend an explicit caveat banner:

  # CAVEAT: This run's justification status is <status> (<evidence>).
  # Mueller's stance (March 2026): disavow without manual-action /
  # known-PBN-history / coordinated-negative-SEO-surge evidence is
  # wasted analyst time. The analyst has chosen to override; review
  # carefully before submission.
```

The banner renders on all three files — including `disavow-cumulative.txt` (the file the analyst actually submits when prior history exists).

## Inputs reviewed

- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- Adjacent planning briefs in this issue family: [14] (promotion non-promotion contract), [15] (LinkGradeFinding shape, sponsored/UGC override, vendor provenance ownership), [16] (toxic-links.csv tier definitions), [08] (patent-source-topicality), [04] (justification-gate manifest block).
- `issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md` — inherited research artifact (cites Ahrefs, GSC, Mueller March 2026, Glenn Gabe GSQI case study, Ahrefs anchor-text study).
- Live worktree shape: `kit/`, `subroutines/`, `seo/` trees do not yet exist; this issue is defining contracts.
- Codex's primary-source citations during the planning round:
  - https://support.google.com/webmasters/answer/2648487 (GSC disavow help — file-format authority)
  - https://help.ahrefs.com/en/articles/2139339-does-ahrefs-have-a-spam-score-or-something-similar (Ahrefs has no predefined backlink spam score; vendor-naming risk)
  - https://searchengineland.com/googles-undocumented-method-to-disavow-a-whole-tld-471112 (SEL secondary report on Mueller's whole-TLD statement; cites `domain:abc` syntax)

## Findings (post-synthesis)

- The seed mandates research before drafting the implementation contract. Synthesis splits this into TWO halves: (1) the research CONTRACT (this `plan.md` — what to research, how to weight sources, what rule shapes to adopt) and (2) the research EXECUTION (first I-ready workstream — actually pulling sources and writing `kit/disavow-rules/` files). This resolves Codex's planning-vs-implementation ambiguity.
- GSC is the singular authority for file format. Inclusion rules can blend GSC, Ahrefs, the patent kit, and case-study sources. Format rules cannot.
- Ahrefs does not publish a generic backlink spam score. [11] consumes [15]'s normalized `LinkGradeFinding` and never references "SS" / "Spam Score" / any vendor-native column. [15] owns vendor provenance via `LinkGradeFinding.citation_chain`.
- The TLD-collapse rule has primary-source support (Mueller is GSC team) but its exact upload syntax is unresolved. The methodology used `domain:.<tld>`; SEL's secondary report cites `domain:abc`. Research execution must pin the token. Until pinned, the aggressive file ships with a reviewer-only banner.
- The cumulative-file prior-disavow source MUST be the prior raw-run's `disavow.txt`, not the canonical pack. [14] forbids promoting any disavow file, so the canonical pack never holds one. Reading from the canonical pack would be a contradiction.
- The `per-url-on-isolated-page` rule is candidate-only. Research execution either confirms it from GSC documentation on disavow granularity (which documents URL-level disavow as a granularity option) and adopts, or rejects to `rules-rejected.md`.
- Future `disavow_aggressiveness: aggressive` override is removed from this issue. YAGNI — the aggressive output file already exists for analyst review.

## Judge synthesis

Six real forks emerged between Claude's and Codex's positions. Resolved as follows:

1. **TLD-aggressive — GSC-compatible by contract or reviewer-only?** Merged. Mueller's statements are primary-tool-authority evidence; the file is not abandoned. But the exact upload syntax is undetermined between `domain:abc` and `domain:.abc`. Research execution must pin the token. If pinned, the file is GSC-compatible. If unpinnable, the file emits with a REVIEWER-ONLY header banner. Claude's framing wins on the upside (don't demote a real future-proofing capability); Codex's framing wins on the downside (don't claim compatibility without proof).

2. **`ss-critical` naming.** Codex (with Claude rebuttal accept). Rename to `link-grade-critical-disavow` everywhere. [15] emits `LinkGradeFinding` carrying its own `citation_chain`. [11] never references "SS" or any vendor-native column. Cross-reference back-edit to [15] follows.

3. **Planning vs implementation outputs for `kit/disavow-rules/`.** Codex with synthesis refinement. The planning step produces the research CONTRACT (this `plan.md`). The implementation step's first workstream EXECUTES the contract and materializes the kit files. P-synth → I-draft transition gates on contract approval, not on the kit files existing. I-ready first workstream gates on the kit files materializing before subroutine code lands.

4. **`per-url-on-isolated-page` rule — adopted or pending research?** Codex. Status: candidate-pending-research. Enters `rules-adopted.md` only if research execution finds direct GSC support for the isolated-spam-page-on-otherwise-clean-domain pattern.

5. **Future `disavow_aggressiveness` override path.** Codex. Removed entirely from this issue. The aggressive output file already exists; a named future override path with no current requirement violates YAGNI.

6. **Prior-disavow source path (cross-issue mismatch Codex caught).** Codex. Read from the prior raw-run's `disavow.txt` at `seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt`, NOT the canonical pack. Optional `--prior-disavow <path>` override for analyst-saved-externally case.

Plus three Claude-rebuttal-side improvements that Codex would accept (folded into the contract):

- **GSC as singular file-format authority.** `rules-adopted.md` splits into `## Inclusion rules` and `## File-format rules`. Format section sourced exclusively from https://support.google.com/webmasters/answer/2648487.
- **Typed `DisavowCandidate` intermediate.** All three output passes consume the same candidate list. A single formatter owns normalization, dedup keys, and limit enforcement.
- **Cumulative dedup KEY vs rendered LINE.** Dedup key is normalized; rendered line preserves first-seen textual form. Audit trail across runs is preserved.

Plus one Codex-rebuttal-side stricter rule Claude accepted:

- **Prior-disavow-not-found semantics.** Continue only when run is known to be baseline; otherwise BLOCK so the cumulative file cannot accidentally replace a real prior submission with an incomplete list.

## Decision

Approve the synthesized planning brief. Before P-synth → I-draft:

1. User reviews and approves this synthesis.
2. Implementation phase begins with research execution as its first workstream — materializing `kit/disavow-rules/sources-considered.md`, `rules-adopted.md` (split into Inclusion + File-format sections), `rules-rejected.md` per the contract here. The TLD syntax token MUST be pinned in this workstream (or the aggressive file ships reviewer-only).
3. Subroutine drafting begins after the kit files exist with substantive content.

## Detailed checklist

**Workstream A — Research execution (first I-ready workstream — implementation phase, gated by this plan).**
- [ ] Pull GSC disavow help (https://support.google.com/webmasters/answer/2648487). Record format limits, line forms, replacement semantics, property scope, manual-action caution. This is the ONLY admissible source for File-format rules.
- [ ] Pull Ahrefs official disavow guidance and the no-predefined-spam-score statement (https://help.ahrefs.com/en/articles/2139339).
- [ ] Pin Mueller's whole-TLD disavow syntax token at transcript level (ALM Corp transcript / Bluesky). Resolve `domain:abc` vs `domain:.abc`. If unpinnable, document the fallback and ship the aggressive file reviewer-only.
- [ ] Confirm or reject the `per-url-on-isolated-page` candidate rule against GSC documentation on disavow granularity.
- [ ] Read `kit/patent-reference/us-7603345.md`, `us-10235423.md`, `us-8577893.md`, `us-8407231.md` for relevant pattern hooks.
- [ ] Pull at least three case-study-backed third-party sources. Record verdicts.
- [ ] Identify and reject opinion-only sources. Record rejections in `rules-rejected.md`.
- [ ] Materialize `sources-considered.md`, `rules-adopted.md` (split sections), `rules-rejected.md`.

**Workstream B — Subroutine.**
- [ ] `subroutines/analysis/disavow-tail-build/SUBROUTINE.md` — reads PRIMARY (raw/toxic-links.csv), AUGMENTER A (LinkGradeFinding[] critical with citation_chain), AUGMENTER B (patent-source-topicality findings, corroboration-required), `kit/disavow-rules/rules-adopted.md`, prior raw-run's disavow.txt, manifest.json.
- [ ] Define the typed `DisavowCandidate` intermediate shape and the single formatter that owns normalization, dedup keys, and limit enforcement.
- [ ] Inclusion logic: tier-3 unconditional; tier-1/2 corroboration-required (≥3 same-pattern same-domain OR same-domain link-grade-critical); link-grade-critical sufficient (sponsored/UGC dropped); topicality corroboration-required.
- [ ] TLD-collapse logic: ≥5 toxic roots AND ≥95% toxic share against full backlinks export. Syntax token resolved per Workstream A; reviewer-only fallback when unresolved.
- [ ] `root_domain()` documented with two-level public suffixes (`co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`).
- [ ] Cumulative file source path: prior raw-run's `disavow.txt` (NOT canonical pack); `--prior-disavow` override path for analyst-saved-externally case.
- [ ] Cumulative dedup: KEY is (line_type, normalized lowercase host, stripped protocol/path); LINE preserves first-seen textual form for audit trail.
- [ ] Cumulative sort: section (tier-3 → tier-1 → tier-2 → link-grade-critical → topicality-corroborated → per-url-on-isolated-page if rule adopted) then alphabetical within section.
- [ ] All three file headers carry the master-cumulative warning and the GSC replacement-semantics statement.
- [ ] Justification banner renders on all three files when `manifest.disavow_justification.status != "justified"`.
- [ ] URL normalization documented (strip fragments; preserve path + selected query parameters).
- [ ] Empty-tail handling: header-only files for all three; non-blocking.
- [ ] GSC format limits enforced (UTF-8, max 100,000 lines, max 2 MB, max 2,048 chars per URL); cumulative blocks on overflow.
- [ ] `manifest.disavow_summary` populated with per_domain_count, url_count, tld_aggressive_count, cumulative_count, source_breakdown, justification_status, tld_syntax_status.
- [ ] `prior-disavow-not-found-and-not-baseline` BLOCKING failure mode documented.
- [ ] `prior-disavow-malformed` BLOCKING failure mode documented (no silent line skipping).

**Workstream C — Cross-issue back-edits.**
- [ ] [14]: promotion plan must explicitly exclude all three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`); smoke run injects all three and verifies non-promotion; phase wiring runs `analysis/disavow-tail-build` AFTER `analysis/toxicity-tiering` ([16]) and AFTER `analysis/ahrefs-spam-signals` ([15]).
- [ ] [15]: `LinkGradeFinding` records carry a `citation_chain` field. [15] owns vendor-source provenance. [11] consumes only the normalized shape and does not encode vendor-native column names. Sponsored/UGC override emitted on the same record.
- [ ] [04]: `prep/justification-gate` records `disavow_justification` block in manifest; this subroutine reads it for the caveat banner.

**Workstream D — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register the subroutine.

**Workstream E — Verification.**
- [ ] `kit/disavow-rules/` materialized with substantive content for all three files (sources-considered, rules-adopted with split sections, rules-rejected).
- [ ] No opinion-only source appears in `rules-adopted.md`.
- [ ] `rules-adopted.md` File-format section sourced exclusively from GSC.
- [ ] Inclusion section lists tier-based, link-grade-critical-disavow, topicality-corroborated, tld-collapse, plus per-url-on-isolated-page IF research confirmed it (otherwise the candidate is in rules-rejected.md).
- [ ] No reference to "Ahrefs SS" / "Spam Score" / vendor-native column names anywhere in [11]'s artifacts.
- [ ] Subroutine runs against fixture toxic-links.csv with seeded Tier 1/2/3 rows: per-domain `disavow.txt` produced with correct tier-grouped sections and source breakdown.
- [ ] TLD-aggressive: synthetic fixture with 5+ toxic roots on a fake `.test-pbn` TLD AND ≥95% toxic share triggers TLD collapse with the resolved syntax token. Commodity-TLD fixture (mixed clean+toxic on `.com`) does NOT collapse.
- [ ] If TLD syntax was unresolved at I-ready start: aggressive file emits with REVIEWER-ONLY header; fixture verifies the banner's presence.
- [ ] Cumulative: simulated second run reads prior raw-run's disavow.txt (not canonical pack) and unions correctly; dedup verified across normalization differences (`Bad-Example.com` vs `bad-example.com`); rendered-line preservation verified (first-seen textual form survives).
- [ ] First-run cumulative equals per-domain disavow; baseline header.
- [ ] Prior-disavow-not-found-and-not-baseline scenario blocks with the documented error.
- [ ] Prior-disavow-malformed scenario blocks with the documented error.
- [ ] Subroutine runs on clean baseline (no toxic links): header-only files for all three; no error.
- [ ] All three files live at `seo/<site-slug>/backlink-pulls/<timestamp>/`, never elsewhere.
- [ ] [14]'s smoke test confirms non-promotion of all three disavow files.
- [ ] Caveat banner renders on all three files when `manifest.disavow_justification.status != "justified"`.
- [ ] Sponsored / UGC findings from [15] dropped before candidate list (verified with synthetic fixture containing both critical-grade and sponsored-tagged links).
- [ ] Topicality without corroboration does NOT enter disavow (verified with synthetic fixture).
- [ ] `manifest.disavow_summary` populated with counts and source breakdown.
- [ ] Cumulative line-limit overflow simulation blocks with `cumulative-line-limit-exceeded`.
- [ ] GSC format limits verified by fixture (per-URL char count overflow blocks; line count overflow blocks; file-size overflow blocks).
- [ ] `LinkGradeFinding.citation_chain` rendered in disavow file headers without [11] re-researching.

## Acceptance criteria

This sub-issue lands when:

1. `kit/disavow-rules/` populated per the research contract here, with `rules-adopted.md` split into Inclusion and File-format sections.
2. Every adopted rule has provenance from admissible sources; File-format rules sourced exclusively from GSC.
3. No opinion-piece sources entered the kit. No vendor-native column names from Ahrefs entered any artifact.
4. `subroutines/analysis/disavow-tail-build` exists, registered, produces three GSC-aware disavow files: `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`.
5. The typed `DisavowCandidate` intermediate is implemented; a single formatter owns normalization, dedup keys, and limit enforcement.
6. Outputs write to the raw run folder only; [14]'s promotion explicitly skips all three.
7. The 4-tier toxic-links CSV from [16] is the primary source. [15]'s normalized `LinkGradeFinding` (no vendor-native naming in [11]) and [08]'s topicality findings are augmenters.
8. The TLD-collapse rule's exact upload syntax token is pinned at transcript level; if unpinnable, the aggressive file ships with a REVIEWER-ONLY header banner.
9. Cumulative file source is the prior raw-run's `disavow.txt`, not the canonical pack; `--prior-disavow` override path documented.
10. Cumulative dedup distinguishes KEY (normalized) from rendered LINE (first-seen preserved).
11. Master-cumulative warning baked into all three file headers.
12. Justification banner renders on all three files when status != "justified".
13. `prior-disavow-not-found-and-not-baseline` and `prior-disavow-malformed` block the run.
14. `per-url-on-isolated-page` rule appears in `rules-adopted.md` IFF research confirmed it; otherwise in `rules-rejected.md`.
15. `LinkGradeFinding.citation_chain` field is provided by [15] and rendered in disavow headers.

## Done means

The blueprint produces a `disavow.txt` plus a cumulative file the user can submit to GSC. The rules are auditable: any future maintainer reads `kit/disavow-rules/rules-adopted.md`, sees the Inclusion vs File-format split, sees which sources support each rule, and sees what was considered and rejected. The files live in the raw run folder; none are promoted. The TLD-aggressive variant either ships GSC-compatible (syntax pinned) or reviewer-only (with explicit banner). [11] is insulated from any future change in [15]'s underlying vendor signal.

## Addendum log

- 2026-04-29: Imported from parent seed. Initial planning brief drafted. Cross-reference: [14] must explicitly skip `disavow.txt` in its promotion list.
- 2026-04-29: Cross-reference back-edit from new sub-issue [15] backlink-audit-link-grading. The disavow builder must consume BOTH `patent-source-topicality` findings AND `ahrefs-spam-signals` LinkGradeFinding[]. `kit/disavow-rules/rules-adopted.md` adopts a new SS-based rule: "Disavow at the link level for any LinkGradeFinding with grade=critical; promote to domain-level disavow when multiple critical links share a referring domain."
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and the user-provided methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`). Five material changes: (1) The 4-tier toxic-links CSV (Tier 1 / Tier 2 / Tier 3 from [16]) is now the PRIMARY disavow source, not [08]'s patent-source-topicality. SS-critical findings ([15]) and topicality findings ([08]) are augmenters. (2) Disavow output is now THREE files: per-domain, TLD-aggressive, cumulative. (3) The TLD-collapse rule is adopted from John Mueller's March 2026 statements plus the methodology's `disavow_build.py` thresholds. (4) Master-cumulative warning baked into all three file headers. (5) `kit/disavow-rules/rules-adopted.md` gains the new tier-based, SS-based, topicality, and TLD-collapse rules.
- 2026-05-03: Planning synthesis written. Six forks resolved: (1) TLD-aggressive merged with conditional fallback — research execution pins Mueller's exact upload-syntax token, ships GSC-compatible if pinned, reviewer-only banner if not; (2) `ss-critical` → `link-grade-critical-disavow` everywhere, [15] owns vendor provenance via LinkGradeFinding.citation_chain; (3) planning-vs-implementation outputs split — research CONTRACT lives in this plan.md, research EXECUTION is the first I-ready workstream; (4) `per-url-on-isolated-page` moved to candidate-pending-research; (5) future `disavow_aggressiveness` override removed from issue; (6) prior-disavow source path corrected to prior raw-run's disavow.txt, not canonical pack. Three Claude-rebuttal improvements folded in: GSC singular file-format authority with rules-adopted.md Inclusion/File-format split; typed DisavowCandidate intermediate with single formatter; cumulative dedup KEY vs rendered LINE distinction. One Codex-rebuttal stricter rule accepted: prior-disavow-not-found-and-not-baseline blocks. Cross-issue back-edits to [14] (non-promotion of all three files), [15] (LinkGradeFinding.citation_chain field, vendor provenance ownership), [04] (justification block) named explicitly. Issue root advances P-draft → P-synth pending user approval.

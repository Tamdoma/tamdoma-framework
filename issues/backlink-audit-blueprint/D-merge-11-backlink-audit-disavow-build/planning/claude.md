# Position

This sub-issue is unusual because the planning phase has homework. The seed explicitly directs consult-issue to perform primary-source research before drafting the implementation contract. That's the integrity move — disavow guidance has shifted historically (post-Penguin Google's stance is much more conservative than 2014 SEO advice), and the rules adopted in `kit/disavow-rules/` need to reflect current authority, not folklore.

I take three positions:

1. **The research pass produces three artifacts, not one.** `sources-considered.md`, `rules-adopted.md`, `rules-rejected.md`. The rejected file is the most important — it documents what we looked at and chose not to adopt, so future maintainers don't re-litigate every six months. Most kits don't capture this; this one must.

2. **Conservative-by-default rule synthesis.** A pattern enters `rules-adopted.md` only if ≥2 admissible sources support it OR the patent kit directly supports it via `us-7603345` / `us-10235423`. Single-source patterns go to `rules-rejected.md` with the reasoning "single source, not corroborated." This default matches modern Google guidance (which is itself conservative) and prevents the kit from over-disavowing on weak evidence.

3. **The disavow files are the only artifacts in the run that are intentionally NOT promoted.** The seed names this rule and it must propagate to [14]. The disavow files are user-action artifacts (the user submits them to GSC); promoting them to the canonical pack would muddy the canonical pack's purpose (analysis deliverable, not user-action artifact). The non-promotion contract extends to ALL THREE disavow output files (see position 4). Cross-reference must be explicit in [14]'s plan.

4. **Three output files, not one.** The methodology's analysis is structural: Google Search Console replaces the entire prior disavow on each upload, which means the analyst needs (a) `disavow.txt` (per-domain, this-run-only — the safe reference); (b) `disavow-tld-aggressive.txt` (TLD-collapsed where the rule applies — the future-proof variant for analyst review); (c) `disavow-cumulative.txt` (this-run union'd with the prior canonical run's disavow — what the analyst actually submits if they have an existing disavow). Producing only one file forces the analyst to merge by hand, which is exactly where audit drift creeps in across quarters.

5. **The 4-tier toxic-links CSV from [16] is the PRIMARY disavow source. [15]'s SS-critical findings and [08]'s patent-source-topicality are augmenters.** The original plan had [08]'s topicality as the primary source. The methodology's tier classification is more authoritative: Tier 3 is patent-grounded direct spam (sufficient on its own); Tier 1 and Tier 2 require corroboration from [15] SS-critical OR ≥3 same-pattern same-domain links in the run window. Topicality alone (without tier or SS corroboration) does NOT enter disavow under the new contract — which is a tightening of the conservative-default rule, not a loosening. The original "≥2 admissible sources or patent kit" discipline still applies and now binds across three input streams.

6. **The TLD-collapse rule is structural, not advisory.** When ≥5 toxic roots fall on a TLD AND ≥95% of all observed roots on that TLD (in-window plus out-of-window) are toxic, the analyst gets a `domain:.<tld>` line that pre-empts the rest of the network. The 95% share rule is what protects commodity TLDs (`.com`, `.org`, `.net`) from accidentally collapsing — they're hostile environments full of toxic links AND legit links, and the share threshold ensures only PBN-dominated TLDs (`.win`, `.shop` in some networks) collapse. The rule is documented in `kit/disavow-rules/rules-adopted.md` with provenance from John Mueller's March 2026 statements (verified via ALM Corp transcript) and the methodology's own thresholds. It is NOT a hand-tuned heuristic.

The traps on this sub-issue:

- The temptation to skip the research pass and synthesise rules from "what seems sensible." That's exactly the failure mode the seed prevents. The methodology document is now an inherited research artifact (it cites Ahrefs, Google Search Central, Mueller, Glenn Gabe's GSQI case study, Ahrefs' anchor-text study) — but the consult-issue planning round still verifies and extends rather than starting from scratch.
- Treating the cumulative file as optional decoration. It is the file the analyst submits, and getting its dedup/sort logic right is the difference between "submitted clean cumulative disavow" and "accidentally re-disavowed entries that were on the prior submission with different normalisation." Dedup MUST be lowercase-host-normalised, not literal-line-equality.
- Letting topicality enter disavow without corroboration. The methodology specifically tightened against this; a future seed that wants topicality alone to be sufficient re-introduces the false-positive risk.

# Recommended Direction

**Research pass deliverables** (planning step, before any subroutine code):

```
kit/disavow-rules/
  sources-considered.md       # every source pulled, with verdict
  rules-adopted.md            # final rule set, each with citation chain
  rules-rejected.md           # patterns considered + reasons rejected
```

**`sources-considered.md` shape:**

```markdown
# Sources considered for disavow rule synthesis

## Admissible primary authorities

### Ahrefs official disavow guidance
- URL: https://...
- Pulled: 2026-04-29
- Verdict: primary-authority
- Key claims:
  - [direct quote 1]
  - [direct quote 2]

### Google Search Central — "When to disavow links"
- URL: https://...
- Pulled: 2026-04-29
- Verdict: primary-authority
- Key claims:
  - [direct quote 1]

## Admissible case-study-backed publications

### [Publication name] — [article title]
- URL: ...
- Author: ...
- Published: ...
- Verdict: case-study-backed (cites [study/dataset] with n = ...)
- Key claims:
  - [direct quote 1]

## Inadmissible (opinion-only)

### [Publication] — [article title]
- URL: ...
- Verdict: opinion-rejected
- Reason: opinion-only, no citation to dataset or case study.
```

**`rules-adopted.md` shape:**

```markdown
# Adopted disavow rules

## Rule: tier-based (PRIMARY — from [16] toxic-links.csv)
- Description: Disavow at the domain level for any row in toxic-links.csv where:
  - tier == 3 (sufficient on its own — direct spam, two-patent-supported), OR
  - tier in {1, 2} AND a corroborating signal (≥3 same-pattern same-domain
    links in the run window OR a same-domain Ahrefs SS critical finding).
- Provenance:
  - Patent kit: us-7603345 (Tier 3 phrase-based spam detection)
  - Patent kit: us-10235423 (Tier 3 site-classification spam)
  - Patent kit: us-8577893 (Tier 1/2 reference-context anchor patterns)
  - Patent kit: us-8407231 (Tier 1 surge clusters)
  - Methodology: buffaloexterminators.com-toxic-link-methodology_2026-04-29.md
- Applies-to filter: rows from raw/toxic-links.csv (Tier ≠ 0)
- Disavow-line format: "domain:<host>"

## Rule: ss-critical (AUGMENTER — from [15] LinkGradeFinding)
- Description: Disavow at the link level for any LinkGradeFinding with
  grade=critical; promote to domain-level when ≥2 critical links share a
  referring domain.
- Provenance:
  - kit/ahrefs-signal-reference/ (Ahrefs SS spec, single primary-source signal)
  - Patent kit: us-7603345 (corroborates spam-signal aggregation pattern)
- Applies-to filter: LinkGradeFinding[] where grade == "critical"
- Disavow-line format: "domain:<host>" if domain-promoted; "<full-url>" otherwise
- Override: sponsored / UGC links from [15]'s baseline override are NOT
  emitted (cited link types are not penalised under Google's spam guidance).

## Rule: topicality-corroborated (AUGMENTER — from [08])
- Description: Disavow at the domain level when patent-source-topicality flags
  a finding AND the same domain appears in tier-based OR ss-critical buckets.
  Topicality alone (without tier or SS corroboration) does NOT disavow.
- Provenance:
  - Patent kit: us-7603345 (phrase-based off-topic spam)
  - Patent kit: us-10235423 (site-classification off-topic)
  - Methodology: corroboration discipline (single-source patterns rejected)
- Applies-to filter:
  - patent-source-topicality findings AND
  - finding.referring_domain in {tier_based.domains ∪ ss_critical.domains}
- Disavow-line format: "domain:<host>"

## Rule: tld-collapse (STRUCTURAL — from Mueller March 2026 + methodology)
- Description: Collapse a TLD into a single "domain:.<tld>" line when
  ≥5 toxic roots fall on the TLD AND toxic roots account for ≥95% of all
  observed roots on that TLD (in-window plus out-of-window).
- Provenance:
  - John Mueller, March 2026 statements (ALM Corp transcript and Bluesky)
  - Methodology: TLD_COLLAPSE_MIN_TOXIC=5, TLD_COLLAPSE_MIN_TOXIC_SHARE=0.95
- Applies-to filter: TLDs where both thresholds satisfied
- Disavow-line format: "domain:.<tld>" with comment listing toxic-root sample
                       plus stray legit roots
- Suppression: per-domain lines on a collapsed TLD are NOT also emitted in
  disavow-tld-aggressive.txt — the collapse line replaces them.
- Output file: only `disavow-tld-aggressive.txt`. The per-domain
  `disavow.txt` always emits per-domain lines (never collapsed) so the
  analyst can compare both views.

## Rule: per-url-disavow-on-isolated-spam-page-on-otherwise-clean-domain
- Description: When a single page on an otherwise clean referring domain
  is the only flagged signal, disavow at the URL level rather than domain.
- Provenance: Google Search Central guidance on disavow granularity.
- Applies-to filter: candidate where referring_domain has ≤1 toxic finding
  and >5 non-toxic links from the same domain.
- Disavow-line format: "<full-url>" (URL normalisation: strip fragments;
  preserve path + selected query parameters).
```

**`rules-rejected.md` shape:**

```markdown
# Patterns considered and rejected

## Pattern: defensive disavow of any anchor on DR < 30 sites
- Source(s): [single SEO blog]
- Reason for rejection: single source, opinion-only, conflicts with Google
  Search Central guidance that disavow should be used only when manual
  spam action is documented or strong evidence of harmful patterns exists.
  Adoption would over-disavow legitimate low-authority editorial citations.

## Pattern: anchor-text-density-based disavow
- Source(s): [some publications]
- Reason for rejection: anchor-text density is a target-domain pattern,
  not a referring-domain quality signal; disavow tool operates on referring
  domains/URLs, not anchors.
```

**Subroutine logic:**

```
# Inputs
Read raw/toxic-links.csv from [16] toxicity-tiering.              # PRIMARY
Read LinkGradeFinding[] critical from [15] ahrefs-spam-signals.   # AUGMENTER A
Read patent-source-topicality findings from [08].                 # AUGMENTER B
Read kit/disavow-rules/rules-adopted.md.
Read manifest.json (site_slug, run path, disavow_justification).
Read prior canonical pack's disavow.txt if present
  (.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/disavow.txt).

# Pass 1 — disavow.txt (per-domain, this-run-only, safe variant)
candidates = []
for row in toxic-links.csv:
  if row.tier == 3:
    candidates.append((row.referring_domain, "tier-3", row.evidence))
  elif row.tier in (1, 2):
    if has_corroboration(row, ss_critical_findings):
      candidates.append((row.referring_domain, f"tier-{row.tier}", row.evidence))
for finding in ss_critical_findings:
  if finding is sponsored or finding is ugc:
    continue   # baseline override from [15]
  if finding.referring_domain not in {c[0] for c in candidates}:
    candidates.append((finding.referring_domain, "ss-critical", finding.evidence))
for finding in topicality_findings:
  if has_tier_corroboration(finding, toxic_links_csv) or
     has_ss_corroboration(finding, ss_critical_findings):
    if finding.referring_domain not in {c[0] for c in candidates}:
      candidates.append((finding.referring_domain, "topicality-corroborated",
                         finding.evidence))

# Group by source for header reporting; emit GSC lines, sorted by section
write seo/<site-slug>/backlink-pulls/<timestamp>/disavow.txt

# Pass 2 — disavow-tld-aggressive.txt (apply collapse rule)
roots_by_tld = group_candidates_by_tld(candidates)
all_roots_by_tld = group_full_export_by_tld(full_backlinks_export)
for tld in roots_by_tld:
  toxic = roots_by_tld[tld]
  total = all_roots_by_tld[tld]
  if len(toxic) >= 5 AND len(toxic) / len(total) >= 0.95:
    suppress per-domain lines on this tld
    emit single "domain:.<tld>"
    comment: list toxic-root sample + stray legit roots (so analyst can verify)
write seo/<site-slug>/backlink-pulls/<timestamp>/disavow-tld-aggressive.txt

# Pass 3 — disavow-cumulative.txt (union with prior canonical run)
prior_lines = parse(prior_disavow) if prior canonical pack exists else []
this_run_lines = parse(this-run/disavow.txt)   # always per-domain, never collapsed
union = dedupe_by_normalised_entry(prior_lines + this_run_lines)
sort by section: tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated,
                 then alphabetical within section
header: "Cumulative file. Submitting REPLACES all prior disavow rules at GSC.
         Includes <N> prior entries plus <M> new entries from this run."
if first run (no prior pack):
  cumulative = this_run.disavow.txt
  header: "Baseline run. No prior canonical disavow to merge."
write seo/<site-slug>/backlink-pulls/<timestamp>/disavow-cumulative.txt

# Side-effect — manifest summary
update manifest.json with:
  disavow_summary: {
    per_domain_count: <int>,
    tld_aggressive_count: <int>,
    cumulative_count: <int>,
    disavow_paths: [...],
    source_breakdown: {
      tier_1: <int>, tier_2: <int>, tier_3: <int>,
      ss_critical: <int>, topicality_corroborated: <int>
    }
  }

# Empty-toxic-tail handling
if candidates == []:
  emit header-only files for all three with comment "no candidates flagged this run".
  manifest summary records zero counts. Do not block.

# Cumulative-line-limit handling
if len(union) > 100000 OR file size > 2 MB:
  block with cumulative-line-limit-exceeded.
  Surface to analyst; do not silently truncate.
```

**File format** (GSC-compatible, all three files):

```
# Backlink portfolio audit — disavow candidates (per-domain | TLD-aggressive | cumulative)
# Generated: 2026-04-29T...
# Run: <run_id>
# Justification: <disavow_justification.status>: <evidence>
#   (CAVEAT banner inserted only when status != "justified")
# Sources: kit/disavow-rules/rules-adopted.md
#   - 4-tier toxicity classifier ([16] toxic-links.csv): N entries
#   - Ahrefs SS critical ([15] LinkGradeFinding): M entries
#   - Patent-source-topicality ([08] findings, corroborated only): K entries
# Submit to: https://www.google.com/webmasters/tools/disavow-links-main
# WARNING: A new upload to Google Search Console REPLACES the entire previous disavow.
# Always submit the cumulative file (disavow-cumulative.txt) when re-uploading,
# OR maintain your own master cumulative file outside this run folder.

# Tier 3 — direct spam (Telegram, vendor blurbs, content scrapes)
domain:bad-example1.com
domain:bad-example2.net

# Tier 1 — exact-match keyword anchors (corroborated by SS-critical or ≥3 same-pattern)
domain:surge-pbn-1.win
domain:surge-pbn-2.win

# Tier 2 — programmatic concatenations (context-fingerprint repetition)
domain:concat-pbn-1.com

# Ahrefs SS critical (augmenter findings, not redundant with above)
domain:ss-critical-only.com

# Topicality (augmenter, requires tier or SS corroboration)
domain:off-topic-1.info

# specific URLs flagged (per-URL rule)
http://otherwise-fine-site.com/spammy-page.html
```

GSC format limits: UTF-8, max 100,000 lines, max 2 MB, max 2,048 chars per URL. The cumulative file blocks the run with `cumulative-line-limit-exceeded` if the union would exceed limits — analyst must triage.

**TLD collapse rule:**

```yaml
TLD_COLLAPSE_MIN_TOXIC: 5            # at least 5 toxic roots on the TLD
TLD_COLLAPSE_MIN_TOXIC_SHARE: 0.95   # toxic share of all observed roots on the TLD

evaluation:
  scope: roots seen anywhere in full backlinks export (in-window + out-of-window)
  share computation: |
    toxic_share = |toxic_roots_on_tld| / |all_roots_on_tld|
  collapse_emits: domain:.<tld> with comment listing toxic-root sample
                   plus stray legit roots
  output_file: only disavow-tld-aggressive.txt; per-domain disavow.txt
               never collapses

root_domain():
  - strip leading subdomains
  - handle two-level public suffixes explicitly:
      co.uk, co.za, com.au, com.br, com.mx, co.in
  - beyond two-level suffixes: last two parts of dotted hostname
  - list documented in subroutine; not user-configurable per run
```

The 95% share rule protects commodity TLDs. `.com` rarely collapses because legit roots are abundant; `.win` or `.shop` PBN networks do collapse because their toxic share approaches 100%. The collapsed-TLD comment names the toxic sample (so the analyst sees what triggered) and the stray legit roots (so the analyst can verify the call before submission).

**Cumulative file behaviour:**

```
On first run (no prior canonical pack):
  cumulative.txt = disavow.txt (per-domain content)
  header: "Baseline run. No prior canonical disavow to merge."

On subsequent runs:
  prior      = parse(canonical-pack/disavow.txt)
  this_run   = parse(this-run/disavow.txt)
  union      = dedupe_by_normalised_entry(prior + this_run)
  normalisation: lowercase host before comparison; preserve first-seen
                 textual line for the human reviewer
  sort: section (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated)
        then alphabetical within section
  header: "Cumulative file. Submitting REPLACES all prior disavow rules at GSC.
           Includes <N> prior entries plus <M> new entries from this run."
```

The cumulative file lives in the run folder, NOT in the canonical pack. [14]'s promotion explicitly excludes it. Promoting it would shadow the prior canonical run's disavow with each new run, which would lose the audit trail of "what changed across runs."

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

The banner renders on all three files — including `disavow-cumulative.txt` (the file the analyst actually submits). The cumulative file's banner additionally references the prior submission's justification recorded in the prior run's disavow header (audit trail across runs).

# Risks

- **Research pass shortcut.** Tempting to skip the research, write "use Ahrefs guidance" once, and call it done. Mitigation: this sub-issue's planning phase doesn't exit P-draft until `sources-considered.md`, `rules-adopted.md`, `rules-rejected.md` all exist with substantive content. Both consultants verify the research happened.

- **Rule over-fitting to the canonical fixture.** If the rules are tuned to fire exactly on the fixture's seeded off-topic cluster, they'll be brittle on real data. Mitigation: rules are derived from authorities, then tested against the fixture; the fixture confirms the rule fires correctly, but the rule's source is the research, not the fixture.

- **`disavow.txt` accidentally promoted.** A future change to [14]'s promotion list could include `disavow.txt`. Mitigation: [14]'s plan explicitly enumerates the skipped artifacts; [14]'s acceptance test injects a `disavow.txt` into the run and confirms it does NOT appear in the promoted pack.

- **Modern guidance shift.** Google may relax or tighten disavow guidance after this kit ships. Mitigation: `sources-considered.md` records the date each source was pulled. Future maintenance includes re-pulling and updating the kit; the seed's "manual review every six months" stance applies here too.

- **Empty disavow output confusing the user.** A clean baseline produces header-only files for all three; the user might think the files are broken. Mitigation: each header explicitly says "no candidates flagged this run" so the empty files are self-documenting.

- **TLD collapse over-reach.** A maintainer relaxes the 95% share threshold to "70%" thinking it makes the rule more useful. It actually makes commodity TLDs collapse on legitimate diversity. Mitigation: thresholds live in `kit/disavow-rules/rules-adopted.md` with explicit provenance from Mueller and the methodology. Threshold changes require a new admissible source and consultant review — they're not knob twists.

- **Cumulative file dedup drift.** Prior canonical disavow has `domain:Bad-Example.com`; this run produces `domain:bad-example.com`. Naïve dedup keeps both. Mitigation: cumulative dedup normalises entries to lowercase host before comparison; preserves whichever line came first textually for the human reviewer.

- **Cumulative file size limits.** A long-running portfolio audit accumulates disavow entries across years; eventually the cumulative file approaches 100,000 lines or 2 MB. Mitigation: subroutine blocks with `cumulative-line-limit-exceeded` and surfaces the error to the analyst, who triages by removing entries that have been re-crawled and confirmed dead. The blueprint does not silently truncate.

- **Justification banner missing on the file the analyst submits.** The analyst's eye goes to `disavow-cumulative.txt` (the submission file). If the banner only renders on `disavow.txt`, an unjustified-with-override run sneaks through. Mitigation: the banner renders on ALL THREE files when status != "justified". The cumulative file's banner additionally notes that prior submissions' justifications are recorded in the prior run's disavow header.

- **Topicality enters disavow without corroboration.** A future seed wants topicality on its own to be sufficient; this would re-introduce the false-positive risk the methodology specifically tightened against. Mitigation: the rules-adopted contract explicitly requires topicality corroboration, and the subroutine logic enforces it at compute time. A change here requires a blueprint version bump.

- **Sponsored / UGC links emitted as disavow candidates.** [15]'s baseline override says cited link types (`sponsored`, `ugc`) are not penalised under Google's spam guidance. Mitigation: the subroutine drops sponsored/UGC findings before they reach the candidate list — even when SS critical. Override is documented in the rules-adopted ss-critical rule.

- **Per-URL disavow leakage.** If a per-URL line includes query parameters or fragments that the user does not want disavowed, the rule's `disavow-line-format` must specify URL normalisation. Mitigation: subroutine documents URL normalisation rule (strip fragments, preserve path + selected query parameters).

- **Conservative default disagreeing with future user need.** A user who wants aggressive disavow has to override per-target. Mitigation: per-target manifest can declare `disavow_aggressiveness: aggressive`, which is a documented override path; that branch in the subroutine reads a different rule set from `kit/disavow-rules/aggressive/` if present. Out of scope for this sub-issue but the override path is named.

# Simpler Alternative

Skip the research pass and use heuristics. Rejected — explicitly forbidden by the seed.

A second simpler alternative: produce only domain-level disavow, never per-URL. Rejected because per-URL is the correct response to "isolated spam page on an otherwise clean domain" pattern, which is one of the rules that should land if research supports it.

A third simpler alternative: combine `disavow-tail-build` with [08]'s `patent-source-topicality`. Rejected because the topicality detector is general (used for all topicality findings, including the team report's flag list); disavow is downstream, narrower, and rule-driven.

A fourth simpler alternative: produce only `disavow.txt` and let the analyst merge by hand for cumulative submission. Rejected because hand-merging across quarters is exactly where audit drift creeps in (entries with different normalisation, missing entries from a forgotten run, mistakes in the tier-section sort order). The cumulative file is the integrity contract, not a convenience.

A fifth simpler alternative: skip the TLD-aggressive variant — analysts can collapse manually. Rejected because the threshold computation requires the full backlinks export (in-window plus out-of-window), which the analyst doesn't have at hand. The blueprint has the data; the blueprint should produce the variant.

# Checklist

**Research pass (planning step before subroutine drafting)**
- [ ] Pull Ahrefs official disavow guidance. Record in `sources-considered.md`.
- [ ] Pull Google Search Central disavow guidance. Record.
- [ ] Read `kit/patent-reference/us-7603345.md` and `us-10235423.md`. Record relevant pattern hooks.
- [ ] Pull at least three case-study-backed third-party sources. Record verdicts.
- [ ] Identify and reject opinion-only sources. Record rejections in `rules-rejected.md`.
- [ ] Synthesize `rules-adopted.md` with conservative default (≥2 sources OR patent kit support).

**Subroutine**
- [ ] `subroutines/analysis/disavow-tail-build/SUBROUTINE.md` — reads PRIMARY (raw/toxic-links.csv from [16]), AUGMENTER A (LinkGradeFinding[] critical from [15]), AUGMENTER B (patent-source-topicality findings from [08], corroboration-required), and `kit/disavow-rules/rules-adopted.md`. Produces THREE GSC-compatible files: `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`.
- [ ] Subroutine logic: Tier 3 emitted unconditionally; Tier 1/2 require corroboration (≥3 same-pattern same-domain OR same-domain SS-critical); topicality requires tier or SS corroboration; sponsored/UGC findings dropped before candidate list.
- [ ] TLD-collapse logic implemented: ≥5 toxic roots AND ≥95% toxic share evaluated against full backlinks export (in-window + out-of-window). Collapse only emits in `disavow-tld-aggressive.txt`.
- [ ] `root_domain()` documented with two-level public suffixes (`co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`).
- [ ] Cumulative file logic: first-run baseline = per-domain content; subsequent runs union with prior canonical pack's `disavow.txt`; dedup normalises hosts to lowercase before comparison; sort by section then alphabetical.
- [ ] All three file headers carry the master-cumulative warning ("A new upload to GSC REPLACES the entire previous disavow").
- [ ] Justification banner renders on all three files when `manifest.disavow_justification.status != "justified"`.
- [ ] URL normalisation rule documented (strip fragments; preserve path + selected query parameters).
- [ ] Empty-tail handling: header-only files for all three, no error.
- [ ] GSC format limits enforced (UTF-8, max 100,000 lines, max 2 MB, max 2,048 chars per URL); cumulative blocks with `cumulative-line-limit-exceeded` if exceeded.
- [ ] `manifest.disavow_summary` populated with counts and source breakdown.
- [ ] Per-target manifest override path named (out of scope for implementation here, but documented).

**Cross-reference to [14]**
- [ ] [14]'s plan must explicitly exclude all three disavow files (`disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`) from promotion.
- [ ] [14]'s smoke run injects all three files and verifies none of them are promoted.
- [ ] [14]'s phase wiring runs `analysis/disavow-tail-build` AFTER [16]'s `analysis/toxicity-tiering` (which produces the primary CSV input) and AFTER [15]'s `analysis/ahrefs-spam-signals` (which produces the SS-critical augmenter findings).

**Cross-reference to [04]**
- [ ] [04]'s `prep/justification-gate` records `disavow_justification` block in manifest; this subroutine reads it and renders the caveat banner when status != "justified".

**Registration**
- [ ] Run `meta-update-skill-subroutines` to register the subroutine.

**Verification**
- [ ] `kit/disavow-rules/` has all three research files (sources-considered, rules-adopted, rules-rejected) with substantive content.
- [ ] No opinion-only source appears in `rules-adopted.md`.
- [ ] All five canonical rules present in `rules-adopted.md` (tier-based, ss-critical, topicality-corroborated, tld-collapse, per-url-on-isolated-page) with explicit provenance.
- [ ] Subroutine runs against fixture toxic-links.csv with seeded Tier 1/2/3 rows: per-domain `disavow.txt` produced with correct tier-grouped sections and source breakdown.
- [ ] TLD-aggressive: synthetic fixture with 5+ toxic roots on a fake `.test-pbn` TLD AND ≥95% toxic share triggers TLD collapse. Commodity-TLD fixture (mixed clean+toxic on `.com`) does NOT collapse.
- [ ] Cumulative: simulated second run reads prior canonical pack's `disavow.txt` and unions correctly; dedup verified across normalisation differences (`Bad-Example.com` vs `bad-example.com`); sort order verified (tier-3 → tier-1 → tier-2 → ss-critical → topicality-corroborated).
- [ ] First-run cumulative equals per-domain disavow; header note confirms baseline.
- [ ] Subroutine runs on clean baseline (no toxic links), produces header-only files for all three, no error.
- [ ] All three files live at `seo/<site-slug>/backlink-pulls/<timestamp>/`, never elsewhere.
- [ ] [14]'s smoke test confirms non-promotion of all three disavow files.
- [ ] When `manifest.disavow_justification.status != "justified"`, all three file headers carry an explicit caveat banner.
- [ ] Sponsored / UGC findings from [15] are dropped before candidate list (verified with synthetic fixture containing both critical-grade and sponsored-tagged links).
- [ ] Topicality without corroboration does NOT enter disavow (verified with synthetic fixture: a topicality finding on a domain with no tier or SS signal must not appear in any output file).
- [ ] `manifest.disavow_summary` populated with counts and source breakdown.
- [ ] Cumulative line-limit overflow simulation: synthetic fixture exceeding 100,000 lines blocks the run with `cumulative-line-limit-exceeded`.

**Sign-off prerequisites**
- [ ] Both consultants completed the research pass (verified by content of `sources-considered.md`); methodology document acknowledged as inherited research artifact.
- [ ] Both consultants agree the five-rule shape (tier-based primary, ss-critical augmenter, topicality-corroborated augmenter, tld-collapse structural, per-url-on-isolated-page).
- [ ] Both consultants agree the three-file output contract (per-domain, TLD-aggressive, cumulative) and the file format with master-cumulative warning.
- [ ] Both consultants agree the non-promotion contract for all three files.
- [ ] Both consultants agree the corroboration discipline (Tier 1/2 needs corroboration; topicality needs tier or SS corroboration; sponsored/UGC dropped).
- [ ] User approves before I-draft.

## Rebuttal Addendum

Codex's position is largely converging with mine — agreement on the big shape (raw-folder-only, [16] primary, three-file output, cumulative semantics, justification banner, sponsored/UGC override, topicality-corroborated). The disagreements are sharpenings, not redirects. I take three of Codex's corrections, push back on one with a concrete fix instead, and add one place where my brief carries detail Codex's misses.

**Accept (Codex's planning corrections that tighten my brief):**

1. **GSC as the singular authority for file format.** Codex is right that my brief blends "rule synthesis" (which links to disavow) with "file format" (GSC's upload contract) under one heading. These are separable concerns and should split inside `kit/disavow-rules/rules-adopted.md`:
   - `## Inclusion rules` — the five rules I named (tier-based, link-grade-critical, topicality-corroborated, tld-collapse, per-url-on-isolated-page).
   - `## File-format rules` — sourced exclusively from Google Search Central (https://support.google.com/webmasters/answer/2648487): UTF-8 or 7-bit ASCII, `.txt` extension, `domain:<host>` and bare-URL line forms, `#` comment lines, max 2,048 chars per URL, max 100,000 lines, max 2 MB file, replacement-on-reupload semantics, URL-prefix property scope.
   My brief implies these but does not pin them to GSC. Pinning closes a drift path where a future maintainer reads a third-party guide and silently changes the format. Update `rules-adopted.md` shape and the verification checklist to require fixtures for each format limit.

2. **Drop "Ahrefs SS" from [11]'s contract entirely.** Codex caught a real source problem. Ahrefs' current help page (https://help.ahrefs.com/en/articles/2139339) says Ahrefs does not publish a predefined backlink spam score — the "SS" vocabulary I inherited from [15] is either legacy or a conflation with Site Explorer filter columns (DR, organic traffic, outgoing external links). [11] must not encode any vendor-native column name. Concrete change:
   - Rename the rule `ss-critical` → `link-grade-critical-disavow` everywhere in [11]'s plan, subroutine contract, and verification checklist.
   - Require [15] to emit `LinkGradeFinding` records carrying their own `citation_chain` field (Codex's recommendation). [11] renders the citation chain in disavow file headers without doing [15]'s vendor research.
   - File header reporting becomes "Link-grade critical findings ([15] LinkGradeFinding): M entries" instead of "Ahrefs SS critical".
   This insulates [11] from any future change in [15]'s underlying detection source. Cross-reference back-edit to [15] follows from this rebuttal.

3. **Introduce a typed `DisavowCandidate` intermediate before string rendering.** Codex's recommendation is the right architectural move and I accept it as a planning-shape decision (not as TypeScript implementation now). My pseudocode treats the candidate list as a list of ad-hoc tuples and goes straight to file writes in three passes. A typed intermediate (`entry_type` ∈ {domain, url, tld}; `entry`; `source_ids[]`; `rule_ids[]`; `confidence` ∈ {high, review-required}; `section`) does three things my brief silently relied on:
   - One formatter owns lowercase-host normalisation, protocol stripping, dedup keys, and line/file/URL limits — preventing the three output passes from each implementing string formatting independently.
   - The `confidence` field maps Tier 3 / link-grade-critical → `high`, Tier 1/2-corroborated and topicality-corroborated → `review-required`, exposing inclusion strength to the file header without a new override knob.
   - The TLD-collapse pass becomes a filter+aggregate over the same candidate list, not a parallel rendering path.
   Add this to the planning brief as the canonical shape the implementation plan must carry.

**Push back (one place where Codex over-corrects):**

4. **TLD-aggressive should NOT default to reviewer-only — pin the syntax instead.** Codex argues that because Google's static help page doesn't document whole-TLD disavow syntax, the file should be labeled reviewer-only unless syntax is independently validated. The framing is too conservative. Mueller's March 2026 statements (verified through the ALM Corp transcript AND Bluesky, not only the Search Engine Land secondary report) are themselves primary-tool-authority evidence — Mueller is the GSC team, his statement that whole-TLD disavow works through the uploader is on par with the help page. SEL is the secondary citation; Mueller is the primary source.

   That said, Codex caught a concrete bug I have to fix. The SEL summary cited by Codex says Mueller's syntax is `domain:abc` (NO leading dot). My brief has `domain:.<tld>` (WITH leading dot). One of these is wrong. The right move is not to demote the file to reviewer-only — it is to resolve the syntax token at planning time. Concrete additions to the planning research pass:
   - Resolve `domain:abc` vs `domain:.abc` against Mueller's exact wording at transcript level (not paraphrase or SEL gloss).
   - Record the resolved syntax in `rules-adopted.md` with the transcript citation AND the methodology's threshold values.
   - Add a fixture that pins the resolved syntax against expected output bytes; if a GSC uploader test harness becomes available later, swap the byte-level fixture for an upload round-trip test.
   - Until the planning research pass resolves the token, mark the rule entry `Status: pending-syntax-resolution` so I-draft does not exit until the token is pinned.

   With the syntax pinned, the TLD file remains GSC-compatible by contract. Demoting to reviewer-only gives up a future-proofing capability the methodology has primary-source evidence to support; Codex's simpler alternative of shipping only two files defers a deliverable Mueller's statement directly justifies. The corroboration is in the data Codex already cited — it just changes the scope from "reviewer-only" to "validate then ship."

**Add (one place Codex's brief is silent but mine isn't):**

5. **Cumulative dedup must distinguish dedup KEY from rendered LINE.** Codex's checklist says "lowercase hostname" for normalisation and "Define dedupe keys by normalized entry type and normalized entry value." Correct on the key. Silent on the rendering. My brief carries the deeper distinction:
   - The dedup key is normalised (lowercase host, stripped protocol, no fragment) so `domain:Bad-Example.com` and `domain:bad-example.com` collapse to one entry.
   - The rendered line in `disavow-cumulative.txt` preserves the first-seen textual form so the audit trail across runs reads as the historical entry, not a synthesised canonical line.
   This matters when a prior canonical disavow predates a normalisation change in the formatter — without preserving the first-seen line, every cumulative file looks like the prior history was rewritten. Add this distinction to `rules-adopted.md` under file-format rules: `dedup_key` is computed; `rendered_line` is the first textual occurrence.

**Where Codex and I converge — the synthesis should preserve all of these without re-litigation:**

- Raw-folder-only for all three files; [14]'s promotion exclusion names all three.
- [16]'s `raw/toxic-links.csv` is the primary disavow source; [15]'s normalized link-grade findings and [08]'s topicality are augmenters.
- Tier 3 sufficient on its own; Tier 1/2 require corroboration (≥3 same-pattern same-domain OR same-domain link-grade-critical); topicality requires tier or link-grade corroboration.
- Sponsored / UGC low-risk override from [15] survives — those findings are dropped before the candidate list even when their grade is critical.
- Cumulative file is the upload candidate when prior canonical disavow exists; baseline header when no prior canonical pack.
- Caveat banner on all three files when `manifest.disavow_justification.status != "justified"` — including the cumulative file the analyst actually submits.
- Empty-toxic-tail behavior emits header-only files for all three with explanatory comments; non-blocking.
- `manifest.disavow_summary` populated with counts and source breakdown including the renamed `link_grade_critical` source.

**One small accept I want to flag explicitly:** Codex's prior-disavow-not-found behavior is stricter than mine and safer. My brief continues with a manifest note when the prior canonical pack is missing. Codex says: continue ONLY when the run is known to be baseline (no prior canonical pack ever existed); otherwise BLOCK so the cumulative file does not accidentally replace a real prior upload with an incomplete list. Accept Codex's stricter rule. The subroutine should distinguish "first run, baseline" (continue, header notes baseline) from "prior canonical pack exists but its disavow.txt is unreadable or missing" (block). Add this to the failure modes block.

**Net.** Three direct accepts (GSC format authority; rename `ss-critical` → `link-grade-critical-disavow`; typed `DisavowCandidate` intermediate). One push back with a concrete fix (TLD syntax — pin the token at planning, do not default to reviewer-only). One addition Codex's brief misses (cumulative dedup key vs rendered line). Plus one stricter accept on prior-disavow-not-found semantics. The synthesis pass should fold all of these into `plan.md` and update the `rules-adopted.md` shape, the subroutine input/output contract, and the verification checklist accordingly.

## Addendum Log

- 2026-04-29: Initial independent planning position written from the parent seed. Research pass artifacts are deliverables of this planning round.
- 2026-04-29: Cross-reference back-edit from new sub-issue [16] backlink-audit-toxicity-tiering and the user-provided methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`). The methodology is treated as an inherited research artifact: it cites Ahrefs, Google Search Central, John Mueller's 2026 statements (verified via ALM Corp transcript and Bluesky), Glenn Gabe's GSQI case study, and Ahrefs' anchor-text study. The research pass already has half the work done by the methodology — the consult-issue planning round verifies and extends, rather than starting from scratch. Three structural changes follow: (1) Disavow output expands from one file to THREE: `disavow.txt` (per-domain, this-run-only), `disavow-tld-aggressive.txt` (TLD-collapsed where applicable), `disavow-cumulative.txt` (this-run union'd with prior canonical run's disavow). The cumulative file resolves Google's "replaces previous disavow on each upload" behaviour. (2) Disavow source priority shifts: [16]'s 4-tier toxic-links CSV is now PRIMARY; [15]'s SS-critical findings and [08]'s topicality findings are augmenters. The original position's rule synthesis discipline (≥2 admissible sources OR patent kit support) extends to all three sources. (3) `kit/disavow-rules/rules-adopted.md` adopts a tier-based rule (Tier 3 sufficient on its own — direct spam, two-patent-supported; Tier 1/2 require corroboration), the SS-based rule (already from [15]), the topicality rule (now requires corroboration), and the TLD-collapse rule (≥5 toxic AND ≥95% toxic share, from Mueller March 2026). The original three positions still hold: research pass produces three artifacts; conservative-by-default rule synthesis; disavow files are NOT promoted by [14]. The non-promotion contract extends to all three new output files. Disavow file headers also surface `manifest.disavow_justification.status` from [04]'s justification-gate as a caveat banner when the status is not "justified".
- 2026-04-29: Body propagated per QA audit. Position now carries six numbered points (added three: three-output-files, primary-source-shift-to-[16], structural-TLD-collapse-rule); the trap section names cumulative-as-decoration and topicality-without-corroboration as additional traps. Recommended Direction's Subroutine logic is now a full three-pass implementation (per-domain → TLD-aggressive → cumulative) reading toxic-links.csv as PRIMARY, LinkGradeFinding[] critical as AUGMENTER A (sponsored/UGC dropped), and topicality findings as AUGMENTER B (corroboration-required); File format example shows the master-cumulative warning baked into headers; TLD collapse rule, cumulative file behaviour, and justification banner each have dedicated subsections. `rules-adopted.md` shape now enumerates five canonical rules (tier-based primary, ss-critical augmenter, topicality-corroborated augmenter, tld-collapse structural, per-url-on-isolated-page). Risks added TLD over-reach, cumulative dedup drift, cumulative size limits, banner missing on submission file, topicality-without-corroboration, and sponsored/UGC override. Simpler Alternative gained two more rejected options (single-file-handed-merged, skip-TLD-aggressive). Checklist Subroutine/Cross-reference/Verification/Sign-off all rewritten for three-file outputs, TLD collapse, cumulative dedup, justification banner, sponsored/UGC override, and corroboration discipline.
- 2026-05-03: Rebuttal addendum written against Codex's independent planning position only (Codex's pending rebuttal addendum was not read). Three direct accepts: (1) GSC is the singular file-format authority — `rules-adopted.md` splits into `## Inclusion rules` and `## File-format rules` sourced exclusively from https://support.google.com/webmasters/answer/2648487; (2) drop "Ahrefs SS" vocabulary from [11] entirely — rename `ss-critical` → `link-grade-critical-disavow`, require [15] to emit `LinkGradeFinding.citation_chain` for header rendering, cross-reference back-edit to [15] follows; (3) introduce a typed `DisavowCandidate` intermediate (entry_type | entry | source_ids | rule_ids | confidence | section) before string rendering, owned by a single formatter. One push back with concrete fix: TLD-aggressive should NOT default to reviewer-only — Mueller's March 2026 statements are primary-tool-authority on par with the help page; the right move is to pin the exact syntax token (`domain:abc` vs `domain:.abc`) at planning time against the transcript-level wording, mark the rule entry `Status: pending-syntax-resolution` until pinned, and add a byte-level fixture. One addition Codex's brief misses: cumulative dedup must distinguish dedup KEY (normalised lowercase host) from rendered LINE (first-seen textual form preserved for audit trail). One stricter accept on prior-disavow-not-found semantics: continue only when the run is known to be baseline; otherwise block. Convergence preserved on raw-folder-only, [16] primary, three-file output, sponsored/UGC override, topicality-corroborated, caveat banner on all three files, empty-tail handling.

# Implementation Plan — 11 backlink-audit-disavow-build

## Inherited Intent Snapshot

**Requested change.** Execute the approved planning synthesis at `../planning/plan.md`: materialize `kit/disavow-rules/` from primary-source research, then build `subroutines/analysis/disavow-tail-build` to produce three Google-Search-Console-aware disavow files. Apply the cross-issue back-edits to [14], [15], and [04] named in the planning brief. Land a Phase 0 dependency-alignment gate first to surface stale main-body language in [14]/[15] and to verify [04]/[08] live paths before any subroutine code is drafted.

**Execution outcome sought.** Six phases complete and verified:
- Phase 0. Dependency-alignment audit for [14], [15], [04], [08] complete; stale main-body sections catalogued for Phase 3 rewrite; absent dependencies marked blocked with user acknowledgement.
- Phase 1 (Workstream A). `kit/disavow-rules/sources-considered.md`, `rules-adopted.md` (with `## Inclusion rules` and `## File-format rules` sections), `rules-adopted.yaml` machine-companion file, and `rules-rejected.md` exist with substantive, research-derived content.
- Phase 2 (Workstream B). `subroutines/analysis/disavow-tail-build/SUBROUTINE.md` registered, reading PRIMARY [16] / AUGMENTER A [15] / AUGMENTER B [08], producing `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt` at `seo/<site-slug>/backlink-pulls/<timestamp>/`. Strict build order: types → formatter → kit reader → candidate builder → render passes → manifest writer → failure modes → banner.
- Phase 3 (Workstream C). Cross-issue back-edits applied as ONE coordinated commit. [14]'s and [15]'s authoritative main-body sections rewritten (not appended). [04] confirmed.
- Phase 4 (Workstream D). Subroutine registered via `meta-update-skill-subroutines`.
- Phase 5 (Workstream E). All fixtures green; reviewer-agent grep checklist clean; reviewer-agent QA pass approved.

**Why this implementation matters now.** Planning synthesis is approved. The disavow file is a user-facing deliverable; the rest of the audit blueprint cannot ship a complete user-action artifact without [11]'s output. The cumulative file is the file the analyst submits to GSC; bugs there are irreversible at the upload boundary.

**Constraints and exclusions.** All inherited from `../planning/plan.md`. Highlights:
- All three output files write to the raw run folder only; [14]'s promotion explicitly skips all three.
- File-format rules sourced exclusively from GSC (https://support.google.com/webmasters/answer/2648487).
- `[11]` does not encode any vendor-native column name from Ahrefs. `[15]` owns vendor provenance via `LinkGradeFinding.citation_chain`.
- Future `disavow_aggressiveness: aggressive` override is out of scope.
- The `per-url-on-isolated-page` rule enters `rules-adopted.md` IFF research execution finds direct GSC support; otherwise it is rejected to `rules-rejected.md`. The subroutine consumes the rule conditionally end-to-end (no dead branches).
- The TLD-collapse rule's exact upload-syntax token (`domain:abc` vs `domain:.abc`) MUST be pinned at transcript level during Phase 1; if unpinnable, `disavow-tld-aggressive.txt` ships with a REVIEWER-ONLY header banner and `manifest.disavow_summary.tld_syntax_status = "reviewer-only-fallback"`.
- The kit's runtime-readable contract is `rules-adopted.yaml`. The markdown is human-authoritative; the YAML is machine-authoritative; the two are kept in sync by an explicit Workstream A check.
- `--prior-disavow` is a subroutine input argument, NOT a manifest field. Its supplied path is validated under the same GSC line-form rules and recorded in `manifest.disavow_summary.prior_disavow_source` for audit trail.
- Provenance discipline: each adopted rule cites a precise source (URL + retrieval date + page/transcript section) plus a short compliant excerpt where wording materially constrains the rule. No long verbatim source-text dumps in framework artifacts.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The typed `DisavowCandidate` intermediate plus a single formatter is the canonical shape — do not let the three output passes implement string formatting independently. Build the formatter with isolated unit tests BEFORE any render pass exists.

**Execution trigger.** Implementation synthesis lands. User approves I-synth → I-ready transition. Implementation begins with Phase 0 (dependency-alignment audit).

## Implementation scope

In scope:

- Six phases (Phase 0 dependency audit, Phase 1 research execution, Phase 2 subroutine, Phase 3 cross-issue back-edits, Phase 4 registration, Phase 5 verification) per `## Ordered execution structure`.
- Materializing the three `kit/disavow-rules/` markdown files plus the `rules-adopted.yaml` machine-companion file at I-ready start.
- Implementing the typed `DisavowCandidate` intermediate plus the single formatter that owns lowercase-host normalization, protocol stripping, dedup keys, rendered-line preservation, GSC-format limit enforcement (counting all emitted lines including comments, headers, banners), and line-form validation.
- Implementing all three output renderers as filter+sort+map passes over the same `DisavowCandidate[]` — no string formatting in render passes.
- Implementing per-renderer filtering so per-domain `disavow.txt` and `disavow-cumulative.txt` consume only `entry_type ∈ {domain, url}`; TLD candidates only surface in `disavow-tld-aggressive.txt`.
- Implementing the deterministic prior-run discovery algorithm.
- Implementing the documented failure modes including the new `prior-run-ambiguous` and `rules-yaml-malformed` failure modes.
- Implementing `manifest.disavow_summary` with the full breakdown specified in the planning brief plus the `prior_disavow_source` field for `--prior-disavow` audit trail.

Out of scope:

- Promotion of any disavow file ([14] forbids).
- Disavow submission to GSC (user submits manually).
- Re-pull verification after submission (separate run of the blueprint).
- Future `disavow_aggressiveness: aggressive` override (removed from the issue per planning synthesis Fork 5).
- Per-target manifest rule-set override.

## Non-goals

- Do not invent rules. Every adopted rule must trace to an admissible source per the planning brief's source-weighting hierarchy.
- Do not encode vendor-native Ahrefs column names anywhere in [11]'s artifacts. `[15]` owns vendor provenance.
- Do not promote any disavow file. [14]'s skip rule is enforced for all three.
- Do not pre-adopt the `per-url-on-isolated-page` rule before research execution confirms GSC support.
- Do not call `disavow-tld-aggressive.txt` GSC-compatible until the exact upload-syntax token is pinned at transcript level.
- Do not silently truncate or skip lines. Limit overflows and malformed prior input must BLOCK with named failure modes.
- Do not silently strip the justification banner to fit a near-limit cumulative file. Banner verbosity that pushes a file over the GSC line/size limit BLOCKS the run.
- Do not pollute the kit with long verbatim source text. Each adopted rule cites a precise source plus a short compliant excerpt where the wording materially constrains the rule.
- Do not parse free-form markdown at runtime for rule definitions. The runtime contract is the YAML companion; the markdown is human-authoritative narrative.

## Deliverables

**Research kit (Phase 1 — Workstream A).**
- `kit/disavow-rules/sources-considered.md` — every source pulled with admissibility verdict and retrieval date.
- `kit/disavow-rules/rules-adopted.md` — `## Inclusion rules` (tier-based, link-grade-critical-disavow, topicality-corroborated, tld-collapse, plus per-url-on-isolated-page IFF research-confirmed) and `## File-format rules` (sourced exclusively from GSC). Human-authoritative narrative.
- `kit/disavow-rules/rules-adopted.yaml` — machine-authoritative structured shape mirroring the markdown. Stable rule IDs, adoption status, citations, applies-to filters, conditional-state fields. Workstream A includes a sync check between markdown and YAML.
- `kit/disavow-rules/rules-rejected.md` — patterns considered but rejected, with reasoning.

**Subroutine (Phase 2 — Workstream B).**
- `subroutines/analysis/disavow-tail-build/SUBROUTINE.md` per the inputs/intermediate/outputs/failure-modes contract in `../planning/plan.md`, plus the deterministic prior-run discovery algorithm and the `--prior-disavow` input-vs-manifest distinction.
- The typed `DisavowCandidate` intermediate plus the single formatter implementation.
- The three render passes (per-domain → TLD-aggressive → cumulative).
- Manifest `disavow_summary` writer including `prior_disavow_source` field.

**Cross-issue back-edits (Phase 3 — Workstream C, single coordinated commit).**
- [14] planning brief: authoritative-section rewrite (not addendum-only). Non-promotion list explicitly enumerates `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`. Promoted-artifact list current. Smoke run injects all three. Phase wiring runs `analysis/disavow-tail-build` AFTER `analysis/toxicity-tiering` AFTER `analysis/ahrefs-spam-signals`. Cumulative testing reads prior raw-run `disavow.txt`, never canonical pack.
- [15] planning brief: authoritative-section rewrite. `LinkGradeFinding` schema gains `citation_chain` field. [15] owns vendor-source provenance. [11] consumes only the normalized shape. Sponsored/UGC override emitted on the same record. No remaining "Ahrefs SS" / "spam score" language describing this as a direct disavow input.
- [04] planning brief: confirms `prep/justification-gate` records the `disavow_justification` block this subroutine reads.

**Registration (Phase 4 — Workstream D).**
- `meta-update-skill-subroutines` runs and registers the subroutine.

**Verification (Phase 5 — Workstream E).**
- All fixtures from `## Ordered execution structure` Phase 5 green.
- Reviewer-agent grep checklist returns expected results (zero hits on the forbidden-pattern greps).
- Reviewer-agent QA pass approves.

## Risks

Severity-ordered.

- **CRITICAL: Cumulative file dedup or sort drift loses prior history.** The user-facing irreversible damage path. A future change collapses entries that should remain distinct, or rewrites historical lines into a synthesized canonical form. Mitigation: dedup-key vs rendered-line distinction enforced by formatter unit tests; cumulative fixtures assert the prior textual form survives; sort order tested against expected output bytes.
- **CRITICAL: Prior-disavow source path silently shifts to canonical pack.** A future maintainer "fixes" the cumulative reader to point at `.spec/shared/deliverables/.../disavow.txt`, contradicting [14]'s non-promotion contract. Mitigation: subroutine source carries explicit comment naming the contract; path-resolution function asserts the constructed path matches `seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt`; smoke fixture verifies no read attempt against the canonical-pack path; reviewer-agent grep for the canonical-pack path string in the subroutine source.
- **CRITICAL: Prior-run discovery ambiguity creates a partial cumulative file.** Two raw-run folders tie on parsed timestamp, or a folder name fails to parse, and the subroutine picks an arbitrary one. The resulting cumulative file replaces a real prior submission with an incomplete list. Mitigation: deterministic algorithm — parse all folder names as ISO-8601 timestamps; ignore unparseable; sort descending; pick first with readable `disavow.txt`. If two parse to the same timestamp → BLOCK with `prior-run-ambiguous`. Fixture asserts the BLOCK fires.
- **HIGH: Dependent-contract drift.** [14] and [15] main bodies still describe the old contract (Ahrefs SS as primary, fewer non-promotion items, canonical-pack disavow source). A maintainer reading those briefs during Phase 1/2 may "reconcile" by pulling old contract back into [11]. Mitigation: Phase 0 dependency-audit catalogues stale sections explicitly; Phase 3 rewrites authoritative sections (not just addendum logs); reviewer-agent grep checklist re-verifies after Phase 3.
- **HIGH: [04] / [08] not visible as live issue roots in the worktree.** Codex's independent pass found these are not present under `issues/backlink-audit-blueprint/`. Mitigation: Phase 0 verifies live paths. If [04] / [08] do not exist, mark as `blocked: cross-issue brief absent` and surface to the user before Phase 1 starts. Do not proceed past Phase 0 silently.
- **HIGH: Phase 1 quality gate too soft.** Files exist but cite paraphrases or long verbatim source-text dumps instead of precise attribution + short compliant excerpts. Mitigation: gate-review acceptance test is provenance quality — every adopted rule has URL + retrieval date + page/transcript section + short compliant excerpt where wording materially constrains the rule. No long verbatim source dumps in framework artifacts. Reviewer-agent reviews the kit before Phase 2 starts.
- **HIGH: Runtime markdown parsing fragility.** A harmless prose edit in `rules-adopted.md` breaks subroutine behavior. Mitigation: machine contract is `rules-adopted.yaml`; markdown is narrative. Workstream A includes a sync check (rule IDs match between md and yaml; conditional-state fields consistent). New `rules-yaml-malformed` BLOCKING failure mode added for kit-reader robustness.
- **HIGH: TLD syntax cannot be pinned at transcript level.** Mueller's exact wording may not be recoverable. Mitigation: ship `disavow-tld-aggressive.txt` with the REVIEWER-ONLY banner and `manifest.disavow_summary.tld_syntax_status = "reviewer-only-fallback"`. Both branches (pinned and reviewer-only) covered by fixtures.
- **HIGH: `per-url-on-isolated-page` conditional logic dies if Phase 1 rejects it.** Mitigation: kit reader returns the adopted rule set; candidate builder branches on rule presence; manifest source-breakdown emits the field only when the rule is adopted. Fixtures cover both states. Reviewer-agent grep verifies no dead URL-emission code path.
- **HIGH: Sponsored / UGC findings leak into disavow.** A future change processes findings AFTER candidate construction, missing the drop. Mitigation: filter is the FIRST step of the AUGMENTER A reader, before candidates are built. Fixture asserts neither type appears in any output file.
- **MEDIUM: Three render passes drift into independent string formatters.** Mitigation: formatter built and unit-tested in isolation BEFORE render passes; reviewer-agent grep for string-formatting patterns in render-pass source.
- **MEDIUM: `root_domain()` public-suffix gaps.** Documented two-level suffix list (`co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`); beyond this, last two parts of the dotted hostname. Mitigation: documented in source comments and SUBROUTINE.md; fixture cases for each documented suffix; if a real PSL parser becomes available, adopt it.
- **MEDIUM: GSC line/file-size limits do not include comments and banners in the maintainer's mental model.** A maintainer thinks the 100,000-line limit applies only to disavow rule lines and lets headers grow unbounded. Mitigation: formatter counts ALL emitted lines (comments, headers, banners, blank separators) against the 100,000 limit and ALL bytes against the 2 MB limit. Fixture: cumulative content + verbose justification banner pushes file over 2 MB → BLOCKS with `cumulative-file-size-exceeded`.
- **MEDIUM: Justification banner verbosity silently strips to fit.** Mitigation: formatter has no "drop banner to fit" branch. The banner-pushes-over-limit fixture verifies the BLOCK fires; reviewer-agent grep verifies no banner-stripping logic exists.
- **MEDIUM: Cumulative line-limit silent truncate.** Mitigation: explicit BLOCKING failure mode `cumulative-line-limit-exceeded`; fixture exceeds the limit; subroutine source carries comment "do not silently truncate — block and surface to analyst."
- **MEDIUM: TLD-collapse contamination of per-domain or cumulative outputs.** Mitigation: per-domain `disavow.txt` and `disavow-cumulative.txt` consume only `entry_type ∈ {domain, url}` candidates. TLD candidates only surface in `disavow-tld-aggressive.txt`. Fixture asserts per-domain and cumulative outputs contain no `domain:.<tld>` lines.
- **MEDIUM: `--prior-disavow` override input validation.** Mitigation: file-existence check, readability check, size ≤ 2 MB, line-form validation under the same GSC line-form rules (`#`-comments, `domain:<host>`, bare URL). Reject malformed input as `prior-disavow-malformed` BLOCK. Override path recorded in `manifest.disavow_summary.prior_disavow_source` for audit trail.
- **MEDIUM: [15]'s `LinkGradeFinding.citation_chain` schema not yet in place.** Cross-issue ordering risk. Mitigation: Phase 2 uses synthetic citation_chain in fixtures; integration test gated on [15]'s schema shipping; document the contract in SUBROUTINE.md so [15]'s implementer knows what to emit.
- **LOW: Reviewer-only banner on aggressive file ignored by analyst.** Mitigation: banner is prominent, top of file, all-caps prefix.
- **LOW: Empty-tail header-only files confused for broken output.** Mitigation: each header explicitly says "no candidates flagged this run." Self-documenting.
- **LOW: GSC help page contents change after the kit ships.** Mitigation: `sources-considered.md` records retrieval date per source; the kit is re-pulled and updated as part of normal blueprint maintenance.
- **LOW: Fixture overreach.** Fixtures should be tied to actual repo surfaces, not invent a parallel test universe. Mitigation: every fixture references a concrete subroutine entry point; fixtures live under the repo's existing test convention.

## Ordered execution structure

```
Phase 0          Phase 1        Phase 2          Phase 3        Phase 4    Phase 5
[deps audit] →  [research] →  [subroutine] →  [back-edits] →  [register] → [verify]
                kit + yaml    types→formatter   one             meta-       fixtures+
                companion     first, then       coordinated     update      grep+QA
                              render passes     commit
```

**Phase 0 — Dependency-alignment audit.**

0.1. Verify live paths under `issues/backlink-audit-blueprint/` for [14], [15], [04], [08]. Record presence/absence.
0.2. For [14] and [15], grep `plan.md` main bodies for stale language: `"Ahrefs SS"`, `"spam score"`, canonical-pack disavow paths, narrow non-promotion lists. Record exact line locations.
0.3. For [04] / [08] — if absent, mark dependency `blocked: cross-issue brief absent` in this plan's risk register and surface to the user. If present, note exact path.
0.4. Compile a Phase 3 rewrite list: file path, section heading, current language, target language. This is the input to Phase 3.

Phase 0 gate: live-path inventory recorded; stale-section list ready for Phase 3; [04]/[08] dependencies confirmed or explicitly blocked with user acknowledgement.

**Phase 1 — Research execution (Workstream A).**

1.1. Pull GSC disavow help (https://support.google.com/webmasters/answer/2648487). Record format limits, line forms, replacement semantics, property scope, manual-action caution, retrieval date. SOLE source for File-format rules.
1.2. Pull Ahrefs official disavow guidance and the no-predefined-spam-score statement.
1.3. Pin Mueller's whole-TLD disavow syntax token at transcript level (ALM Corp transcript, Bluesky). Resolve `domain:abc` vs `domain:.abc`. If unpinnable, document the fallback and set the conditional rule field in `rules-adopted.yaml` to `tld_syntax_status: reviewer-only-fallback`.
1.4. Confirm or reject the `per-url-on-isolated-page` candidate rule against GSC documentation on disavow granularity. Record the verdict in `rules-adopted.yaml` as `per_url_on_isolated_page: { adopted: true | false }`.
1.5. Read `kit/patent-reference/us-7603345.md`, `us-10235423.md`, `us-8577893.md`, `us-8407231.md`.
1.6. Pull at least three case-study-backed third-party sources. Record verdicts.
1.7. Identify and reject opinion-only sources to `rules-rejected.md`.
1.8. Materialize `sources-considered.md`, `rules-adopted.md` (split sections), `rules-adopted.yaml` (machine-authoritative companion), `rules-rejected.md`.
1.9. Sync check: every rule ID in `rules-adopted.md` appears in `rules-adopted.yaml` and vice versa. Conditional-state fields consistent. Provenance citations present in both.

Phase 1 gate: kit files exist with substantive content; provenance-quality test passes (precise source citation per adopted rule, no long verbatim source dumps); `rules-adopted.md` File-format section sourced exclusively from GSC; `rules-adopted.yaml` parses cleanly; sync check passes.

**Phase 2 — Subroutine (Workstream B).**

Strict build order:

2.1. Define typed `DisavowCandidate { entry_type, entry, source_ids[], rule_ids[], confidence, section }`. Unit tests for type construction.
2.2. Implement the single formatter: lowercase host normalization, protocol stripping for domain lines, URL normalization (strip fragment, preserve path + selected query), dedup key computation `(entry_type, normalized host)`, rendered-line preservation (first-seen textual form), GSC limit enforcement (count ALL emitted lines including comments/headers/banners against 100,000; count all bytes against 2 MB), per-URL-line-length enforcement (2,048 chars), line-form validation (`#`-comment, `domain:<host>`, bare URL only). Unit tests against a table of inputs covering each rule, public-suffix edge cases, dedup collisions, GSC limit overflows, banner-pushes-over-limit case.
2.3. Implement kit reader. Read `rules-adopted.yaml` (the runtime contract). NOT the markdown. Return adopted rule set with conditional-state fields. `rules-not-found` BLOCK fixture verified. `rules-yaml-malformed` BLOCK fixture verified.
2.4. Implement candidate builder reading PRIMARY [16] toxic-links.csv (rows where Tier ∈ {1, 2, 3}); tier-3 unconditional, tier-1/2 corroboration-required (≥3 same-pattern same-domain OR same-domain link-grade-critical).
2.5. Implement AUGMENTER A reader for [15] `LinkGradeFinding[]` critical, with sponsored/UGC dropped FIRST, `citation_chain` carried into source_ids.
2.6. Implement AUGMENTER B reader for [08] `patent-source-topicality` findings with corroboration check (tier OR link-grade only).
2.7. Implement deterministic prior-run discovery: enumerate `seo/<site-slug>/backlink-pulls/*/`; exclude current run folder; parse names as ISO-8601 timestamps; ignore unparseable; sort descending; pick first with readable `disavow.txt`. Tied timestamps → BLOCK with `prior-run-ambiguous`. No prior runs after filter → baseline.
2.8. Implement `--prior-disavow` override as a subroutine input argument. Validate: file exists, readable, size ≤ 2 MB, line-form valid under GSC rules. Record path in `manifest.disavow_summary.prior_disavow_source` for audit trail.
2.9. Implement Pass 1 → `disavow.txt` (per-domain, this-run-only). Filter `entry_type ∈ {domain, url}` (no TLD). Group by section. NO string formatting in render pass.
2.10. Implement Pass 2 → `disavow-tld-aggressive.txt` with TLD-collapse logic (≥5 toxic AND ≥95% toxic share against full backlinks export). Branch on `manifest.disavow_summary.tld_syntax_status`: pinned syntax OR reviewer-only banner. Per-domain lines on a collapsed TLD suppressed in this file.
2.11. Implement Pass 3 → `disavow-cumulative.txt`: prior-run from step 2.7 OR `--prior-disavow` from 2.8; baseline detection; dedup union (key normalized, line preserved); sort by section then alphabetical; cumulative header with prior+new counts. Filter `entry_type ∈ {domain, url}` (no TLD).
2.12. Path-resolution function for prior-disavow asserts the constructed path is under `backlink-pulls/`, never the canonical pack location. Reviewer-agent grep verifies.
2.13. Implement `manifest.disavow_summary` writer (per_domain_count, url_count, tld_aggressive_count, cumulative_count, disavow_paths, source_breakdown {tier_1, tier_2, tier_3, link_grade_critical, topicality_corroborated, per_url_on_isolated_page IFF adopted}, justification_status, tld_syntax_status, prior_disavow_source).
2.14. Implement justification-banner renderer on all three files when `manifest.disavow_justification.status != "justified"`. NO branch that drops the banner to fit.
2.15. Wire failure modes: BLOCKING — `rules-not-found`, `rules-yaml-malformed`, `prior-disavow-not-found-and-not-baseline`, `prior-disavow-malformed`, `prior-run-ambiguous`, `cumulative-line-limit-exceeded`, `cumulative-file-size-exceeded`, `per-url-line-length-exceeded`. Non-blocking — `tld-syntax-unresolved`.
2.16. Subroutine source comments name the contract for: cumulative file source path (raw-run, not canonical pack); never silently truncate cumulative; sponsored/UGC drop happens BEFORE candidate construction; banner verbosity blocks not strips.

Phase 2 gate: all three files emit at the documented run path; reviewer-agent grep confirms no canonical-pack path, no vendor-native column names, no string formatting in render passes, no banner-stripping logic; failure modes wired with their documented BLOCK/non-block status.

**Phase 3 — Cross-issue back-edits (Workstream C, single coordinated commit).**

3.1. Apply Phase 0's rewrite list to [14]'s `plan.md` authoritative sections (not addendum-only). Non-promotion list explicitly enumerates all three disavow files. Promoted-artifact list current. Smoke run injects all three. Phase wiring runs `analysis/disavow-tail-build` AFTER `analysis/toxicity-tiering` AFTER `analysis/ahrefs-spam-signals`.
3.2. Apply Phase 0's rewrite list to [15]'s `plan.md` authoritative sections. `LinkGradeFinding` schema gains `citation_chain` field. [15] owns vendor provenance. Sponsored/UGC override emitted on the same record.
3.3. Confirm [04]'s `prep/justification-gate` records the `disavow_justification` block this subroutine reads.
3.4. Land all rewrites as ONE coordinated commit referencing `[11]` in the commit message.

Phase 3 gate: cross-issue briefs reflect [11]'s contract; reviewer-agent grep finds zero stale-language hits in [14]/[15]; no [11] artifact references "Ahrefs SS" or vendor-native column names anywhere.

**Phase 4 — Registration (Workstream D).**

4.1. Run `meta-update-skill-subroutines` to register the subroutine.
4.2. Verify registration does not break sibling subroutines.

**Phase 5 — Verification (Workstream E).**

5.1. Per-domain `disavow.txt`: tier-3 unconditional emit; tier-1/2 corroboration enforcement; sponsored/UGC drop; topicality corroboration enforcement.
5.2. TLD-aggressive: collapse fires on `.test-pbn` fixture (≥5 toxic, ≥95% share); does NOT fire on commodity `.com` mixed fixture; per-domain lines suppressed when collapse fires; both branches (pinned syntax / reviewer-only banner) covered.
5.3. Cumulative dedup: `Bad-Example.com` vs `bad-example.com` collapse to one entry; rendered line preserves first-seen textual form.
5.4. Cumulative source path: reads from `seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt`; never reads from canonical-pack path.
5.5. Deterministic prior-run discovery: tied-timestamp fixture BLOCKS with `prior-run-ambiguous`; unparseable folder ignored; correct most-recent picked.
5.6. First-run cumulative equals per-domain disavow with baseline header.
5.7. `--prior-disavow` override: resolves correctly when supplied; recorded in `manifest.disavow_summary.prior_disavow_source`.
5.8. Failure-mode fixtures (one per BLOCKING mode) trigger the documented BLOCK.
5.9. Per-URL line-length overflow blocks.
5.10. Cumulative line-limit overflow blocks (counting comments/headers/banners against 100,000).
5.11. Cumulative file-size overflow blocks (counting comments/headers/banners against 2 MB).
5.12. Banner-pushes-over-limit fixture: verbose justification banner on near-limit cumulative content → BLOCK with `cumulative-file-size-exceeded`. Banner is NOT stripped.
5.13. Empty-tail produces header-only files for all three; non-blocking.
5.14. Justification banner renders on all three files when status != "justified", including `disavow-cumulative.txt`.
5.15. All three files live at `seo/<site-slug>/backlink-pulls/<timestamp>/`; never elsewhere.
5.16. [14]'s extended smoke test confirms non-promotion of all three files.
5.17. TLD candidate isolation: candidate list contains a TLD-collapse candidate; per-domain output and cumulative output do NOT contain `domain:.<tld>` lines; aggressive output DOES (or reviewer-only banner if syntax unresolved).
5.18. `LinkGradeFinding.citation_chain` rendered in disavow file headers without [11] re-researching vendor signals.
5.19. `manifest.disavow_summary` populated with full breakdown including `prior_disavow_source` and `tld_syntax_status`.
5.20. Reviewer-agent grep checklist:
   - `grep -rn 'spam.score\|"SS"\|Spam Score'` in subroutine source AND `kit/disavow-rules/` → zero results.
   - `grep -rn 'shared/deliverables.*disavow\|canonical.*disavow\|disavow.*canonical'` in subroutine source → zero results.
   - `grep -rn 'truncate\|silent.*skip'` in cumulative-file handling → zero results unless paired with a comment forbidding the action.
   - `grep -rn 'rules-adopted\.md'` in subroutine source → appears ONLY in kit-reader module (and only as commentary; the runtime read targets the YAML).
   - `grep -rn 'rules-adopted\.yaml'` in subroutine source → present in kit reader.
   - `grep -rn 'string format\|f"\|format(\|sprintf\|template literal'` in render-pass source → zero results.
   - `grep -rn 'banner.*strip\|strip.*banner\|drop.*banner'` in formatter / cumulative source → zero results.
5.21. Phase 0 stale-language locations re-verified clean post-Phase-3.
5.22. Reviewer-agent QA pass: no regression in [14], [15], [16], [08], [04]; no scope overreach; all checklist items present; all acceptance criteria from `../planning/plan.md` satisfied.

Phase 5 gate: all fixtures green; reviewer-agent grep checklist clean; reviewer-agent QA pass approves.

## Review Addendum

- Last review date: 2026-05-03
- Checked by agent: Claude (re-check after Codex's fix pass)
- Issue state: D-merge-11-backlink-audit-disavow-build
- Summary: Re-check confirms all seven C-fix items are applied. SKILL.md Step 3 explicit-targets branch now terminating; `seroundtable-tld-2026-03-11` recorded in `sources-considered.md` with admissibility verdict; `prior-disavow-not-found-and-not-baseline` fixture case added and required-failures set extended; UGC `link_type` exercised in `01-per-domain` (with verifier assertion); `07-empty-tail` fixture added covering header-only render mode for all three files (with verifier assertion); `02-tld-aggressive` extended with a `reviewer-only-fallback` sub-case (with verifier assertion); rollout note rewritten to point at the live shipped [04]/[08] contracts. `verify-disavow-tail-build-fixtures.py` and `kit-smoke-check.py` both pass. Forbidden-pattern greps remain clean (no vendor-native spam-score language, no canonical-pack disavow path leaks, no banner-strip/silent-truncate logic — only the explicit "do not silently truncate" comment). Issue is merge-ready.

### Fix Checklist

- [x] MEDIUM (Codex): Make explicit `handoff.subroutines` dispatch exact in `.claude/skills/test-audit-backlink-portfolio/SKILL.md`. Verified at SKILL.md:158-167 — Step 3 currently lets `handoff.subroutines` non-empty AND `scope == setup` fall through to BOTH the explicit-target branch AND the whole-skill-setup branch.
  - [x] Update the Step 3 procedure so non-empty `handoff.subroutines` executes only the listed targets and returns/stops before the setup or pull whole-skill dispatch branches.
  - [x] Preserve direct dispatch behavior for omitted or empty `handoff.subroutines`.
  - [x] Rerun `bun run skills:scan` or document the existing unrelated tracker-file caveat if it still exits nonzero.

- [x] MEDIUM (Codex): Add the YAML-referenced `seroundtable-tld-2026-03-11` source to `.claude/skills/test-audit-backlink-portfolio/kit/disavow-rules/sources-considered.md`. Verified — the source_id appears in `rules-adopted.yaml:115` but `sources-considered.md` has no matching row.
  - [x] Add an adopted or limited source row for the Search Engine Roundtable TLD report with retrieval date, URL, admissibility, and use.
  - [x] Add a precise source note or limited-source note matching the YAML `source_id`.
  - [x] Rerun the YAML parse / markdown rule-ID sync check and `python .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`.

- [x] MEDIUM (Claude): Add a fixture for `prior-disavow-not-found-and-not-baseline`. SUBROUTINE.md lists it as a HALT condition (line 255) and Phase 5.8 requires "one per BLOCKING mode," but no fixture covers it. Currently 7 of 8 BLOCKING modes have explicit fixtures (`05-failure-modes` covers `rules-not-found`, `rules-yaml-malformed`, `prior-disavow-malformed`, `prior-run-ambiguous`, `per-url-line-length-exceeded`; `06-banner-limits` covers `cumulative-line-limit-exceeded`, `cumulative-file-size-exceeded`).
  - [x] Append a `case` entry to `05-failure-modes/fixture.json` with `setup.prior_disavow: "tmp/does-not-exist.txt"`, no parseable prior runs, `expected_halt: "prior-disavow-not-found-and-not-baseline"`.
  - [x] Add `"prior-disavow-not-found-and-not-baseline"` to the `REQUIRED_FAILURES` set in `verify-disavow-tail-build-fixtures.py`.
  - [x] Re-run the verifier and confirm pass.

- [x] LOW (Claude): UGC drop not exercised in `01-per-domain/fixture.json`. Phase 5.1 acceptance criterion says "sponsored/UGC drop"; the fixture currently includes only a `link_type: "sponsored"` row. Add a second `LinkGradeFinding` with `link_type: "ugc"`, grade `critical`, on a distinct host (e.g., `ugc.test`), and add `"domain:ugc.test"` to `disavow_txt_excludes`.

- [x] LOW (Claude): Empty-tail case (Phase 5.13) has no fixture. Add a fixture (e.g., `07-empty-tail/fixture.json`) asserting that with zero candidates, all three files render header-only and the run is non-blocking. Update `INDEX.md`, the verifier's `EXPECTED` map, and add an assertion in the verifier.

- [x] LOW (Claude): TLD `reviewer-only-fallback` branch not exercised. Phase 5.2 says "both branches (pinned syntax / reviewer-only banner) covered"; `02-tld-aggressive/fixture.json` only covers the pinned branch (`tld_syntax_status: pinned-domain-abc`). Add a parallel case where `tld_syntax_status: reviewer-only-fallback`, asserting that `disavow-tld-aggressive.txt` emits the reviewer-only banner without a `domain:<token>` line and that `manifest.disavow_summary.tld_syntax_status` records the fallback.

- [x] LOW (Claude): `## Rollout notes` line 259 still says "If [04] / [08] are absent, surface to the user and pause; do not silently skip." The Phase 0 review-addendum has since recorded that [04]/[08] are shipped (live contracts present). Reword to "Phase 0 (dependency audit) MUST land first; verify [04]/[08] live framework contracts exist (`subroutines/prep/justification-gate.md` and `subroutines/analysis/patent-source-topicality.md` plus `libraries/patent-finding-contract.md`) before proceeding to Phase 1." This aligns the rollout guidance with the Phase 0 finding.

## Regression checklist

- `[14]`'s existing promotion smoke run still passes after the non-promotion list is extended to all three disavow files.
- `[14]`'s authoritative-section rewrite does not break its own existing acceptance criteria.
- `[15]`'s existing `LinkGradeFinding` consumers are not broken by the new `citation_chain` field (additive change).
- `[15]`'s authoritative-section rewrite does not break its own existing acceptance criteria.
- `[04]`'s existing `prep/justification-gate` manifest writer is not touched (this issue only reads `manifest.disavow_justification`).
- `[16]`'s `raw/toxic-links.csv` schema is consumed read-only; no schema change requested.
- `[08]`'s `patent-source-topicality` finding shape consumed read-only; no schema change requested.
- `meta-update-skill-subroutines` registration does not break sibling subroutines.
- Run path `seo/<site-slug>/backlink-pulls/<timestamp>/` is the existing convention; no path-shape change introduced.
- `kit/disavow-rules/rules-adopted.yaml` parses with the runtime kit reader; the markdown is read by humans only.

## Rollout notes

- Phase 0 (dependency audit) MUST land first; verify [04]/[08] live framework contracts exist (`subroutines/prep/justification-gate.md` and `subroutines/analysis/patent-source-topicality.md` plus `libraries/patent-finding-contract.md`) before proceeding to Phase 1.
- Phase 1 (research execution) MUST land before Phase 2. The subroutine reads `rules-adopted.yaml` at runtime; it cannot run against missing or placeholder kit content.
- Phase 3 (cross-issue back-edits) is a coordinated documentation commit AFTER the kit/subroutine contract is stable but BEFORE Phase 4 / Phase 5. The actual implementations of [14] / [15] / [04] are separate sub-issues; Phase 3 only updates planning-brief language.
- If the TLD syntax token cannot be pinned in Phase 1, the subroutine in Phase 2 still ships, with the aggressive file emitting a REVIEWER-ONLY header banner. This is a documented non-blocking outcome, not an implementation failure.
- If the `per-url-on-isolated-page` candidate rule is rejected in Phase 1, the subroutine, fixtures, and manifest source-breakdown must omit the rule end-to-end (no dead code).
- Manifest schema additions (`disavow_summary` with `tld_syntax_status` and `prior_disavow_source`) are additive; existing manifest readers should be unaffected.
- `--prior-disavow` is documented in SUBROUTINE.md `inputs:` section as a subroutine input argument, not a manifest field.

## Done means

The blueprint produces a `disavow.txt`, a `disavow-tld-aggressive.txt`, and a `disavow-cumulative.txt` at the raw-run path. The rules driving them live in `kit/disavow-rules/` with split Inclusion / File-format sections (markdown narrative + YAML runtime contract). Every adopted rule traces to an admissible source. No vendor-native naming leaks into [11]. Cross-issue back-edits to [14] (authoritative-section rewrite), [15] (authoritative-section rewrite + citation_chain field), [04] (justification-gate confirmation) reflect the contract. The reviewer-agent QA pass and grep checklist confirm no regressions, no scope overreach, no canonical-pack drift, no vendor-native naming. All acceptance criteria from `../planning/plan.md` are satisfied.

## Addendum Log

- 2026-05-03: Claude re-check after Codex fix pass. Independently verified all seven C-fix items: SKILL.md:159 explicit-targets branch now terminates with `return DONE` and prevents fall-through; `sources-considered.md:19,28` records the `seroundtable-tld-2026-03-11` row + note; `05-failure-modes/fixture.json` adds the `prior-disavow-not-found-and-not-baseline` case and `verify-disavow-tail-build-fixtures.py:21` lists it in `REQUIRED_FAILURES`; `01-per-domain/fixture.json` adds the `ugc-critical` finding and `domain:ugc.test` exclusion (with verifier assertion at line 50); `07-empty-tail/fixture.json` covers header-only rendering for all three outputs (with verifier assertion at lines 89-95); `02-tld-aggressive/fixture.json` adds the `reviewer_only_fallback` sub-case (with verifier assertion at lines 58-62); rollout-note line 270 reworded to verify shipped [04]/[08] contracts. `verify-disavow-tail-build-fixtures.py` and `kit-smoke-check.py` both pass. [11] forbidden-pattern greps are clean. Issue advanced C-fix -> D-merge in both worktree and main checkout.
- 2026-05-03: Codex fix pass applied for the consolidated C-fix checklist. Made explicit `handoff.subroutines` dispatch exact, added the missing `seroundtable-tld-2026-03-11` source inventory entry, added the missing prior-disavow-not-found fixture, added UGC exclusion coverage, added empty-tail fixture coverage, added TLD reviewer-only fallback fixture coverage, and corrected the rollout note to verify shipped live [04]/[08] contracts. Issue remains C-fix pending re-check.
- 2026-05-03: Claude independent check-issue re-pass after Codex's check-issue. Reproduced Codex's two findings and added five more against actual repo state vs. Phase 5 acceptance criteria. The active Review Addendum now consolidates seven items: SKILL.md explicit-subroutines dispatch ambiguity (MEDIUM), `seroundtable-tld-2026-03-11` source missing from `sources-considered.md` (MEDIUM), missing fixture for `prior-disavow-not-found-and-not-baseline` HALT (MEDIUM), UGC link_type drop not exercised (LOW), empty-tail Phase 5.13 fixture missing (LOW), TLD `reviewer-only-fallback` branch fixture missing (LOW), rollout-notes [04]/[08]-absence wording inconsistent with Phase 0 corrected finding (LOW). Issue stays at C-fix; main checkout and worktree both at `C-fix-11-backlink-audit-disavow-build`.
- 2026-05-03: Codex check-issue review performed by Codex (GPT-5 session). Result: C-ready -> C-fix. Two required fixes recorded in the active Review Addendum: exact explicit `handoff.subroutines` dispatch in `SKILL.md`, and source-inventory alignment for YAML source `seroundtable-tld-2026-03-11`.
- 2026-05-03: Final QA reviewer pass approved after second-QA fixes. Rechecked only the active implementation plan and changed files for remaining approval blockers. Verified clean [14]/[15] stale-language greps, passing disavow-tail-build fixture verifier, passing kit smoke check, YAML parse / markdown rule-ID sync, absent corroboration typo, and clean [11] forbidden greps. No remaining blockers found.
- 2026-05-03: Second QA findings fixed. Rewrote [14]'s no-new-subroutine non-goal so it only forbids new promotion subroutines beyond `promote-deliverable` and explicitly allows shipped [15]/[16]/[11] additions. Rewrote [15]'s remaining SS-specific example/rule IDs and null-metric sentence to normalized `vendor_quality_metric` / missing-metric vocabulary. Reran stale-language greps for [14] and [15].
- 2026-05-03: Second QA reviewer pass recorded after follow-up fixes. Verified the YAML corroboration-key fix, disavow-tail-build fixture coverage, YAML parse / markdown sync, kit smoke check, skill registration, shipped [04]/[08] live contracts, and clean [11] forbidden greps. QA approval remained blocked because [14]'s main-body non-goal still limited phase wiring to [04]-[13], and [15]'s main-body contract still contained SS-specific rule IDs/examples plus `ahrefs_spam_score is null` instead of normalized vendor-metric vocabulary.
- 2026-05-03: QA findings fixed. Corrected the YAML corroboration key, added disavow-tail-build fixture coverage plus a fixture verifier script, and rewrote [14] Done means to enumerate all three raw-run disavow files. Reran YAML parse/sync, fixture verifier, kit smoke check, [14] stale-language grep, and [11] forbidden grep; all passed except `bun run skills:scan`, which remains skill-compliant but exits nonzero because this worktree lacks the unrelated `issues/skill-shape-migration/README.md` tracker.
- 2026-05-03: QA reviewer pass recorded. Reviewed the changed [11] kit/subroutine files plus [14]/[15] cross-issue back-edits against this plan. Verified YAML parse, markdown/YAML rule ID sync, clean forbidden greps over [11], registration in the skill table, and shipped [04]/[08] live contracts. Left QA approval unchecked because the YAML conditional key typo, missing disavow-specific Phase 5 fixtures, and one stale singular [14] Done-means line remained open before the follow-up fix pass.
- 2026-05-03: Implementation attempted from the canonical `I-ready-11-backlink-audit-disavow-build` root after the user supplied a stale `I-synth` path. Phase 0 initially misread absent [04] / [08] planning brief folders as absent dependencies. User supplied the repo convention correction: shipped `D-merge-*` planning roots are removed after merge, and the correct shipped-state check is the live framework contract. Verified [04] at `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/justification-gate.md` and [08] at `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-source-topicality.md` plus `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`. Phase 0 is cleared; Phase 3 stale-section rewrite locations for [14] and [15] remain recorded in the review addendum.
- 2026-04-29: Implementation plan placeholder created during issue scaffolding. To be filled after planning synthesis.
- 2026-05-03: Implementation plan seeded from the approved planning synthesis at `../planning/plan.md`. Heading corrected from the scaffolding copy-paste error ("01 backlink-audit-blueprint-scaffold" → "11 backlink-audit-disavow-build"). Inherited intent, scope, non-goals, deliverables, complexity posture, risks, ordered execution structure (5 phases mapping to the planning workstreams), regression checklist, rollout notes, and done means populated. Issue root advanced P-synth → I-draft pending implementation consultant independent positions.
- 2026-05-03: Implementation synthesis written. Both consultants contributed substantive independent positions and rebuttal addendums. The two consultants converged on the algorithmic shape (single formatter, conditional kit consumption, reviewer-only TLD fallback, sponsored/UGC drop, raw-run-only outputs, cumulative dedup KEY vs LINE). The execution-shape forks resolved as follows. (1) Phase 0 dependency-alignment gate: BOTH ACCEPT — added before Phase 1 to verify [14]/[15]/[04]/[08] live paths and catalogue stale main-body sections in [14]/[15] for Phase 3 rewrite. Codex's pushback on Phase 3 timing resolved in Codex's own rebuttal — coordinated commit lands after Phase 2 contract stabilizes (Claude's framing); only the discovery step moves earlier. (2) Machine-read kit format: BOTH ACCEPT — Workstream A emits `rules-adopted.yaml` (machine-authoritative) alongside the human-authoritative markdown; Workstream A includes a sync check; the runtime kit reader parses YAML, not markdown. (3) Provenance discipline: CODEX WINS — adopted rules cite precise sources (URL + retrieval date + page/transcript section) plus short compliant excerpts where wording materially constrains the rule; no long verbatim source-text dumps in framework artifacts. Claude's "direct quote per rule" framing is replaced. (4) `--prior-disavow` semantics: MERGED — declared as subroutine input argument (not manifest field), validated as a file input under the same GSC line-form rules, and recorded in `manifest.disavow_summary.prior_disavow_source` for audit trail (Codex's improvement). Path-traversal language dropped in favor of "trusted CLI input" framing. (5) TLD candidate placement: CLAUDE WINS — candidates remain in the typed `DisavowCandidate` pool with `entry_type: tld`; per-renderer filtering enforces the discipline that per-domain and cumulative outputs only consume `entry_type ∈ {domain, url}`; aggressive output is the only renderer that emits TLD lines. The planning brief's typed-pool shape is preserved. (6) Phase 3 timing: BOTH ACCEPT — coordinated commit lands after Phase 2 contract stabilizes; only Phase 0 discovery moves earlier. Synthesis additions: deterministic prior-run discovery algorithm with new `prior-run-ambiguous` failure mode; GSC line/file-size limits count comments/headers/banners; banner verbosity BLOCKS rather than silently strips; reviewer-agent grep checklist with seven anchored patterns; new `rules-yaml-malformed` failure mode for kit-reader robustness. Issue root advanced I-draft → I-synth pending user approval.

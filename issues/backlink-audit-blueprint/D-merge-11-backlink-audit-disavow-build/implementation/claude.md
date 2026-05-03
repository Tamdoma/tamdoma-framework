# Position

The planning synthesis is solid. My implementation position is not a re-litigation of the planning forks — those are settled. My focus is on the *execution shape*: what order the workstreams must land, where the lowest-cost correctness traps are, and which deliverables in the brief warrant the most aggressive verification before sign-off.

Five positions:

1. **Phase 1 (research execution) is the load-bearing phase. Do not start Phase 2 until the kit files are substantive and pass an explicit gate review.** The subroutine reads `kit/disavow-rules/rules-adopted.md` at runtime (this is in the brief and it is correct). If Phase 1 produces thin or copy-pasted content, the subroutine inherits the weakness silently. The Phase 1 → Phase 2 gate must be a real review pass — not just "files exist." Specific gate criteria: (a) every rule entry in `rules-adopted.md` cites a transcript-level or page-level source, not a paraphrase; (b) the GSC file-format section quotes the exact limit numbers (100,000 lines, 2 MB, 2,048 chars per URL) with citation; (c) the TLD syntax token is pinned OR `manifest.tld_syntax_status: reviewer-only-fallback` is documented in the kit; (d) `per-url-on-isolated-page` is either in `rules-adopted.md` with GSC citation OR in `rules-rejected.md` with reasoning. No third state.

2. **Within Phase 2, build the typed `DisavowCandidate` + single formatter FIRST and lock it down with isolated tests before any render pass exists.** The brief calls out the typed intermediate as the canonical shape. The implementation discipline that protects this is: the formatter is the only code that knows how to render a line (lowercase normalization, protocol stripping for domain lines, URL normalization for url lines, dedup key vs rendered line). All three render passes are filter+sort+map operations over `DisavowCandidate[]` — never their own string formatters. If the formatter exists and is tested in isolation BEFORE the render passes are written, it cannot drift. If the render passes are written first, three independent string-formatting implementations grow inside them, and unifying later is real refactor work. Build order: types → formatter → formatter unit tests → candidate builder → render passes (which are now thin).

3. **The cumulative file is the critical-correctness output, not the per-domain file. Verification weight should reflect that.** The user submits `disavow-cumulative.txt`. Bugs in `disavow.txt` are bad; bugs in `disavow-cumulative.txt` lose history or replace a real prior submission with an incomplete one — that is irreversible damage at GSC. Phase 5 verification should weight cumulative-file fixtures most heavily: dedup across normalization differences, rendered-line preservation, prior-disavow path resolution (raw-run, not canonical pack), `--prior-disavow` override semantics, baseline detection, blocking failure modes (`prior-disavow-not-found-and-not-baseline`, `prior-disavow-malformed`, `cumulative-line-limit-exceeded`, `cumulative-file-size-exceeded`). The plan lists these; the implementation discipline is to give them disproportionate fixture coverage relative to the per-domain file.

4. **Phase 3 cross-issue back-edits land as ONE coordinated commit, not three drifting commits.** The back-edits to [14], [15], and [04] are documentation changes to OTHER planning briefs in the same `backlink-audit-blueprint/` family. If they land as separate commits at different times, the briefs drift: [14]'s non-promotion list might enumerate `disavow.txt` only while [11]'s subroutine emits three files; [15]'s `LinkGradeFinding` schema might not yet have `citation_chain` while [11] reads from it. One commit, with `[11]` referenced explicitly in the commit message, keeps the three planning briefs synchronized on the `[11]` contract. [04] is a confirmation read-only change and can ride along.

5. **Build conditional kit consumption from the start; do not assume rule presence.** Two rules are conditionally adopted: `per-url-on-isolated-page` (adopted IFF Phase 1 confirms GSC support) and `tld-collapse` (GSC-compatible IFF Phase 1 pins Mueller's syntax token). The subroutine must read `rules-adopted.md` at runtime and route based on what's present. There must be no hardcoded rule list in the subroutine source. Concretely: the candidate builder for `per-url-on-isolated-page` is wrapped in `if rule_id in adopted_rules:`; the TLD-aggressive render pass branches on `manifest.tld_syntax_status` to render the resolved syntax or the reviewer-only banner. Fixtures cover both branches: one fixture where the rule is adopted, one where it is rejected, both producing valid output without code path errors.

The sharpest implementation traps:

- **Three render passes implementing string formatting independently.** Locked out by building the formatter first with isolated tests. The render passes have no string-formatting permission.
- **`root_domain()` parser drift.** This helper is used by both per-domain output (for `domain:<host>` line normalization on edge-case hosts like `sub.example.co.uk`) AND TLD-share computation. Two implementations of `root_domain()` will drift. One implementation, used twice, with a public-suffix list documented in source comments and verified by fixture cases for each suffix in the documented list.
- **Cumulative dedup collapsing non-equivalent entries.** A future maintainer "simplifies" the dedup key to a literal string compare and silently reintroduces case-sensitivity bugs. Dedup key computation lives inside the single formatter. Tests assert that `Bad-Example.com` and `bad-example.com` collapse, the rendered line preserves the first-seen textual form, and a literal string compare would fail the test.
- **Prior-disavow source path drift.** A future maintainer "fixes" the cumulative reader to point at the canonical pack, contradicting [14]. Subroutine source carries an explicit comment naming the contract; the path-resolution function asserts the constructed path is under `seo/<site-slug>/backlink-pulls/<prior-timestamp>/`, not under the canonical pack location.
- **`--prior-disavow` override path traversal.** This argument takes a user-supplied path. Implementation must validate: file exists, is readable, file size under the GSC 2 MB limit, parses as the documented line forms (`#`-comments, `domain:<host>`, bare URL). Reject anything else.
- **Sponsored / UGC leak into disavow despite [15]'s baseline override.** The filter must run BEFORE candidate construction so it cannot be bypassed by a render-pass branch. Fixture includes both critical-grade-sponsored AND critical-grade-ugc records and asserts neither appears in any output file.
- **Cumulative line-limit silent truncate.** If the union exceeds 100,000 lines or 2 MB, the subroutine BLOCKS with the documented failure mode. Never truncate. Fixture exceeds the limit and asserts the run blocks.

# Recommended Direction

**Strict phase sequencing:**

```
Phase 1 (Research execution) ──gate──┐
                                     ▼
                            Phase 2 (Subroutine) ──gate──┐
                                                         ▼
                                            Phase 3 (Cross-issue back-edits) ──gate──┐
                                                                                      ▼
                                                                         Phase 4 (Registration) ──gate──┐
                                                                                                         ▼
                                                                                           Phase 5 (Verification + reviewer-agent QA)
```

No parallelization across phases. Phase 1 outputs are direct inputs to Phase 2. Phase 3 documents the contract Phase 2 implements; if Phase 3 lands first, it will reference rule names that may shift during Phase 2.

**Within Phase 2, strict build order:**

```
1. Types: DisavowCandidate { entry_type, entry, source_ids[], rule_ids[], confidence, section }
   → unit tests for type construction, no behavior yet.

2. Formatter: ONE module that owns:
     - lowercase host normalization
     - protocol stripping for domain: lines
     - URL normalization for url lines (strip fragment, preserve path + selected query)
     - dedup key computation: (entry_type, normalized host)
     - rendered-line preservation (first-seen textual form)
     - GSC limit enforcement (line length, line count, file size)
     - line form validation against `domain:<host>` and bare URL forms
   → unit tests against table of inputs covering each normalization rule, public-suffix
     edge cases, dedup collisions, GSC-limit overflows.

3. Kit reader: read kit/disavow-rules/rules-adopted.md at runtime. Parse inclusion rule
   list, file-format limits, conditional rules (per-url-on-isolated-page).
   → unit test asserts kit absence raises rules-not-found (BLOCK).

4. Candidate builder: read PRIMARY (toxic-links.csv), AUGMENTER A (LinkGradeFinding[]
   critical, sponsored/UGC dropped), AUGMENTER B (patent-source-topicality with
   corroboration). Emit DisavowCandidate[].
   → unit tests per source: tier-3 emitted; tier-1/2 corroboration; sponsored/UGC drop;
     topicality-without-corroboration excluded; per-url-on-isolated-page conditional
     on kit adoption.

5. Render passes: each is `filter → sort → format`. NO string formatting in render passes.
   - Pass 1 → disavow.txt: filter all, group by section, format via formatter.
   - Pass 2 → disavow-tld-aggressive.txt: filter+aggregate by TLD share, switch syntax
     vs reviewer-only banner based on manifest.tld_syntax_status.
   - Pass 3 → disavow-cumulative.txt: parse prior raw-run disavow.txt OR --prior-disavow
     override, baseline detection, dedup union, sort by section then alpha, format.
   → integration tests against fixture suites.

6. Manifest writer: emit disavow_summary block (counts, source_breakdown,
   tld_syntax_status, justification_status). Read manifest.disavow_justification for the
   caveat banner decision.

7. Failure modes: wire the seven documented modes (six BLOCKING + one non-blocking).
   → fixture per failure mode asserting BLOCK or banner-emit as documented.

8. Justification banner renderer: applied to all three files when status != "justified".
   → fixture: status="not-justified" + content; verify banner on all three files
     including cumulative.
```

**Phase 3 coordinated commit:**

```
commit message: backlink-audit-blueprint: lock [11]'s contract across [14] [15] [04]

  - [14] planning brief: non-promotion list explicitly enumerates disavow.txt,
    disavow-tld-aggressive.txt, disavow-cumulative.txt; smoke run injects all three;
    phase wiring runs analysis/disavow-tail-build AFTER analysis/toxicity-tiering
    (from [16]) AFTER analysis/ahrefs-spam-signals (from [15]).
  - [15] planning brief: LinkGradeFinding schema gains citation_chain field;
    [15] owns vendor-source provenance; sponsored/UGC override emitted on the
    same record.
  - [04] planning brief: confirms prep/justification-gate records the
    disavow_justification block this subroutine reads.
```

**Phase 5 verification structure:**

```
fixtures/disavow-tail-build/
  inputs/
    tier-3-only/                    # tier 3 unconditional
    tier-1-2-corroboration/         # tier 1/2 with and without corroboration
    link-grade-critical/            # critical findings (with citation_chain)
    sponsored-ugc-leak-test/        # critical-grade-sponsored + critical-grade-ugc
    topicality-corroborated/        # corroborated and uncorroborated topicality
    tld-collapse-trigger/           # 5+ toxic on .test-pbn, 95%+ share
    tld-collapse-no-trigger/        # commodity .com, mixed toxic/clean
    per-url-isolated-page/          # IFF rule adopted; otherwise empty
    cumulative-baseline/            # first run, no prior raw-run
    cumulative-merge/               # second run with prior raw-run disavow.txt
    cumulative-dedup-case/          # Bad-Example.com vs bad-example.com
    cumulative-prior-missing/       # prior raw-run exists but disavow.txt missing
    cumulative-prior-malformed/     # prior raw-run disavow.txt malformed
    cumulative-line-overflow/       # 100,001 lines union'd
    cumulative-size-overflow/       # 2.1 MB union'd
    per-url-length-overflow/        # URL > 2,048 chars
    empty-tail/                     # zero candidates
    justification-not-justified/    # status = override
  expected/
    <one-per-input>/disavow.txt, disavow-tld-aggressive.txt, disavow-cumulative.txt,
                     manifest.disavow_summary.json
```

**Test-naming discipline.** Use deliberately-fake hostnames and TLDs throughout fixtures: `.test-pbn` for the collapse-trigger TLD, `bad-example-1.com` / `surge-pbn-1.win` style for hostnames, `Bad-Example.com` / `bad-example.com` for the dedup case. No real domain names in fixtures.

**Cross-issue [15] schema dependency handling.** Phase 2 fixture data emits synthetic `LinkGradeFinding` records with hand-authored `citation_chain` values. Integration with [15]'s actual implementation is gated on [15] shipping the schema change — captured as a Phase 5 acceptance check, not a Phase 2 blocker. Document this in `SUBROUTINE.md` so [15]'s implementer knows the contract.

**Reviewer-agent QA pass (Phase 5 final step).** Mandatory before sign-off per `implement-issue` skill. The reviewer agent verifies: no scope overreach, no skipped checklist items, no regression in [14] / [15] / [16] / [08] / [04], all fixtures green, all acceptance criteria from `../planning/plan.md` satisfied.

# Risks

Severity-ordered.

- **CRITICAL: Cumulative file dedup or sort drift loses prior history.** This is the user-facing irreversible damage path. A future change collapses entries that should remain distinct, or rewrites historical lines into a synthesized canonical form. Mitigation: dedup-key vs rendered-line distinction enforced by formatter unit tests; cumulative fixtures assert the prior textual form survives. Sort order tested against expected output bytes.

- **CRITICAL: Prior-disavow source path silently shifts to canonical pack.** A future maintainer "fixes" the cumulative reader to read from `.spec/shared/deliverables/.../disavow.txt`, contradicting [14]'s non-promotion contract. Mitigation: subroutine source carries explicit comment naming the contract; path-resolution function asserts the constructed path matches `seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt`; smoke fixture verifies no read attempt against the canonical-pack path; reviewer-agent grep for the canonical-pack path string in the subroutine source.

- **HIGH: Phase 1 quality gate too soft.** Files exist but the rules cite paraphrases instead of transcript-level wording. Mitigation: gate review explicitly checks (a) at least one direct quote per adopted rule, (b) source URL with retrieval date, (c) admissibility verdict. Reviewer-agent reviews the kit before Phase 2 starts.

- **HIGH: TLD syntax cannot be pinned at transcript level.** Mueller's exact wording may not be recoverable. Mitigation: ship `disavow-tld-aggressive.txt` with the REVIEWER-ONLY banner and `manifest.tld_syntax_status: reviewer-only-fallback`. This is the documented `tld-syntax-unresolved` non-blocking failure mode. Verify both branches (pinned and reviewer-only) are reachable in fixtures.

- **HIGH: `per-url-on-isolated-page` rule conditional logic dies if Phase 1 rejects it.** Code paths that reference the rule must be wrapped in adoption checks. Mitigation: kit reader returns the adopted rule set; candidate builder `if rule_id in adopted_rules:` branches; manifest source-breakdown emits the field only when the rule is adopted. Fixtures cover both states.

- **HIGH: Sponsored/UGC findings leak into disavow despite [15]'s baseline override.** A future change to candidate construction processes findings AFTER candidate construction, missing the drop. Mitigation: filter is the FIRST step of the AUGMENTER A reader, before candidates are built. Fixture asserts neither type appears in any output file.

- **MEDIUM: Three render passes drift into independent string formatters.** Mitigation: formatter built and unit-tested in isolation BEFORE render passes; render passes are reviewed against a checklist that they perform NO string formatting; reviewer-agent grep for string formatting patterns in render-pass source.

- **MEDIUM: `root_domain()` public-suffix gaps.** A real public-suffix-list parser would handle this comprehensively, but the documented two-level suffix list (`co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`) is the explicit subroutine policy. Mitigation: document the limitation in source comments and the SUBROUTINE.md; if the repo gains a real PSL parser by implementation time, adopt it; fixture cases for each documented suffix.

- **MEDIUM: Cumulative line-limit silent truncate.** A future change "fixes" the limit error by truncating to fit. Mitigation: explicit BLOCKING failure mode; fixture exceeds the limit; subroutine source carries comment "do not silently truncate — block and surface to analyst."

- **MEDIUM: `--prior-disavow` override path traversal or malformed input.** Argument is user-supplied. Mitigation: file-existence check, readability check, size check (≤ 2 MB), line-form validation (only `#`-comments, `domain:<host>`, bare URL). Reject malformed input as `prior-disavow-malformed` BLOCK. Path-traversal mitigation: validate path stays under project root or is an absolute path the analyst explicitly supplied.

- **MEDIUM: [15]'s `LinkGradeFinding.citation_chain` schema not yet in place.** Cross-issue ordering risk. Mitigation: Phase 2 uses synthetic citation_chain in fixtures; integration test gated on [15]'s schema shipping; document the contract in SUBROUTINE.md so [15]'s implementer knows what to emit.

- **LOW: Reviewer-only banner on aggressive file ignored by analyst.** Mitigation: banner is prominent, top of file, all-caps prefix. Justification banner (when applicable) layered above it. The aggressive file is opt-in; if the analyst submits it without reviewing, that is an analyst-discipline issue documented in the file's banner itself.

- **LOW: Empty-tail header-only files confused for broken output.** Mitigation: each header explicitly says "no candidates flagged this run." Self-documenting.

- **LOW: GSC help page contents change after the kit ships.** Mitigation: `sources-considered.md` records retrieval date per source; the kit is re-pulled and updated as part of normal blueprint maintenance.

# Simpler Alternative

Three simpler alternatives that I considered and rejected.

1. **Collapse Phase 1 + Phase 2 into "code as you research."** Rejected. Phase 1's deliverable is the source-of-truth for inclusion and format rules. If the subroutine is being written while research is still in progress, the temptation to "fill in the rule from what seems sensible" is exactly the failure mode the seed forbids. Strict sequencing is the integrity move.

2. **Combine the three render passes into one pipeline that emits all three files in a single loop.** Rejected. Conceptually this could be "one filter+map per file, fused into one pass over candidates." But the cumulative pass needs the per-domain pass's output as its input (it parses `disavow.txt` as `this_run_lines`). And the TLD-aggressive pass needs the full backlinks export (not just candidates) for the share computation. Three passes are not redundant — they consume different input sets and produce different outputs. Forcing them into one pipeline obscures the data flow.

3. **Drop the typed `DisavowCandidate` intermediate and let render passes consume tuples or dicts.** Rejected. The typed intermediate is the lever that enforces the single formatter. Without it, each render pass works with ad-hoc shapes, and the formatter's existence is "a nice-to-have helper" instead of "the only path to a rendered line." The complexity cost of the type definition is small; the cost of NOT having it is the drift trap.

# Checklist

**Phase 1 — Research execution gate.**
- [ ] Pull GSC disavow help (https://support.google.com/webmasters/answer/2648487). Record URL, retrieval date, direct quotes for each format limit (UTF-8 / ASCII, .txt extension, line forms, max 100,000 lines, max 2 MB, max 2,048 chars per URL, replacement semantics, URL-prefix property scope).
- [ ] Pull Ahrefs official disavow guidance and the no-predefined-spam-score statement (https://help.ahrefs.com/en/articles/2139339).
- [ ] Pin Mueller's whole-TLD disavow syntax token at transcript level (ALM Corp transcript, Bluesky). Resolve `domain:abc` vs `domain:.abc`. If unpinnable, document the fallback.
- [ ] Confirm or reject `per-url-on-isolated-page` against GSC documentation on disavow granularity.
- [ ] Read patent kit references (`us-7603345.md`, `us-10235423.md`, `us-8577893.md`, `us-8407231.md`).
- [ ] Pull at least three case-study-backed third-party sources. Record verdicts.
- [ ] Reject opinion-only sources to `rules-rejected.md`.
- [ ] Materialize `kit/disavow-rules/sources-considered.md`, `rules-adopted.md` (split `## Inclusion rules` / `## File-format rules`), `rules-rejected.md`.
- [ ] Phase 1 → Phase 2 gate review: every adopted rule has direct-quote citation; File-format section sourced exclusively from GSC; no vendor-native column names; conditional rules in known states.

**Phase 2 — Subroutine.**
- [ ] Define typed `DisavowCandidate { entry_type, entry, source_ids[], rule_ids[], confidence, section }`. Unit tests.
- [ ] Implement the single formatter: lowercase host normalization, protocol stripping, URL normalization (strip fragment, preserve path + selected query), dedup key computation, rendered-line preservation, GSC limit enforcement, line-form validation.
- [ ] Formatter unit tests against table of inputs covering each rule, public-suffix edge cases (`co.uk`, `co.za`, `com.au`, `com.br`, `com.mx`, `co.in`), dedup collisions, GSC limit overflows.
- [ ] Implement kit reader; `rules-not-found` BLOCK fixture verified.
- [ ] Implement candidate builder reading PRIMARY [16] toxic-links.csv (rows where Tier ∈ {1, 2, 3}); tier-3 unconditional, tier-1/2 corroboration-required (≥3 same-pattern same-domain OR same-domain link-grade-critical).
- [ ] Implement AUGMENTER A reader for [15] `LinkGradeFinding[]` critical, with sponsored/UGC dropped FIRST, `citation_chain` carried into source_ids.
- [ ] Implement AUGMENTER B reader for [08] `patent-source-topicality` findings with corroboration check (tier OR link-grade only).
- [ ] Implement Pass 1 → `disavow.txt` (per-domain, this-run-only). NO string formatting in render pass.
- [ ] Implement Pass 2 → `disavow-tld-aggressive.txt` with TLD-collapse logic (≥5 toxic AND ≥95% toxic share against full backlinks export). Branch on `manifest.tld_syntax_status`: pinned syntax OR reviewer-only banner.
- [ ] Implement Pass 3 → `disavow-cumulative.txt`: parse prior raw-run's `disavow.txt` (path: `seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt`, NEVER canonical pack); `--prior-disavow` override; baseline detection; dedup union (key normalized, line preserved); sort by section then alphabetical; cumulative header with prior+new counts.
- [ ] Path-resolution function for prior-disavow asserts the constructed path is under `backlink-pulls/`, never the canonical pack location.
- [ ] Implement `manifest.disavow_summary` writer (per_domain_count, url_count, tld_aggressive_count, cumulative_count, disavow_paths, source_breakdown {tier_1, tier_2, tier_3, link_grade_critical, topicality_corroborated, per_url_on_isolated_page IFF adopted}, justification_status, tld_syntax_status).
- [ ] Implement justification-banner renderer on all three files when `manifest.disavow_justification.status != "justified"`.
- [ ] Implement all six BLOCKING failure modes: `rules-not-found`, `prior-disavow-not-found-and-not-baseline`, `prior-disavow-malformed`, `cumulative-line-limit-exceeded`, `cumulative-file-size-exceeded`, `per-url-line-length-exceeded`. Plus non-blocking `tld-syntax-unresolved`.
- [ ] `--prior-disavow` override input validation (file exists, readable, size ≤ 2 MB, line-form valid).
- [ ] Conditional `per-url-on-isolated-page` logic: code path active IFF rule is in `rules-adopted.md`; manifest source_breakdown emits field only when rule adopted.
- [ ] Empty-tail handling: header-only files for all three; non-blocking; explanatory comment.
- [ ] Subroutine source comments name the contract for: cumulative file source path (raw-run, not canonical pack); never silently truncate cumulative; sponsored/UGC drop happens BEFORE candidate construction.

**Phase 3 — Cross-issue back-edits (single coordinated commit).**
- [ ] [14] planning brief: non-promotion list explicitly enumerates `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`. Smoke run injects all three. Phase wiring runs `analysis/disavow-tail-build` AFTER `analysis/toxicity-tiering` AFTER `analysis/ahrefs-spam-signals`.
- [ ] [15] planning brief: `LinkGradeFinding` schema gains `citation_chain` field. [15] owns vendor-source provenance. Sponsored/UGC override emitted on the same record.
- [ ] [04] planning brief: confirms `prep/justification-gate` records the `disavow_justification` block this subroutine reads.
- [ ] One commit, message references `[11]` issue.

**Phase 4 — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register the subroutine.
- [ ] Verify registration does not break sibling subroutines.

**Phase 5 — Verification.**
- [ ] All Workstream A acceptance items from planning brief satisfied.
- [ ] Per-domain `disavow.txt`: tier-3 unconditional emit; tier-1/2 corroboration enforcement; sponsored/UGC drop; topicality corroboration enforcement.
- [ ] TLD-aggressive: collapse fires on `.test-pbn` fixture (≥5 toxic, ≥95% share); does NOT fire on commodity `.com` mixed fixture; per-domain lines suppressed when collapse fires.
- [ ] TLD-aggressive both branches (pinned syntax / reviewer-only banner) covered.
- [ ] Cumulative dedup: `Bad-Example.com` vs `bad-example.com` collapse to one entry; rendered line preserves first-seen textual form.
- [ ] Cumulative source path: reads from `seo/<site-slug>/backlink-pulls/<prior-timestamp>/disavow.txt`; never reads from canonical-pack path.
- [ ] First-run cumulative equals per-domain disavow with baseline header.
- [ ] `--prior-disavow` override path resolves correctly when supplied.
- [ ] Failure-mode fixtures (one per BLOCKING mode) trigger the documented BLOCK.
- [ ] Per-URL line-length overflow blocks.
- [ ] Cumulative line-limit overflow blocks.
- [ ] Cumulative file-size overflow blocks.
- [ ] Empty-tail produces header-only files for all three; non-blocking.
- [ ] Justification banner renders on all three files when status != "justified", including `disavow-cumulative.txt`.
- [ ] All three files live at `seo/<site-slug>/backlink-pulls/<timestamp>/`; never elsewhere.
- [ ] [14]'s extended smoke test confirms non-promotion of all three files.
- [ ] No reference to "Ahrefs SS" / "Spam Score" / vendor-native column names anywhere in [11]'s artifacts (grep search).
- [ ] No reference to canonical-pack path in subroutine source (grep search).
- [ ] No string formatting in render passes (reviewer-agent verifies).
- [ ] `LinkGradeFinding.citation_chain` rendered in disavow file headers without [11] re-researching vendor signals.
- [ ] `manifest.disavow_summary` populated with full breakdown.
- [ ] Reviewer-agent QA pass: no regression in [14], [15], [16], [08], [04]; no scope overreach; all checklist items present; all acceptance criteria from `../planning/plan.md` satisfied.

**Sign-off prerequisites.**
- [ ] Phase 1 gate review passed.
- [ ] Phase 2 build order followed (types → formatter → kit reader → candidate builder → render passes → manifest writer → failure modes → banner renderer).
- [ ] Phase 3 single coordinated commit landed.
- [ ] Phase 4 subroutine registration complete.
- [ ] Phase 5 all fixtures green; reviewer-agent QA pass approved.

## Rebuttal Addendum

Codex's independent position is converging with mine on the algorithmic shape — single formatter, conditional rule consumption, raw-folder-only outputs, sponsored/UGC drop, reviewer-only fallback for unresolved TLD syntax. The disagreements are about *what surrounds the subroutine*, not the subroutine itself. Codex caught two execution-shape risks I underweighted (dependent-contract drift in [14]/[15]'s main bodies, and machine-read fragility of free-form markdown). I push back on one framing (Phase 3 timing) and one architectural detail (TLD candidate placement). I add two places where Codex's brief is silent but mine should be tighter.

**Accept — six concrete tightenings I fold in:**

1. **Phase 0 dependency-alignment gate before Phase 1.** Codex is right that [14]'s and [15]'s main bodies still tell the old story even when their addendum logs record corrections. My position assumed Phase 3 cross-issue back-edits would clean this up later. That assumption is fragile: a maintainer reading [14]'s authoritative sections during Phase 1 or Phase 2 sees the contradiction and may "reconcile" by pulling the OLD contract back into [11]. Concrete addition to the implementation plan:
   - **Phase 0 (dependency-alignment).** Before Phase 1 starts, verify live paths for [14], [15], [04], [08] under `issues/backlink-audit-blueprint/`. For [14] and [15], grep their `plan.md` main bodies for stale language ("promote disavow.txt", "Ahrefs SS", "spam score", canonical-pack disavow paths). Record any contradictions in [11]'s implementation plan as a Phase 0 finding. For [04] and [08] — if their planning briefs do not exist as live issue roots in this worktree, mark the dependency as `blocked: cross-issue brief absent` in [11]'s plan and surface to the user before Phase 1. Do not proceed past Phase 0 until either (a) the dependent paths exist and contradictions are catalogued for Phase 3 rewrite, or (b) absent dependencies are explicitly marked blocked with the user's acknowledgement.
   - **Phase 3 must rewrite [14]'s and [15]'s authoritative sections, not just append to addendum logs.** This was implicit in my "single coordinated commit" but not explicit. Make it explicit: the back-edit replaces stale main-body prose with current contract language; the addendum log records the rewrite history.

2. **Structured companion file for machine-read rules.** Codex's "free-form markdown as a runtime rules database will be fragile" is correct. My position says "the subroutine reads `kit/disavow-rules/rules-adopted.md` at runtime" without specifying parse contract. Concrete fix: Workstream A emits BOTH `rules-adopted.md` (human-authoritative narrative) AND `rules-adopted.yaml` (machine-authoritative structured shape). The YAML mirrors the markdown's rule list with stable IDs, adoption status, citations, and applies-to filters. The subroutine reads the YAML; humans review the markdown; an explicit Workstream A check verifies the two are in sync (rule IDs match, no rule in YAML missing from markdown or vice versa). This protects against silent breakage when a future maintainer edits prose in the markdown without thinking about the runtime parser.

3. **Deterministic prior-run discovery algorithm.** My position assumed "most recent prior raw-run" was self-explanatory. Codex is right that ambiguity here is dangerous because cumulative replacement at GSC is irreversible. Concrete algorithm to add to SUBROUTINE.md:
   - Enumerate `seo/<site-slug>/backlink-pulls/*/`.
   - Exclude the current run's folder.
   - Parse each folder name as a timestamp using a strict format (e.g., ISO-8601). Folders that don't parse → ignored with a warning.
   - Sort remaining folders by parsed timestamp, descending.
   - Pick the first folder whose `disavow.txt` exists and is readable as the prior raw-run.
   - If two or more folders tie on parsed timestamp → BLOCK with `prior-run-ambiguous` failure mode (extends the failure-mode list by one).
   - If zero folders remain after filtering → baseline (no prior raw-run).
   - `--prior-disavow` override bypasses this discovery entirely.

4. **`--prior-disavow` override location.** Codex flags this is undefined. Resolution: `--prior-disavow` is a subroutine input argument (CLI flag or programmatic parameter), NOT a manifest field. Reasoning: the manifest is the run's output; the override tells the subroutine which prior to read; that is an input. Document this clearly in SUBROUTINE.md `inputs:` section so it cannot drift to "manifest field" interpretation.

5. **GSC limits include comments, headers, and banners in line/file-size counts.** Codex's checklist item "Verify GSC limits include comments and headers in line/file-size counts" caught a real gap I missed. The 100,000-line limit and 2 MB file limit apply to the WHOLE FILE — comment lines, header banners, and the justification caveat banner all count. A verbose justification banner on a near-limit cumulative file could push it over. Concrete additions:
   - Formatter's GSC-limit enforcement counts ALL emitted lines (comments, headers, banners, blank separators), not just disavow rule lines, against the 100,000 limit.
   - File-size enforcement counts the byte total of the rendered output including all UTF-8 encoded headers and banners.
   - Add fixture: cumulative content + verbose justification banner pushes the file over 2 MB. Subroutine MUST block with `cumulative-file-size-exceeded`. Subroutine MUST NOT silently strip the banner to fit.
   - Add fixture: 99,990 disavow lines + 11 header lines + banner = 100,000+. Subroutine MUST block with `cumulative-line-limit-exceeded`.

6. **TLD collapse strictly isolated to aggressive output.** Codex's concern about "candidate contamination" is sharper than my position. I implicitly assumed per-domain and cumulative renderers would filter out TLD candidates. Make it explicit and verified: per-domain `disavow.txt` and `disavow-cumulative.txt` consume only candidates where `entry_type ∈ {domain, url}`. TLD candidates only appear in `disavow-tld-aggressive.txt`. Add fixture: candidate list contains a TLD-collapse candidate; per-domain output and cumulative output do NOT contain a `domain:.<tld>` line; aggressive output DOES (or reviewer-only banner if syntax unresolved).

**Push back — two places I disagree:**

7. **Phase 3 timing: between Phase 1 and Phase 5 is fine; not "before Phase 1."** Codex frames cross-issue back-edits as something that must precede Phase 1. I disagree. Phase 1 (research execution) does not depend on [14]/[15]/[04]/[08]'s planning brief content — it depends on external sources (GSC help, Ahrefs help, Mueller transcript, patent kit). Phase 2 (subroutine code) reads the kit and synthetic fixtures, not [15]'s actual schema; the integration with [15]'s real schema happens at Phase 5. So Phase 3 can land any time after Phase 1 and before Phase 5.

   What Codex's framing correctly catches is that Phase 0 dependency-alignment must happen first — and that's separate from Phase 3 itself. I accept the Phase 0 gate (point 1 above). I do not accept moving the actual rewrite (Phase 3) to before Phase 1. Phase 3 still happens in its current slot in the ordered execution structure; it's just preceded by a Phase 0 verification that the dependent briefs exist and have catalogued contradictions ready for Phase 3 to fix.

   The reason this matters: Phase 1 is the gating quality bar for the kit. If the implementer is forced to do Phase 1 + cross-issue rewrites simultaneously, attention splits and the kit suffers. Sequential phases protect Phase 1's research focus.

8. **TLD candidate placement in the typed `DisavowCandidate`.** Codex argues the base candidate pool should contain only domain-level evidence and TLD aggregation should happen IN the aggressive renderer. I push back gently. The planning brief explicitly defines `entry_type ∈ {domain, url, tld}` and `section ∈ {..., tld-collapse, ...}` in the `DisavowCandidate` schema. Keeping TLD candidates in the typed pool means:
   - TLD aggregation logic runs ONCE during candidate construction, not duplicated in the renderer.
   - The candidate pool is the canonical evidence ledger; queries against it (e.g., manifest source breakdown) see TLD candidates uniformly.
   - The renderer is still a thin filter+sort+map pass.
   
   What Codex's framing protects against (per-domain or cumulative output emitting TLD lines) is the right discipline — and accept point 6 enforces it via per-renderer filtering and explicit fixture verification. The architectural choice (where aggregation lives) is stylistic; the discipline (TLD lines only in the aggressive file) is non-negotiable. My position keeps the planning-brief shape and adds the verification.

**Add — two places I should be tighter:**

9. **Reviewer-agent grep checks before sign-off.** My position mentions "no string formatting in render passes (reviewer-agent verifies)." Make this checklist explicit and grep-anchored:
   - `grep -rn 'spam.score\|"SS"\|Spam Score'` in `[11]`'s subroutine source AND `kit/disavow-rules/` files. MUST return zero results.
   - `grep -rn 'shared/deliverables.*disavow\|canonical.*disavow\|disavow.*canonical'` in `[11]`'s subroutine source. MUST return zero results.
   - `grep -rn 'truncate\|silent.*skip'` in cumulative-file handling. MUST return zero results unless paired with a comment explicitly forbidding the action.
   - `grep -rn 'rules-adopted\.md'` in subroutine source — should appear ONLY in the kit-reader module, not scattered.
   - `grep -rn 'string format\|f"\|format(\|sprintf\|template literal'` in render-pass source. Should return zero results — formatting is exclusively in the formatter module.
   
   Codify these as a Phase 5 sign-off subchecklist; reviewer-agent runs them.

10. **Justification banner verbosity is a separate trap from missing-banner.** My position covers banner missing on cumulative-file. Codex covers GSC limits including header content. The combined trap is: banner verbosity on a near-limit cumulative file pushes the file over 2 MB, and the formatter has to choose between dropping the banner (silently lying about justification status) or blocking. The correct behavior is to BLOCK — the analyst must triage. Concrete addition: the formatter MUST NOT have a "drop banner to fit" branch. The fixture from accept-point 5 (banner pushes file over 2 MB) verifies the BLOCK fires; reviewer-agent grep verifies no banner-stripping logic exists.

**Where Codex and I converge — preserve all of this in synthesis:**

- Phase 0 dependency check + Phase 3 authoritative-section rewrites for [14]/[15].
- Single formatter owning all string handling.
- Conditional kit consumption end-to-end (`per-url-on-isolated-page`, TLD syntax token).
- Reviewer-only banner with `manifest.disavow_summary.tld_syntax_status` field when syntax unresolved.
- Public-suffix-list fixture coverage of every documented suffix.
- Sponsored/UGC drop BEFORE candidate construction.
- Topicality alone never creates a candidate.
- Cumulative dedup KEY (normalized) vs LINE (first-seen preserved).
- Raw-run-only output paths; no canonical-pack reads anywhere.
- Aggressive output reviewer-only when syntax unresolved.

**One small accept I want to flag explicitly:** Codex's simpler alternative restates the planning synthesis (gate aggressive on syntax pinning, gate per-URL on adoption, gate cumulative on unambiguous discovery). It is not a degraded-scope alternative; it is the contract the planning brief already encodes. No change needed — both consultants converged on this implicitly.

**Net.** Six direct accepts (Phase 0 gate, structured companion file, deterministic prior-run discovery, `--prior-disavow` location, GSC limits include headers/comments, TLD-collapse strictly isolated). Two pushbacks (Phase 3 stays after Phase 1; TLD candidates remain in the typed pool with renderer-side filtering). Two additions (reviewer-agent grep checklist; justification-banner verbosity blocks rather than strips). The implementation synthesis should fold accepts 1–6 and additions 9–10 into the plan; preserve the existing Phase 1 → 2 → 3 → 4 → 5 ordering with the new Phase 0 prepended; preserve the typed `DisavowCandidate` shape from the planning brief.

## Addendum Log

- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
- 2026-05-03: Independent implementation position written from `implementation/plan.md` plus inherited `../planning/plan.md`. Codex's independent implementation position not read. Five positions: (1) Phase 1 is the load-bearing phase with explicit gate criteria; (2) within Phase 2, build typed `DisavowCandidate` + single formatter FIRST with isolated tests before any render pass exists; (3) cumulative file is the critical-correctness output (analyst submits it); verification weight reflects that; (4) Phase 3 cross-issue back-edits land as ONE coordinated commit; (5) build conditional kit consumption from the start — read `rules-adopted.md` at runtime, no hardcoded rule list. Sharpest implementation traps named: render-pass formatter drift, `root_domain()` parser drift, cumulative dedup non-equivalent collapse, prior-disavow path drift to canonical pack, `--prior-disavow` traversal, sponsored/UGC leak, cumulative silent-truncate. Fixture suite organized into 18 named input scenarios with deliberately-fake hostnames and TLDs. Reviewer-agent QA pass mandatory before sign-off.
- 2026-05-03: Rebuttal addendum written against Codex's independent implementation position only (Codex's pending rebuttal addendum was not read). Six direct accepts: (1) Phase 0 dependency-alignment gate before Phase 1 with grep-catalogued contradictions in [14]/[15] main bodies; (2) structured companion file `rules-adopted.yaml` for machine-read alongside the human-authoritative markdown; (3) deterministic prior-run discovery algorithm with `prior-run-ambiguous` failure mode added; (4) `--prior-disavow` override declared as subroutine input argument, not manifest field; (5) GSC line/file-size limits include all emitted lines (comments, headers, banners) — banner-pushes-over-limit fixture added; (6) TLD candidates strictly isolated to aggressive output via per-renderer filtering + explicit fixture. Two pushbacks: (7) Phase 3 stays in its current slot after Phase 1; only the Phase 0 verification step moves earlier; (8) TLD candidates remain in the typed `DisavowCandidate` pool with renderer-side filtering rather than aggregation in the renderer. Two additions: (9) reviewer-agent grep checklist anchored to specific patterns (`spam.score`, canonical-pack disavow path, `truncate`, render-pass string formatting); (10) justification-banner verbosity must BLOCK on overflow, not silently strip. Convergence preserved on single formatter, conditional kit consumption, reviewer-only banner discipline, sponsored/UGC drop, topicality corroboration, cumulative dedup KEY vs LINE, raw-run-only outputs.

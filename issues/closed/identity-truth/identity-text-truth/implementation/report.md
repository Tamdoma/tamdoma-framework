# Implementation report: identity-text-truth

Serial-solo run (one unit per plan; no workers). Implement A did all work.

Base: `a565da8da13ad2248cb2fedc4c9f981f94279c8b` (origin/main at implement start)
Head: `3989c1c5725d0b6825b1c2554e3ea2588f0d7afd`

Refresh history: opening rebase `b4ed2738b1` -> `a565da8da1` (branch had no own commits yet; clean). Post-commit refresh: no-op, origin/main had not moved.

## Changed files and reasons

1. `.claude/skills/arch-define-entity/data/editorial-identities.json` — text-only rewrite of identity fields per the rule (D1/D2); ids, order, count, `_schema_version` untouched (no `identity_id` line in diff).
2. `.claude/skills/arch-define-entity/SKILL.md` — one rule sentence added to the Purpose paragraph describing the pool (D3).
3. `.claude/skills/arch-define-entity/test/select-identity.test.ts` — `validPersona` fixture literals (lines 74-75) updated verbatim to ed-03's rewritten `topic_focus` and `research_method` (D4); commit carries the `Test-Change:` trailer citing design.md's fixture-update line.

Commit: `3989c1c572` (single commit, all three files).

## Criterion 1 verdict record — per id, per field

Rule applied: the text says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show. Test used per cell: naming a kind is a violation when honesty requires the site to produce instances of that kind (an artifact class, a provenance class, or a figure). Subject matter (cost, pricing, quality, safety, urgency) stays. Borderline resolutions are marked.

| id | field | verdict | reason |
|---|---|---|---|
| ed-01 | site_reason | kept | Subject matter only (telling routine from serious); names no kind. |
| ed-01 | topic_focus | kept | Warning signs, cost separation, questions — subject matter, no artifact kind. |
| ed-01 | research_method | changed | Named artifact/provenance kinds: "published guidance", "official rules", "independent checklists" — none of which the site must show. Rewritten to cross-checking the sources it cites generically; keeps the comparison character. |
| ed-01 | voice | kept | Style descriptor; names no record or figure. |
| ed-02 | site_reason | kept | Subject matter (prep work); no kind named. |
| ed-02 | topic_focus | kept | Steps, order, what to gather — subject matter. |
| ed-02 | research_method | changed | Named kinds: "official instructions", "requirement lists", "what practitioners publish" (provenance class). Rewritten to rebuilding sequences from the sources it cites generically. |
| ed-02 | voice | kept | Style descriptor. |
| ed-03 | site_reason | kept | Cost and staying power are subject matter; no figure promised. |
| ed-03 | topic_focus | changed | Borderline, resolved to change: "fee structures" as written pairs with the old method's fee schedules, and the shape-of-pricing reading is better served by "cost structures", which unambiguously names subject matter rather than an artifact; keeps the comparisons character. |
| ed-03 | research_method | changed | Named kinds: "published fee schedules", "agreement terms", "consumer complaint records" — the exact promised-evidence classes the rule bans. Rewritten to comparing what the sources it cites claim about cost and commitment. |
| ed-03 | voice | kept | "Names trade-offs plainly" is a style promise, not a figure kind. |
| ed-04 | site_reason | kept | Subject matter (lasting results, cost of cutting corners). |
| ed-04 | topic_focus | kept | Outcomes, upkeep, failure modes — subject matter. |
| ed-04 | research_method | changed | Named kinds: "documented outcomes", "care schedules". Rewritten to tracing failures the sources it cites describe back to their causes. |
| ed-04 | voice | changed | "Sticker price" is a figure the site would have to show to be honest (a quoted purchase figure). Rewritten to "counts maintenance cost as part of the true cost" — the same attitude without a promised figure. |
| ed-05 | site_reason | changed | Borderline, resolved to change: "Technical documents" names a document kind; even though the sentence claims translation rather than collection, the kind name is removable at no cost. Rewritten to "Dense technical material" — subject matter, no artifact. |
| ed-05 | topic_focus | changed | Named kind: "official forms"; "rules" and "requirement documents" also named artifact classes. Rewritten to plain-language readings of rules, requirements, and the steps they demand — subject matter only. |
| ed-05 | research_method | changed | Named kinds: "primary documents" (provenance class), plus the implied requirement documents. Rewritten to stripping each requirement the sources it cites state down to what it asks of the reader. |
| ed-05 | voice | kept | Style descriptor. |
| ed-06 | site_reason | kept | Cost/hidden-cost subject matter; "quotes" names the phenomenon discussed, not an artifact the site shows. |
| ed-06 | topic_focus | changed | "Line-item cost breakdowns" is promised evidence verbatim in the brief's banned examples. Rewritten to "What a job really costs line by line" — line-by-line cost as subject matter, no promise to display breakdown artifacts. Hidden fees and quote divergence stay (subject matter). |
| ed-06 | research_method | changed | The #1006 defect verbatim: "Collects published price ranges and official fee schedules, then reconstructs realistic totals" — named artifact kinds plus a promised figure ("realistic totals"). Rewritten to counting what the sources it cites say about cost and flagging what quotes leave out. |
| ed-06 | voice | changed | "Shows its math" is promised evidence verbatim in the rule. Rewritten to "counts what others leave out" — numbers-first attitude without promising displayed figures. |
| ed-07 | site_reason | kept | Subject matter (urgency triage). |
| ed-07 | topic_focus | kept | Triage, first steps, boundaries — subject matter. |
| ed-07 | research_method | changed | Named provenance kinds: "safety guidance from professional bodies", "official guidance". Rewritten to comparing what the sources it cites say about urgency and marking disagreements — keeps the disagreement-marking character. |
| ed-07 | voice | kept | Style descriptor. |
| ed-08 | site_reason | kept | Subject matter (add-on value vs marketing). |
| ed-08 | topic_focus | kept | Add-on value, benefit windows, fine print on offers — fine print here names what is discussed (subject matter), not an artifact the site displays; borderline, resolved to keep because the object is bundled offers' terms as a topic, mirroring ed-11's agreement terms which the brief's rule leaves untouched as subject matter. |
| ed-08 | research_method | changed | Named kinds: "offer terms", "independent studies". Rewritten to weighing claimed benefits against what the cited sources' evidence supports. |
| ed-08 | voice | kept | "Distrusts headline savings figures" is skepticism toward figures, not a promise to show them. |
| ed-09 | site_reason | kept | Subject matter (local conditions, timing). |
| ed-09 | topic_focus | kept | Regional factors, timing, local patterns — subject matter. |
| ed-09 | research_method | changed | Named kinds: "official guidance" (provenance), "regional data", "independent local reporting" (artifact/provenance classes). Rewritten to checking claims against what the cited sources say about local conditions and timing. |
| ed-09 | voice | kept | Style descriptor. |
| ed-10 | site_reason | kept | Subject matter. |
| ed-10 | topic_focus | kept | Subject matter. |
| ed-10 | research_method | kept | "Tests each suggestion against cost, skill level, and what a non-expert can actually do" names no kind of source, record or figure — it is an evaluation posture over suggestions, not a promise of test records. Borderline, resolved to keep: "tests" is informal (weighs/judges), and no artifact class is named. |
| ed-10 | voice | kept | Style descriptor. |
| ed-11 | site_reason | kept | Subject matter (promises vs paperwork as a phenomenon). |
| ed-11 | topic_focus | kept | Agreement terms, exclusions, claims — subject matter of the reading, mirroring the rule's allowance; the site discusses terms as a topic. Borderline, resolved to keep, same reasoning as ed-08 fine print. |
| ed-11 | research_method | changed | Named artifact kind: "sample agreements". Rewritten to reading what the sources it cites commit to line by line — keeps the line-by-line character without promising displayed agreements. |
| ed-11 | voice | changed | "Quotes the paperwork" promises displayed quoted contract text — a record the site would have to show. Rewritten to "takes the wording at its word" — literal-mindedness without the display promise. |
| ed-12 | site_reason | kept | Subject matter. |
| ed-12 | topic_focus | kept | Constraints, priorities, compromises — subject matter. |
| ed-12 | research_method | changed | Named kinds: "published guidance" (provenance), "documented complex cases" — "documented cases" is verbatim in the rule's banned examples. Rewritten to comparing recommendations against the complicated situations the cited sources describe. |
| ed-12 | voice | kept | Style descriptor. |
| ed-13 | site_reason | kept | Subject matter. |
| ed-13 | topic_focus | kept | DIY boundaries, mistakes, failure costs — subject matter. |
| ed-13 | research_method | changed | Named kinds: "safety data", "official requirements" (artifact/provenance classes). Rewritten to comparing what the sources it cites say about safety, then drawing the boundary conservatively. |
| ed-13 | voice | kept | Style descriptor. |
| ed-14 | site_reason | kept | Subject matter. |
| ed-14 | topic_focus | kept | Comparisons, tiers, features — subject matter. |
| ed-14 | research_method | changed | "Competing descriptions" was already near-generic, but named no treatment of citation; rewritten to align what the sources it cites describe point by point — same operation, explicitly generic object. Borderline, resolved to change for consistency with the pool-wide pattern. |
| ed-14 | voice | kept | "Reads footnotes first" is a reading posture, not a promise to display footnotes. |
| ed-15 | site_reason | kept | Subject matter. |
| ed-15 | topic_focus | kept | Warning signs, compounding, check order — subject matter. |
| ed-15 | research_method | changed | The #1006 defect verbatim: "documented complaints and failure reports" — complaint records are verbatim in the rule's banned examples. Rewritten to tracing each failure the sources it cites describe back to the earliest sign they mention. |
| ed-15 | voice | kept | Style descriptor. |
| ed-16 | site_reason | kept | Subject matter. |
| ed-16 | topic_focus | kept | Second-opinion frameworks, proposals as a topic, questions — subject matter. |
| ed-16 | research_method | changed | Named kinds: "published pricing" (price ranges class), "independent sources" (provenance class). Rewritten to holding each claim the sources it cites make against the others. |
| ed-16 | voice | kept | Style descriptor. |
| ed-17 | site_reason | kept | Subject matter. |
| ed-17 | topic_focus | kept | Stages, warning signs, planning — subject matter. |
| ed-17 | research_method | changed | Named kinds: "published guidance", "documented cases" — the latter verbatim in the rule's banned examples. Rewritten to piecing together how situations unfold from what the sources it cites describe. |
| ed-17 | voice | kept | Style descriptor. |
| ed-18 | site_reason | kept | Subject matter (labels vs details). |
| ed-18 | topic_focus | kept | Premium claims, labels, marketing terms — subject matter. |
| ed-18 | research_method | changed | Named kinds: "independent standards", "documented evidence". Rewritten to holding each label against the details the cited sources give. |
| ed-18 | voice | changed | Borderline, resolved to change: "prefers evidence to labels" makes evidence-display the site's promise; rewritten to "weighs substance over labels" — the same grounded attitude without promising shown evidence. |
| ed-19 | site_reason | kept | Pricing as subject matter; a "real quote" is the phenomenon discussed, not an artifact promised. |
| ed-19 | topic_focus | kept | Pricing mechanics, negotiation, ballpark vs firm — subject matter. |
| ed-19 | research_method | changed | Named kinds: "published rate guides", "cost databases" — artifact classes the site does not show. Rewritten to comparing what the sources it cites say about pricing and explaining where they diverge. |
| ed-19 | voice | kept | Style descriptor. |
| ed-20 | site_reason | kept | Subject matter. |
| ed-20 | topic_focus | kept | Quality standards, shortcuts, finished look — standards as a topic of discussion, not a promise to reproduce standard documents; borderline, resolved to keep on the same reasoning as ed-11 terms. |
| ed-20 | research_method | changed | Named kinds: "published standards", "professional guidance" (artifact/provenance classes). Rewritten to restating what the sources it cites set out as plain checks a reader can apply — keeps the checklist character without promising standard documents. |
| ed-20 | voice | kept | Style descriptor. |

Count: 80 cells, 27 changed, 53 kept. `research_method` changed in 19 of 20 records (all but ed-10); `voice` changed in 4 records (ed-04, ed-06, ed-11, ed-18); `topic_focus` changed in 3 (ed-03, ed-05, ed-06); `site_reason` changed in 1 (ed-05).

## Criterion proofs

- **Criterion 1** (model-choice; reading recorded in plan.md `## Implementation notes` 2026-12-03): the verdict record above is the artifact the reviewing seat reads against the pool file. No test planned or run for the choice, per the standing-design model-choice line. Unproven by design: the semantic truth of each verdict is the reviewing seat's judgment.
- **Criterion 2** (proof by reading): `sed -n '/^## Purpose/,/^## Dispatch/p' .claude/skills/arch-define-entity/SKILL.md` on head `3989c1c572` shows exactly one sentence stating the rule, inside the pool-description paragraph; the rest of Purpose is unchanged. Observed and pasted in this report's evidence below.
- **Criterion 3**: `akrogon run-check --name c3-proof -- bun run test:entity-identity` on the rewrite before commit — `check c3-proof: 0` (`implementation/check-c3-proof-1796300930807-2307704.log`), 52 pass / 0 fail across 6 files: `selection_ids_pinned_across_rewrite`, `pool_content_ban_uc2`, `site_reason frames`, `pool_file_shape_uc1` all green on the rewritten pool. Draw mechanism unchanged (no code diff); ids/order verified unchanged in the diff (no `identity_id` line touched).

## akrogon verify

`akrogon verify` on committed head `3989c1c572`: **green** — setup exit 0 (`implementation/check-setup-1796300989772-2309955.log`), cheap exit 0 (`implementation/check-cheap-1796301010231-2309955.log`). Wall time: about 4 minutes (minutes-sized command; recorded per the wall-time rule).

## Commands run

| command | result | log |
|---|---|---|
| `bun run test:entity-identity` (pre-commit proof, run-check `c3-proof`) | 0, 52 pass | implementation/check-c3-proof-1796300930807-2307704.log |
| `akrogon verify` on head 3989c1c572 | green | implementation/check-setup-…-2309955.log, implementation/check-cheap-…-2309955.log |
| `sed` Purpose read (criterion 2 evidence) | one rule sentence present | quoted in report above |

## Known limitations

- Deployed snapshot personas keep their old text (signpost 5a): a rewrite of a site drawn before this change restates its old text. Stated in the brief as staying unproven by design.
- Recorded fixtures under `fixture-network/sites/site-3/04-content/briefs/` and `fixture-weave-recorder/copy-verdict.json` keep old pool text verbatim, per design — they are recorded data, not live copies.

## Unverified criteria

None beyond the model-choice parts above: criterion 1's semantic correctness and criterion 2's wording quality are the reviewing seat's read by design; the mechanical parts (pool shape, rule sentence present once, draw pins, bans, frames) are green.

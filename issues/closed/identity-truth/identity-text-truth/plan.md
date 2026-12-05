# Plan: identity-text-truth

Scope: pure text rewrite of the 20-record editorial identity pool, one rule sentence in the skill's Purpose, and the two fixture literals copying pool text. No code, schema, draw or consumer changes. No new tests, no machinery, no live or paid run (standing design, locked).

## Read-first paths

1. `.claude/skills/arch-define-entity/data/editorial-identities.json` — the pool, sole text-rewrite target
2. `.claude/skills/arch-define-entity/test/select-identity.test.ts` — all pool-content pins; fixture literals at lines 74-75
3. `.claude/skills/arch-define-entity/scripts/generate-persona.ts` — `selectEditorialIdentity` (line 559) and `hashIndex`/`pick` (lines 570-576), the text-free draw
4. `.claude/skills/arch-define-entity/SKILL.md` — Purpose section, where the pool is described
5. Design's standing-design model-choice line, governing criteria 1 and 2

## Decisions

- **D1** — Rewrite `data/editorial-identities.json` text-only. Per id and per field, apply the locked rule verbatim: the text says how the site treats the sources it cites and names no kind of source, record or figure the site would have to show. Subject matter (cost, pricing) stays allowed; promised evidence goes — price ranges, fee schedules, complaint records, documented cases, line-item breakdowns, "shows its math", and the rest the rule sentence carries. Keep verdicts (changed or kept, with reason) per id per field for the implementation report.
  - Application guidance (not verdicts): generic references to "the sources it cites", "what others publish", "competing claims" name no kind and are fine. The frequent violators are `research_method` fields naming kinds: ed-01 (published guidance, official rules, checklists), ed-02 (official instructions, requirement lists), ed-03 (fee schedules, complaint records), ed-04 (documented outcomes, care schedules), ed-05 (primary documents, official forms), ed-06 (published price ranges, fee schedules), ed-08 (offer terms, independent studies), ed-09 (regional data, local reporting), ed-11 (sample agreements), ed-12 (documented complex cases), ed-13 (safety data), ed-15 (documented complaints, failure reports), ed-16 (published pricing), ed-17 (documented cases), ed-18 (independent standards, documented evidence), ed-19 (rate guides, cost databases), ed-20 (published standards). `topic_focus` violators: ed-03 (fee structures — borderline, "what fees look like" as subject matter is allowed), ed-05 (official forms), ed-06 (line-item cost breakdowns — line items are promised evidence per the rule). `voice` violators: ed-06 ("shows its math" — a promised figure), ed-11 ("quotes the paperwork" — promised quoted material), ed-18 ("prefers evidence to labels" — borderline). `site_reason` fields mostly treat subject matter and survive. Borderline calls are the implementer's recorded choice; this list is a scan aid, not a locked mapping.
- **D2** — Rewrite constraints the new texts must satisfy (existing pins, locked by brief criterion 3): no `BANNED_PATTERNS` hit (digits; credentials; treatment words incl. `patient`; staffing words incl. `writer`, `team`, `editors`; date words incl. `since`, `years`), no `site_reason` opening with "This site", no two records sharing their first three normalized `site_reason` words. The rule's natural phrasing ("what the writer does") cannot be copied into a text because `writer` is banned. Distinctness must be re-checked across all 20 rewritten `site_reason` openings, not just edited ones.
- **D3** — Add exactly one sentence stating the rule in `arch-define-entity/SKILL.md` Purpose, inside the existing paragraph describing the pool (the sentence naming the 20-record draw). The sentence states the rule in the brief's words, not a paraphrase that drops "names no kind of source, record or figure the site would have to show".
- **D4** — Update the two fixture literals in `select-identity.test.ts` lines 74-75 (`validPersona.editorial_identity.topic_focus` and `research_method`) verbatim to ed-03's rewritten texts. Nothing compares them to the pool (design B); the update keeps the fixture honest. No other test file copies pool text. The commit touching `select-identity.test.ts` carries the `Test-Change: .claude/skills/arch-define-entity/test/select-identity.test.ts <source and reason>` trailer in its final trailer block, citing design.md's fixture-update line as the source.
- **D5** — Recorded fixtures stay untouched: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/*.json` (old ed-06 text) and `.claude/hooks/tests/fixtures/fixture-weave-recorder/copy-verdict.json` are recorded data per design B. Deployed snapshot personas keep old text (signpost 5a) — stated as the leaf's standing limitation. No edit to `generate-persona.ts`, schemas, consumers, or quickref; quickref.md names no field text, so no other doc goes stale.

## Needed interfaces

No new interface. Consumes existing exports `selectEditorialIdentity`, `generatePersona` from `scripts/generate-persona.ts` and the runner `bun run test:entity-identity` (`bun test --isolate ./.claude/skills/arch-define-entity/test/`), both present at AKROGON_BASE.

## Wave checklist — serial-solo

**Wave 1 / U1 (sole unit, serial-solo)** — implement A implements directly, no workers.

Owned paths:
- `.claude/skills/arch-define-entity/data/editorial-identities.json`
- `.claude/skills/arch-define-entity/SKILL.md`
- `.claude/skills/arch-define-entity/test/select-identity.test.ts` (fixture literals only)
- `implementation/report.md` verdict record under the leaf folder

Shared test resources: none. Dependencies: none.

Steps:
1. Rewrite the pool per D1/D2. Record every verdict (id, field, changed|kept, reason) — 80 cells, kept cells included.
2. Add the rule sentence per D3.
3. Update the two fixture literals per D4 once ed-03's final texts exist.
4. Commit product+doc changes; the commit touching `select-identity.test.ts` carries the `Test-Change:` trailer per D4.
5. Write the verdict record into `implementation/report.md`.

Why serial-solo: the fixture-literal update (U1 step 3) depends on the rewritten ed-03 texts, forcing seriality for any split; and a SKILL.md unit split from the pool unit would have two writers independently rendering the same rule sentence's scope (which cells violate), inviting divergence the review then has to reconcile. One mind owns the rewrite, the sentence and the fixture in one pass.

## Criterion proofs

### Criterion 1 — every field of all 20 identities meets the rule; verdicts recorded with reasons

Model-choice criterion (standing design): which cell violates the rule is a model's choice. No test, case or deliberate break holds an expected value for any rewritten text; no word-match or similarity test is planned or allowed (design exclusion).

- **Record (function-checked)**: the verdict record in `implementation/report.md` — one line per id per field (80 lines), each with a non-blank verdict (`changed`/`kept`) and non-blank reason; every referenced identity id resolves to the pool. The reviewing seat reads this record against the pool file. The pool file itself keeps valid shape under `pool_file_shape_uc1` (20 records, valid ed-NN ids, non-blank string fields) inside the criterion-3 proof command — a real function check, since a rewrite that blanked or dropped a field fails it.
- **Choice (never tested)**: the run this leaf makes anyway is the criterion-3 proof run on the rewritten pool; the paths the reviewing seat reads are `implementation/report.md` (verdicts+reasons) and the rewritten `editorial-identities.json`. Stays unproven: the semantic truth of each verdict — whether the final text actually complies — is the reviewing seat's judgment by design.
- Observation: review read of report and pool. Size: minutes. Rerun trigger: the reviewing seat re-reads at check.review on the final head.
- Real boundary: the pool JSON as written to the persona artifact; product failure caught: none mechanically — by design.

### Criterion 2 — `arch-define-entity/SKILL.md` Purpose states the rule once

- Proof by reading (the artifact is documentation; no mechanical test is planned — the design's "no new test" line governs, and an exact-text match would be a proxy for the choice of wording).
- Observation command: `sed -n '/^## Purpose/,/^## /p' .claude/skills/arch-define-entity/SKILL.md` — the reviewing seat reads one rule sentence inside the pool description. Before state: no rule sentence anywhere in Purpose (verified at planning). After state: exactly one. Product failure caught: the rule existing only in the pool data, where no future editor of the pool sees it — divergence regrows.
- Size: seconds. Rerun trigger: `SKILL.md` changed since the reviewed head.

### Criterion 3 — draws unchanged; rewritten fields meet existing content bans and `site_reason` constraints

Proof command (runner exists at AKROGON_BASE, one invocation):

```
akrogon run-check --name c3-proof -- bun run test:entity-identity
```

Real boundary: the actual pool file loaded by `select-identity.test.ts` through the same `loadPool()` the production tests use. Before state (base pool): green — baseline run `check c3-baseline-green: 0` (log `implementation/check-c3-baseline-green-1796300360556-2283500.log`), 52 pass across 6 files. After state: green on the rewritten pool. Product failure caught: a rewrite that reorders records, blanks a field, or breaks bans/frames ships identities pages may not state or duplicate framings across sites. Size: seconds (2.2 s observed). Rerun trigger: any change to `data/editorial-identities.json`, the test file, or `scripts/generate-persona.ts` since the last green.

Mechanism trace for "same seeds draw the same identity ids": `selectEditorialIdentity` sorts eligible records by `identity_id` and indexes them with `pick` = `sha256(seed|label) mod length` (`generate-persona.ts:559-576`); the identity seed derives from `niche|geography|site_type|seed|canonical_identity_blacklist` (quickref determinism contract, confirmed in `generate-persona.ts:455`). No text field enters the ordering, the seed or the index, so a pure text rewrite cannot change any draw for any seed. The pin test `selection_ids_pinned_across_rewrite` covers implementer error against this mechanism (reordered or renamed records, count changes), and `pool_file_shape_uc1` covers count/uniqueness/non-blank shape.

Condition tracing — each criterion-3 condition, its violating decision error, the existing case, and its red demonstration at planning (temporary edits, all reverted; worktree confirmed clean after):

| Condition | Case that fails on violation | Demonstrated red (run-check log) |
|---|---|---|
| Content bans hold on rewritten fields (D2) | `pool_content_ban_uc2` | `check c3-red-R1-banned-digit: 1` — digit appended to ed-06 `topic_focus`; `implementation/check-c3-red-R1-banned-digit-1796300370065-2284253.log` |
| No `site_reason` opens with "This site" (D2) | `site_reason frames` test | `check c3-red-R2-opening: 1` — ed-01 `site_reason` prepended; `implementation/check-c3-red-R2-opening-1796300378439-2284619.log` |
| No two records share first three normalized `site_reason` words (D2) | `site_reason frames` test | `check c3-red-R3-collision: 1` — ed-02 rewritten to open "Telling a routine …" colliding with ed-01; `implementation/check-c3-red-R3-collision-1796300386144-2284945.log` |
| All 20 ids keep their order; count and id set unchanged (D1) | `selection_ids_pinned_across_rewrite` (order assertion) | `check c3-red-R4-order: 1` — ed-01/ed-02 array positions swapped; `implementation/check-c3-red-R4-order-1796300396571-2285559.log` |
| Same seeds draw same ids | `selection_ids_pinned_across_rewrite` (three pinned draws) | Same case as R4 for implementer error; the general property holds by the mechanism trace above — the draw is text-free, so no text rewrite can violate it. A count or id change is additionally caught by `pool_file_shape_uc1` (count 20, exact id set) and the pin's expectations. |

Note on R4's coverage: swapping array positions exercises the order assertion specifically; renaming ids or changing the count also fails the pin or shape test through their own assertions. The pinned-draw assertions (`ed-16`, `ed-14`, `ed-13` for the fixed seeds) pass before and after because selection sorts by id — they prove seeds-to-ids stability, not text stability, which is the mechanism trace's job.

## New tests at planning

None. Every done-criterion is proven by an existing test or check, or is read by the reviewing seat under the model-choice line (design, locked). The fixture-literal update is not a test addition; its commit carries the `Test-Change:` trailer per the trailer rule for changing an existing test-matched file. Therefore no test commit precedes product code in this leaf and no intended-red comparison applies.

## Docs affected

One line of doc impact: `.claude/skills/arch-define-entity/SKILL.md` Purpose gains the rule sentence (criterion 2). No other agent or human doc is affected — verified by grep over the repo for pool-text phrases: the only live copies are the fixture literals at `select-identity.test.ts:74-75` (updated per D4); `kit/quickref.md` describes the pool by count and keys only; remaining matches are recorded fixture data that stays (D5).

## Limitations preserved

Personas already deployed keep their snapshot text (signpost 5a): a rewrite of a site drawn before this change restates its old text. Stated in the brief; nothing in this leaf migrates them.

## Open questions

The design names no `Open for the plan:` questions. No credentials — `akrogon status` shows no `Missing:` lines and the design names no env. No operator action required.

## Implementation notes

- 2026-12-03: model-choice readings recorded at implement start per the implement-issue rule. Criterion 1 ("every field meets the rule", verdicts recorded) and criterion 2 ("Purpose states the rule once") are read in the model-choice form: the deciding judgments (which cell violates, the sentence's wording) are a model's choices and take no test; the recorded artifacts (`implementation/report.md` verdict table, the Purpose paragraph) are read by the reviewing seat. Function checks stay: `pool_file_shape_uc1`/`pool_content_ban_uc2`/`site_reason frames`/`selection_ids_pinned_across_rewrite` inside criterion 3's proof command, plus the record-exists/valid-references/non-blank-reason reading of the verdict table. No count, share or text match decides either criterion.

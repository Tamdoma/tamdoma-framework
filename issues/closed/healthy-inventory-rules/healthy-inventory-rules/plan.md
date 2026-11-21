# Plan: healthy-inventory-rules

Slot A synthesis, 2026-11-21. Source: brief.md + design.md (healthy-inventory Taken 1a 2a + Correction 2026-11-21). No `Open for the plan:` items. `env_names: []`; no `Missing:` lines in `akrogon status healthy-inventory-rules`; `grants: []`, no paid or live operations this leaf. The Rule Table is a model-facing input of the `triage-rule-edges` recording family; re-record is held on needs row N1 in `triage-rule-edges-rerecord`, not run here.

## Decisions

- **D1 — One `info` / `external` inventory row per category, plus the 3xx and `word_count_change` rows.** Ten new Rule Table rows in `spider-findings-triage.md`, each stating its literal ingest values and carrying the precedence line "when no defect row of this category matches" (design Taken rows, D C2/E4.2, D C4, D P1, B F3, D C3). Severity vocabulary: the `word_count_change` row is `info` / `review-needed`; every other new row is `info` / `external` except `internal-link` 3xx, `warning` / `auto-fixable`.
- **D2 — `internal-link` rows.** New: "any link `type` to a 2xx target, or a `Blocked by robots.txt` status-0 link to a host outside the audited host, when no defect row of this category matches" → `info` / `external`, context only. And: "a link to a 3xx target, when no defect row of this category matches" → `warning` / `auto-fixable`, the `redirected-inlink` guidance; collapsed into one plan item with a `redirected-inlink` finding for the same pair when the pack holds one (extended tier has no 3xx-inlinks export, so an unmatched 3xx link still gets the row on its own finding). Status-0 links to the audited host and links to 4xx/5xx targets keep falling to the Runtime Safety Rule; no row names them (design names only the robots-blocked off-host case).
- **D3 — `canonical`, `pagination`, `javascript-rendering` rows.** `canonical` facts `self`, or `self` plus `pagination_member` → inventory (a `conflicting` or `other` fact never matches). `pagination` all four rel cells empty (`rel_next_1`, `http_rel_next_1`, `rel_prev_1`, `http_rel_prev_1` absent or empty) → inventory. `javascript-rendering`: no facts and `rendered_html_title` present → inventory; only fact `word_count_change` → `info` / `review-needed` with guidance "rendering changes body text; check whether indexable content depends on JavaScript" (D C3).
- **D4 — `page-title`, `h1`, `content-quality`, `image-asset` rows.** `facts` empty, no defect row of the category matches → `info` / `external` inventory; guidance keeps triage reading the literal values for placeholder copy. `page-title` inventory guidance names the 30 and 60 bounds from `libraries/on-page-elements-guide.md` Title Tags "Character Limits" as source.
- **D5 — The `page-title` length row names the bounds.** Existing row pattern rewritten to "`Title 1 Length` under 30 or over 60 characters, the bounds from `libraries/on-page-elements-guide.md` Title Tags 'Character Limits'"; stays `warning` / `review-needed` (D R6; the guide's own numbers, read at runtime by the criterion-1 test — guide says "Under 30" / "Over 60").
- **D6 — `## Process` steps 4 and 5 and `## Validation`.** Steps 4 and 5 merge into one collapse-rules step and carry three rules: the AMP collapse (kept), the sitemap-orphan/`inlinks` collapse (kept), the new `internal-link` 3xx + `redirected-inlink` collapse; plus the rule that the new inventory findings are counted per category in `remediation-plan.md`, never one plan item per row. Later steps renumber (6→5, 7→6, 8→7, 9→8). Validation gains two checklist items, appended after the sitemap-orphan line: the 3xx collapse and per-category inventory counts. Design names steps 4 and 5 and the section owned.
- **D7 — Untouched.** Ingest emitter and Runtime Safety Rule unchanged (locked). The three existing `review-needed` inventory rows (`h2`, `hreflang`, `external-link`) unchanged (D P2, recorded only). `unclassified-finding` stays `error`. Sibling leaf `csp-report-only-wording` owns the missing-CSP row wording. Per-link rows stay findings (dropping them reverses merged plan D6, recorded only).

## Read-first

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — the only product file: Rule Table, Process, Validation.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — registry rows naming the literal columns each category emits; allowed-category list.
- `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` — emitter `facts` names per category (`self`, `pagination_member`, `word_count_change`, `dimensions_not_reported`, empty `facts` for title/h1/content rows) and the evidence keys the row conditions name.
- `.claude/skills/test-audit-technical-seo/libraries/on-page-elements-guide.md` — Title Tags "Character Limits" (30/60), Meta Descriptions for the style the new rows mirror.
- `integrations/tests/seo-spider-subroutines.test.ts` — `ruleTableRows` parser, meta-description bound case, category-coverage case.
- `issues/chart/seo-audit-lane/forks/healthy-inventory.md` — Taken, the row texts the reviewing seat checks against.
- `issues/chart/seo-audit-lane/forks/signposts.md` — N1 (paid re-records, pending); this leaf spends nothing.
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` — severity/fixability enums (`external` = not a site defect).
- `docs/reference-index.md`, `learnings/LESSONS.md` — grounding index and lessons read; no lesson matches this leaf's mechanism (table-edit leaf, no new check machinery).

## Needed interfaces

`findings.json` `evidence` keys as emitted today: `facts[]`, `type`, `status_code`, `status`, `destination_address` (internal-link); `facts[]` (canonical); `rel_next_1`, `http_rel_next_1`, `rel_prev_1`, `http_rel_prev_1` (pagination, absent when empty); `rendered_html_title`, `word_count_change` (javascript-rendering); `title_1_length` (page-title). No emitter, schema, or signature changes.

## Waves

Serial-solo: one unit. The test file is committed in this pass; the remaining work is one file's prose — a single coherent change with no split that survives contact.

| Unit | Owned paths | Lands first | Shared test resource |
|---|---|---|---|
| U1 | `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` (Rule Table rows, Process, Validation), `integrations/tests/seo-spider-subroutines.test.ts` (committed this pass) | none | none |

Checklist (file → criterion):

- `spider-findings-triage.md` Rule Table — criteria 1, 2 (ten new rows + length-row rewrite).
- `spider-findings-triage.md` `## Process` — criterion 2 (collapse and per-category-count rules).
- `spider-findings-triage.md` `## Validation` — criterion 2 (two checklist items).
- `integrations/tests/seo-spider-subroutines.test.ts` — criterion 1 (new bound case, committed).

Docs affected: the subroutine file itself; no agent doc, no other human doc is affected.

## Done-criteria → proof

Runner semantics: `bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts` is the exact invocation the brief names (B F4); `bun test` is the repo's configured runner and the file already runs under `bun run framework:verify:cheap`.

### Criterion 1 — page-title bounds equal the guide's 30 and 60

Mechanical behavior: the `page-title` length row and the new inventory row name the too-short and too-long bounds from `libraries/on-page-elements-guide.md` Title Tags "Character Limits"; editing a bound number in either file alone turns the check red (the table cites the guide, the test reads the guide's numbers at runtime rather than hardcoding them).

- Boundary: the Rule Table rows versus the guide section, parsed by `ruleTableRows` in the test.
- Proof: new case `page-title lengths match the guide Title Tags Character Limits bounds` in `integrations/tests/seo-spider-subroutines.test.ts` (committed `305375a721`), command `akrogon run-check --name <label> -- bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts`. Size: seconds. Rerun trigger: any edit to `spider-findings-triage.md` or the Title Tags section of `on-page-elements-guide.md`.
- Red on main recorded: `check planned-red-main: 1` — the case fails `a page-title inventory row exists`, all 24 existing cases pass; log `implementation/check-planned-red-main-1795274100474-2940181.log` (first log `…-2939702.log` is the same command pre-`bun install`, module-resolution error, superseded).
- Condition checks (decision → condition → case/red):
  - D1/D4/D5 rows must name the guide's bounds, not other numbers → the bound assertions on both rows. Red shown: `check break-wrong-bounds: 1` — temporary rows naming 25 and 70 with the guide cited fail at `expect(text).toContain(shortBound)` (Expected "30"), log `implementation/check-break-wrong-bounds-1795274113359-2954802.log`; temporary edit discarded (`git checkout`).
  - "changing a value in one file only turns the check red": table-side shown above (bound in the table diverging from the guide fails). Guide-side traced: the test extracts `shortBound`/`longBound` from the guide at runtime, so a guide-only bound edit shifts `shortBound`/`longBound` and the unchanged table text fails `toContain`; no separate red shown because the extraction lines are the mechanism itself. A guide edit that drops the Character Limits subsection fails `expect(shortBound).toBeDefined()` the same way.

### Criterion 2 — each new row states its literal condition and the precedence line

Behavior locked: the literal conditions and severities in D1–D4, precedence text on each, 30 and 60 plus guide source on the two `page-title` rows; `## Process` carries the 3xx collapse and per-category counts; `## Validation` carries both items.

- Proof (mechanical part): the existing suite already asserts the schema half — every row carries one valid severity and fixability and a non-empty category (`triage has one rule table where every row carries exactly one valid severity and fixability`), every documented ingest category stays classified (`every documented ingest category is classified in the merged rule table without runtime gaps`), and Process still names the sitemap-orphan item. Command `akrogon run-check --name <label> -- bun test --isolate ./integrations/tests/seo-spider-subroutines.test.ts`. Size: seconds.
- Proof (wording part, model-choice reading): the literal condition text, guidance wording and checklist wording are authored model text with no one-right-answer source; per the standing-design model-choice line they take no text-match test. The reviewing seat reads the delivered table against `issues/chart/seo-audit-lane/forks/healthy-inventory.md` `## Taken` — the same file the brief names for this criterion. What stays unproven: the exact prose of each row and Process step; the record is the delivered `spider-findings-triage.md` diff.
- Condition checks:
  - Precedence "applies only when no defect row matches": each new inventory row carries the line in its pattern cell (D1). No test can hold the wording; the schema case keeps the row parseable. Traced: a new fact (e.g. a `conflicting` canonical) leaves the named literal sets unmatched and falls through to defect rows or the safety rule — that reachability lives in the model's reading, recorded by the criterion-3 re-record, not a mechanical gate.
  - "counted per category in the plan, never one plan item per row": authored Process text, read by the reviewing seat; no mechanical case (a count over output rows needs a triage run, which is the held re-record).

### Criterion 3 — stated unproven: the triage model applying the rows

No proof in this leaf. The model-facing input change is recorded by held leaf `triage-rule-edges-rerecord` on the new hand-written bundle `triage-inventory-rows` (one ordinary row per category, one missing-CSP row), run under needs row N1 (operator-approved paid re-record, pending in `forks/signposts.md`). The reviewing seat there reads the re-recorded `remediation-plan.md` with no expected value. The existing `triage-rule-edges` replay stays valid as recorded evidence of its old inputs (signpost 5a) and is unaffected by this leaf's doc-only diff — replay assertions read the committed `findings.json` and `remediation-plan.md`, not the current subroutine file.

## Implementation notes

- None yet.
- 2026-11-21, slot B: Process step 5 and Validation count `word_count_change`-only JavaScript findings in one `info` / `review-needed` item, as required by the design Taken preamble and JavaScript row. Step 4 still governs 3xx pairs.

## Notes for review

- The `internal-link` 3xx row applies even when no `redirected-inlink` finding exists in the pack (the `extended` tier has no 3xx-inlinks export; D E4.1) — the collapse is conditional on the pack holding the paired finding.
- Status-0 links to the audited host itself are not named by any row and keep the `unclassified-finding` path; that is the Taken text, kept deliberately.
- `bun install --frozen-lockfile --backend=copyfile` was run in this worktree before the recorded checks (fresh worktree had no `node_modules`); no source diff.

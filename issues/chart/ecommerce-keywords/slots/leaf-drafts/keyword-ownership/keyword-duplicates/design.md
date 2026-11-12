# Design: keyword-duplicates

## Binding decisions, verbatim

From issues/chart/ecommerce-keywords/forks/keyword-check.md, Taken (A's picks, 2026-11-12, under full autopilot; not operator words). Every block change here waits on the operator's answer to needs row N4 (issues/chart/form-delivery/forks/signposts.md); pending at charting.

- Q1: 1a. At the IA artifact: one function that reads the IA rows' keyword cell, run by arch-create-ia on every route before it reports done, refusing with both routes and the shared phrase; it reuses `parseIaRows` (`write-content/scripts/map-unit-types.ts`). Stated limit: a hand edit by the operator outside the skill is not checked. Reason: the keyword is born and changed in the IA and the agent that sees the refusal can fix it; N4's wording is "IA refuses". Rejected 1b (`meta-plan-summary.js` `planViolations`), 1c (both). Standing dissent: C would add a run point for locale meta files.
- Q2: 2a. Decode `&amp; &lt; &gt; &quot; &#39;` and numeric character references, Unicode NFC, lowercase, strip surrounding quotes, trim and collapse whitespace; skip empty and `-` (noindex pages carry `-` under the keyword-intent contracts rule). No diacritic folding, stemming, plural folding or page-type word list. No new dependency. Rejected 2b (fold diacritics, strip punctuation).
- Q3: 3a. Split the cell on " / " and compare every part against every part of every other route. Conflicts only between distinct routes; a route listed twice (tree and a second table) with the same keyword is one claim. Cost: a single-language keyword containing " / " is split. Rejected 3b. Standing dissent: B (one phrase per route and locale) and D (one language per cell).
- The function lives beside `parseIaRows` or imports it; no new IA parser. No refusal for intent overlap; that stays with the producer rule (leaf keyword-intent).

Consumes from keyword-intent (blocked-by): the contracts rule (`-` for noindex), changed ECOM-6 and SAB-6 text. Without it the unchanged SAB-6 and ECOM-6 formulas would prescribe collisions this check refuses.

Session signposts applied: 4a (a new blocking check only where no producer can guarantee the property and the failure reaches production silently; attaches to the changed artifact; every change to what blocks is the operator's decision, row N4); 6a (carried by `framework:update`; an existing IA with a duplicate is refused at its next IA run, the intended repair point; no migration).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: deterministic code, so criteria 1, 2, 4 and 5 are proven by the leaf's own tests at the CLI boundary (the check run on small IA files), cheapest sufficient; each new refusal shows one deliberate break turning its test red. Criterion 3 is route text, observable in the diff. No model run, no outside call, no grant.

## Leaf architecture

Owned surfaces: `.claude/skills/write-content/scripts/map-unit-types.ts` (`parseIaRows` returns the keyword cell; `IaRow` gains the field; emitted YAML unchanged), a check entry point under `.claude/skills/arch-create-ia/scripts/` or beside `parseIaRows` (plan decides), its tests under `.claude/hooks/tests/` (run by `hooks:selftest`, part of `framework:verify:core`), and the route text in `arch-create-ia/SKILL.md` (routes `default`, `ecommerce`, `national-brand`, `targeted`) and `subroutines/targeted/apply-change.md`. Process files are not touched by this leaf.

Consumers of changed state:
- `map-unit-types.ts` main, `hooks/tests/map-unit-types.test.ts` and `write-content/subroutines/prep/extract-unit-specs.md` Step 4 consume `parseIaRows`; the added field must not change emitted YAML (criterion 4, baseline: output on the committed spine fixture `family/ia/ecommerce.md` at the leaf's base).
- `parseIaRows` drops rows whose second field does not start with `/`, dedupes on route plus type, and falls back to the whole document when no Page Hierarchy or Inventory section exists; the check inherits that row set. A row with fewer than five fields is skipped (no new format refusal).
- Cross-skill import from arch-create-ia into write-content is an existing pattern (for example `admin-satellite-approve/scripts/resolve-gate.ts` imports from `dev-cf-domain-purchase`).

Exclusions: meta planning, write-content prose and the localization mirror are untouched; the producer rule is leaf keyword-intent; the stale 4-column rule in `test-audit-deliverable/libraries/rules/architecture.md` is recorded only.

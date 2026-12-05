# Rebuttal B: named-checks merged notes

Slot B, 2026-12-04. Disagreements only.

## Pain data

- D1 · "Done-criterion for the split leaf (B R4)" adds an owner I did not name. My R4 says the scoreboard reads `gate_runs`. The scoreboard is another chart's surface (`issues/chart/lean-scoreboard/`). Change: record it as a carry to that chart, or say which leaf of this chart may touch `.claude/scoreboard/`.

## Q1 the 14 gates

- D2 · The N3 row for `homepage-directions-valid` hides a wrong-stop risk, and T2 (b) turns it into an operator question it does not need. The rule denies every word of two or more characters in the client name, the client hostname, each business name override and each preferred domain (`design-satellite-homepage/scripts/check-homepage-directions.ts`, denylist block, `token.length >= 2`, hostname split on non-alphanumerics). A word is exempt only when the industry, a persona angle or a target keyword contains it. So a client name holding "and" or "home", or the hostname parts `www` and `com`, can refuse a direction that uses that word. Change: the leak stays an N3 row. The per-word match is a wrong-cause carry that waits for N3. No operator question.
- The rest: none.

## Q2 judges and scanners

- D3 · My O-J question is superseded. I checked: `grep -rh "severity:" _shared/libraries/impeccable-design-contract/rules | sort | uniq -c` gives 5 advisory and 3 density-capped, and the only `hard-fail` in `INDEX.md` is the legend sentence. The cut list is short by three items in `test-audit-design-impeccable/SKILL.md`:
  - `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: sanctions register invalid` (section `## HALT Conditions`) goes with the sanctions consult (8a, a guard goes with its part).
  - Waivers. Step 8 applies `impeccable-exceptions.md` after findings. With no blocking rule a waiver changes no outcome. The leaf cuts the step or states it stays as a label.
  - The frontmatter description ends "blocks unwaived hard-fail anti-patterns". It changes in the same leaf.
  Change: add the three to the cut line. `MISSING_INPUT` and `RULE_SCHEMA_MISMATCH` stay.
- D4 · "`check-review-edit.ts`: style findings and their rerun/HALT condition go under 3a (D)" is wrong on class, on rule and on mechanism.
  - Class. The eight `copy_shape` codes are not style and not scores. The script runs `dev-build-astro/scripts/extract-template-family.ts --check` and folds its `PAGE_DATA_MISFIT` lines into findings (`check-review-edit.ts`, comment "Composition-binding derivation (plan D12)" and `COPY_SHAPE_CODES`). The codes are defined in `dev-build-astro/scripts/lib/page-data/item-grammar.ts`. They say whether the reviewed copy still fits the page-data grammar, a yes or no fact.
  - Rule. Classes 3a covers a check that scores quality. None of these does.
  - Catcher. The build runs the same extractor in `prep/derive-page-data` (`dev-build-astro/SKILL.md`). A cut here moves the same stop later, at higher cost.
  - Mechanism. The skill has one line for every finding kind: "On a `REVIEW_EDIT_FINDING` line, fix your own edit and rerun. If it still fails, stop with HALT" (`write-review-copy/SKILL.md`). The merged file keeps that line in the bullet above (B R7) and cuts "their rerun/HALT condition" in this one. Both cannot hold.
  Change: drop the 3a cut. The eight codes are objective facts whose body lean-astro-lane owns (C's owner line already says so). If D names a code that is a wording rule, it is nominated under 2a by lean-astro-lane, and this script follows.
- D5 · Composition checkers owner. I withdraw my reason. "No build skill calls them" does not settle the owner, because `check-candidate-bindings.js` requires four `dev-build-astro/scripts/lib` files (`grep -n "require(" design-create-compositions/scripts/check-candidate-bindings.js`). Change: attribute "this chart" to me as a caller fact only.
- The rest: none.

## Q3 satellite network

- D6 · Wrong source and wrong attribution for the numbers. "Content overlap 0.3, DOM similarity 0.7, slug Jaccard 0.6 (`audit-core.ts`)" is not in my F6, and `audit-core.ts` holds none of those numbers. The thresholds come from each network's config. The schema gives a default of 0.3 for overlap only. The other two have the placeholder default `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` (`workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`). 0.6 and 0.7 appear in the two example configs only. Change: "set per network in config, schema default 0.3 for overlap, no default for DOM and slug". It matters for the proof: the fixture must set both, and `THRESHOLDS_NOT_CALIBRATED` fires for those two.
- D7 · T1 bundles two different things under one answer. Similarity asks whether "too alike" is protection, which is an N3 question. A Lighthouse floor is a stop on a quality score with run-to-run noise (C and D's #520 record, 87 then 93). Classes 3a already decides score stops with no question. The floors are config values too (`lighthouse_floors`, `LIGHTHOUSE_FLOOR_FAILED` in `check-lighthouse.ts`). The build skill has its own `lighthouse-floor` gate, owned by lean-astro-lane, with 18 passes of 18 local runs. Change: T1 asks about similarity only. Lighthouse floors are listed as decided by 3a, the scores go on the report read at the network gate, and lean-astro-lane is told so both floors get one answer. A single question must allow a split reply.
- D8 · T2 (b) asks the operator by name for four items with no differing evidence. Identical direction, identical intent sequence and identical design-system slug are exact yes or no repeats across two public sites, the same kind the earlier charts locked for chrome labels. D's own record keeps the favicon stop (`issues/closed/satellite-favicon/favicon-audit/brief.md`). The fourth item is D2 above, a leaf detail. Change: keep T2 as one question with (a) recommended. Show D's list as the named exceptions the operator may strike.
- Pitfalls, proof: none beyond D6.

## Research added

None.

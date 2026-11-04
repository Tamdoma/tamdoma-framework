# Plan: package-text-repeat

Slot A synthesis. Brief and design agree; no conflicts. Standing-design interpretation: proof is the real `check-site-design.ts --network` pass over hand-written packages in a temporary network directory; writer, repair and checker share `SITE_PACKAGE_RULES` enforced by `check-design-instructions.ts`; no model call, no credentials (design names none; `akrogon status` shows no `Missing:` lines).

## Decisions

- D1. CLI shape: `bun check-site-design.ts --network <network_root>` where `<network_root>` is a directory of site roots. Mode is selected by the `--network` flag; the existing `<site_root>` positional path is untouched. The pass scans every direct child directory that holds `SITE_PACKAGE_DIR/manifest.json` (via `hasSitePackage`), so sites without a saved package skip silently and a one-site network passes. No config or ledger read — the sibling boundary is directory entries, matching the design's "sibling boundary is the network's site package directories". Tests and SKILL.md both use a plain artifact root.
- D2. Extraction per site: read `manifest.json` with `parseSitePackage` (structural; `validateSitePackage` is not re-run — the per-site save check already validated on save and a per-site violation is single-mode work). Compared sources are `chrome.html` and every declared `templates/*` file only. `logo.svg`, `mark.svg`, `site.css`, fonts are never compared.
- D3. Literal-sentence surface: per file, strip `{{{...}}}` then `{{...}}` bindings (replaced by a space), replace every `<...>` tag with a space (inline HTML ignored inside a sentence; adjacent words join through the gap), then split on `sentence-splitter`'s `split()`, keep `Sentence` nodes whose raw text ends with `.`, `!`, `?` or `…` and carries at least four words, and key each by `normalizeSentence` imported from `write-satellite-content/scripts/verify-network.ts` (already exported). `pageSentences` is not used (strips footers). Entity-coded text (`&amp;`) is left as-is: punctuation chars collapse to spaces under `normalizeSentence` equally on both sides, so equality is unaffected.
- D4. Refusal rule: one `SitePackageViolation` per (site, repeated-sentence) with rule `SITE_PACKAGE_TEXT_REPEAT`, detail `<site>/<file>: "<sentence>" also on <other-site>` naming the original-cased sentence and every other site. A norm seen on 2+ sites refuses each of them. Within-site repetition is out of scope (cross-site comparison only, per the locked axes).
- D5. Repair routing: on refusal, the pass writes `<site>/05-design-system/design-review-request.json` per refused site via `writeJsonAtomic`. Two cases, matching prep's `isConsumed` semantics: an unconsumed existing request is merged (all fields preserved, `reasons` unioned, `pairs` unioned when both arrays exist); a consumed request (or none) is overwritten fresh `{reasons, pairs, source: 'package-text-repeat'}` — a consumed request's `design_revisions` ceiling would otherwise eat the new refusal (`revision >= target` → consumed → no handoff). The variety reviewer likewise overwrites (verify-rendered-review.ts ~line 845). `design-prep.ts` already reads this file into `repair.reasons` repair units — no new routing file, no prep change.
- D6. Skill step: SKILL.md gains a numbered step between step 4 (record-design-step after each dispatch) and step 5 — after every design round's site dispatches return, run `bun .claude/skills/_shared/scripts/check-site-design.ts --network <network_root>`; when it refuses sites it has written `design-review-request.json` under each, so re-run `design-prep.ts` and dispatch the emitted repair units as another round, repeating until the pass exits 0. This is the design's open question resolved: the pass is the closing step of each round, after the parallel dispatch wait, before the phase records completion, and refused sites take the same prep→repair-unit path as the variety reviewer's request files.
- D7. Rule text: `SITE_PACKAGE_TEXT_REPEAT` joins `sitePackageRules()` in `site-design.ts` verbatim, e.g.: `SITE_PACKAGE_TEXT_REPEAT: the network save pass (check-site-design.ts --network <network_root>, run once per design round) refuses each site whose chrome or template literal sentence — normalized, at least four words, ending in sentence punctuation — equals another site package's literal sentence, naming the sentence and the other sites. Bindings and interface labels are not compared.` `check-design-instructions.ts` then forces the same fenced block into `site-design.md` and `site-design-repair.md` (the shared-definition invariant the design requires).
- D8. Spine: `execChainDesignCheck` (chain step `chain-per-site-design-check`, script/real) additionally spawns `bun check-site-design.ts --network <chainRoot>` after its per-site loop and throws `CHAIN_DESIGN_CHECK_FAILED` on nonzero exit — the homepage-chain fixture packages carry almost no literal text, so the step stays green. Its `writes` row gains `chainSiteDirs('05-design-system/design-review-request.json')` (only written on refusal). `test/fixture-network/README.md` and `blueprints/satellite-network-v2.md` step descriptions updated one line each.

## Read-first

- `.claude/skills/_shared/scripts/check-site-design.ts` — single-site gate; add `--network` branch.
- `.claude/skills/_shared/libraries/site-design.ts` — `parseSitePackage`, `hasSitePackage`, `SITE_PACKAGE_DIR`, `sitePackageRules`, `SitePackageViolation`; hosts `packageSentences` + `checkNetworkPackageSentences`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `normalizeSentence` (line ~1200), `split`/`SentenceSplitterSyntax` usage (line ~1180).
- `.claude/skills/design-satellite-homepage/SKILL.md` — numbered closing steps; the new step lands between 4 and 5.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `design-review-request.json` consumption, `isConsumed`, request record shape (lines ~198-235, 525-560).
- `.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts` — existing proof that a request file routes to a repair handoff; do not duplicate.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — `checkSubroutines` verifies the verbatim rule block; run after rule-text change.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `execChainDesignCheck` (~line 803), `chainSiteDirs`, step `writes` (~line 1349).
- `.claude/skills/_shared/libraries/atomic-write/` — `writeJsonAtomic` for the request file.

## Interfaces

- `packageSentences(html: string): { text: string; norm: string }[]` — new export in `site-design.ts`.
- `checkNetworkPackageSentences(entries: { siteId: string; packageDir: string; pkg: SitePackage }[]): SitePackageViolation[]` — new export in `site-design.ts`.
- `bun check-site-design.ts --network <network_root>` — exit 1 + `SITE_PACKAGE_TEXT_REPEAT` lines + `design-review-request.json` per refused site; exit 0 silent.
- `design-review-request.json` record: `{...existing, reasons: string[] (unioned), source: 'package-variety'|'package-text-repeat'}` — readers ignore extra keys; `reasons` is the consumed field.

## Waves

All units share `check-site-design.ts`/SKILL.md surface ordering only where named; paths are disjoint per unit but U1 owns the checker + library while U2 and U3 depend on its locked CLI and request-file behavior.

- Wave 1 — U1 (the whole code change):
  - Owns: `.claude/skills/_shared/libraries/site-design.ts`, `.claude/skills/_shared/scripts/check-site-design.ts`, `.claude/skills/design-satellite-homepage/SKILL.md`, `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `package.json` (`test:homepage-design` gains the new test file).
  - Rationale: SKILL.md's step must name the final CLI; the fixture step calls the final CLI; the md rule blocks are generated from the library; splitting these across workers would leave each half referencing an interface it does not own. Serial-solo candidate — every wave holds one unit, so this run is serial-solo and A implements the plan itself.
  - Shared test resource: the committed `homepage-chain/site-packages` fixture (read-only) and the `test:homepage-design` script (one line appended).

## Checklist

- `.claude/skills/_shared/libraries/site-design.ts`: `packageSentences`, `checkNetworkPackageSentences` exports; `SITE_PACKAGE_TEXT_REPEAT` line in `sitePackageRules()`; import `normalizeSentence` from verify-network.
- `.claude/skills/_shared/scripts/check-site-design.ts`: `--network <root>` mode (usage line updated); site scan via `hasSitePackage`; prints violations; merges/writes `design-review-request.json` via `writeJsonAtomic`.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` + `repairs/site-design-repair.md`: fenced rule block regenerated to include `SITE_PACKAGE_TEXT_REPEAT` (verbatim `SITE_PACKAGE_RULES`).
- `.claude/skills/design-satellite-homepage/SKILL.md`: new closing step (network pass → refused sites re-prep as repairs → repeat until exit 0); subroutine table row for the pass if the table convention requires — no, the pass is a script step, not a subroutine; only the numbered step is added.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: `execChainDesignCheck` runs the network pass; step `writes` updated.
- `test/fixture-network/README.md` + `blueprints/satellite-network-v2.md`: one-line step description update (network pass included).
- `package.json`: `test:homepage-design` gains `.claude/skills/_shared/scripts/check-site-design-network.test.ts`.
- Agent/human docs: SKILL.md (agent, listed above), the two subroutine rule blocks (agent), fixture README + blueprint (human) — no other doc affected.

## Done-criteria → proof

### C1 (brief 1): repeated literal sentences refuse; inline-HTML variant refuses; reworded accepts

- Observation: `bun .claude/skills/_shared/scripts/check-site-design.ts --network <tmp>` over three hand-written packages prints `SITE_PACKAGE_TEXT_REPEAT` naming the sentence and both other sites for sites A,B sharing a footer sentence, exit 1; site C clean. A sentence in A's template equal to C's chrome sentence where C wraps a word in `<em>` also refuses both. After rewording A's footer, exit 0.
- Boundary: the real CLI over real manifest+HTML packages in a temp network root (three minimal packages, the manifest shape `parseSitePackage` accepts).
- Product failure caught: missing/wrong comparison, wrong normalization, inline-tag false-negative, accept-when-fixed regression.
- Command: `akrogon run-check --name network-text-repeat -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts`
- Size: seconds. Rerun trigger: any edit to `site-design.ts`, `check-site-design.ts` — replayed by the test suite; no model or outside stage.
- Conditions checked (D2-D5 reachability):
  - "inline HTML ignored inside a sentence" → case: C's chrome wraps one word of the shared sentence in `<em>`; asserted refused. Shown red at planning: new feature — temporary break not applied; red is for missing behavior (recorded below).
  - "bindings ignored" → `{{site.name}}` embedded mid-sentence on one copy; only literal fragments compared — covered by a binding-flanked case.
  - "request write merges, does not clobber" → case: pre-existing `design-review-request.json` with unrelated `reasons` + `pairs` on a refused site; after refusal both reasons present, `pairs` intact, `consumed_at` untouched. Refusal-cleared run leaves a fresh (never-written) site's request file absent — asserted via the reword-accept rerun.

### C2 (brief 2): bindings and interface labels do not refuse; one-site network passes

- Observation: `--network` over two packages whose chrome shares identical `{{{nav}}}`/`{{site.name}}` bindings and identical short labels (`Menu`, `Call now`) exits 0; over a single-site root exits 0.
- Command: same test file, same run-check.
- Product failure caught: comparing binding text or sub-sentence strings; refusing singletons.
- Condition: "labels below four words never compared" → shared `Call now.` (two words + punctuation) asserted not refused; "a sentence is four+ words AND ends in punctuation" boundary cases (3-word sentence shared; 4-word fragment without terminal punctuation shared) both pass.

### C3 (brief 3): skill runs the pass per round; refused sites route to repair; fixture spine passes

- Observations:
  - a. Routing: after a `--network` refusal writes `site-1/05-design-system/design-review-request.json`, `bun design-prep.ts <id> --root <tmp>` (the existing repair-regressions fixture harness) emits `site-1.json` whose `inputs.repair.items` carry the sentence-repeat reason — proved by extending the new network test or by the existing `repair-regressions` F2 mechanism (request→repair is already tested; the new test asserts the file lands where prep reads it). Chosen: assert in the new test that the written file parses and carries `reasons[]` containing the rule + sentence; the request→handoff hop itself is existing-tested surface, no new proof machinery needed.
  - b. Skill text: `design-instructions.test.ts`-adjacent proof is the diff itself plus `check-design-instructions.ts --check-subroutines` green (rule block agreement across writer/repair/checker — the design's "share one rule definition" condition). SKILL.md placement verified by read-back (instructional step, no runtime hook exists for step ordering).
  - c. Spine: `site-design-chain.test.ts` stays green — `chain-per-site-design-check` now spawns the network pass over the chain root.
- Command for 3c: `akrogon run-check --name site-design-chain -- bun test --isolate --timeout=120000 ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`
- Command for 3b: `akrogon run-check --name design-instructions -- bun .claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts --check-subroutines`
- Size: seconds (3a), minutes (3c — chain run); rerun trigger: SKILL/checker/library edits.
- Conditions: "pass runs after packages saved" → chain step order is committed; "share one rule definition" → 3b red unless all three files carry the verbatim new line.

## New tests

One file: `.claude/skills/_shared/scripts/check-site-design-network.test.ts` covering C1, C2, C3a, C3b-via-rule-block (asserts `SITE_PACKAGE_RULES` contains `SITE_PACKAGE_TEXT_REPEAT`, which forces the md sync through the existing instruction check). No new proof machinery — `bun test` + the real CLI exist.

Red-first plan: run the new test before product code; expected red = CLI exits 2 (usage) for `--network`. Red output recorded beside C1 below after the run.

## Sequence

1. Write `check-site-design-network.test.ts`.
2. `akrogon run-check --name network-text-repeat -- bun test --isolate ...` → record red.
3. Commit test file (new file, no `Test-Change` trailer needed).
4. Implement D1-D8; run `network-text-repeat`, `design-instructions`, `site-design-chain` green; run `test:homepage-design` green.
5. `akrogon phase package-text-repeat implement --slot A`.

## Red log

`akrogon run-check --name network-text-repeat -- bun test --isolate ./.claude/skills/_shared/scripts/check-site-design-network.test.ts` → exit 1, 0 pass / 7 fail, log `check network-text-repeat: 1 .../check-network-text-repeat-1793713873833-3632362.log`. All failures are the missing feature: `--network` hits the usage exit 2 (status 1 assertions fail), no `SITE_PACKAGE_TEXT_REPEAT` in output or in `SITE_PACKAGE_RULES`, no request files written. No temporary-break conditions applied — the surface is all-new, so red-for-missing is the red signal; the per-decision violations are exercised by the positive/negative cases listed under C1/C2.

# Plan: derived-criterion-label

Slot A, plan.synthesis, 2026-11-04. Bug fix under standing design: criterion 1 fails on base and passes after; proofs run the real loader, the real assembly entry and the real verify entry on test fixtures; no model call, no outside call, no new machinery.

## Read-first

- `docs/reference-index.md` (grounding index)
- `.claude/skills/AREA.md`, `.claude/skills/AREA.md` links already opened
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `DossierRanking` (line 418), `parseRanking` (525), `validateDossierRanking` (537), `sourcedProperNouns` (1159), `runReviewPageChecks` (1308)
- `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — the two legacy-refusal tests to move
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `assemble` (305); `provider_context` reaches `buildReviewProperNounAllowlist` (326) and `runReviewPageChecks` (640)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — dossier load (341), `runReviewPageChecks` call (686), `repairBrief` `provider_context: site.geography` (2234), `ITEM_KIND` (133)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `makeRepo`/`writeProviders`/`writeWeaveManifest`/`writeEvidence`/`runVerify` harness, 'criterion-label 4/5' test (~1990), assemble+reverify pattern (~4820)
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — re-entry note lands here
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` — lane-assertion precedent
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — `loadProvidersDossier` is not imported yet; geography fixtures inline
- `.claude/skills/_shared/libraries/ranked-list.ts` — `rankedListItems` needs the `ranked-list` h2 + one `<ol>`
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` (~383) — label-less `operator_ranking` halt already proven
- `.claude/skills/arch-discover-providers/schemas/providers.schema.json` — `label` already optional, nonblank; no schema change
- `learnings/LESSONS.md` — no lesson applies; the Test-Change trailer rule (2026-10-24 history) applies to commits

## Decisions

- D1. One exported `deriveRankingLabel(criterion: string, stored?: string): string | null` in `content-weaver-contract.ts`: stored defined and `stored !== criterion` returns `stored.trim()`; else `google_rating` → "Google rating", `google_review_count` → "number of Google reviews"; else the leading `/^[A-Za-z][A-Za-z0-9_]*/` head with underscores as spaces, trimmed; `null` when nothing matches. The byte-equal clause applies to every criterion, including the two Google ones: the #528 artifact is a stored label equal to its criterion and derivation is correct for Google too. No headless criterion is special-cased. `parseRanking` and `validateDossierRanking` both consume it, per design 1a.
- D2. `parseRanking` returns `{...ranking, label: deriveRankingLabel(ranking.criterion, ranking.label) ?? providersInvalid(\`ranking criterion ${ranking.criterion} requires a label\`)}`. `validateDossierRanking` drops the Google-only clause and halts only when `deriveRankingLabel` returns null for a missing-or-byte-equal label, keeping the `${providersPath}: ${cause} criterion ${raw.criterion} requires a label` message. The byte-equal case is covered for free: `parseRanking` on load attaches the derived label and never stores the raw one.
- D3. No assembly transform and no legacy-prose branch (design 2b): the frozen network re-enters `content-review`, where `content-verify` refuses raw-criterion bodies and emits the repair.
- D4. `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` gains the re-entry note: a network whose assembled pages print the raw ranking criterion re-enters `satellite-network-v2` at `content-review` (the declared entry phase), after which `content-verify` refuses the pages and emits their repairs.
- D5. The two label-less legacy-refusal tests in `ranking-label-contract.test.ts` move to a criterion with no identifier head — `'42 treatment categories'` (leading digit). The brief example `treatment_menu_breadth: number of 20 fixed med spa treatment categories ...` is the named derive case.
- D6. `buildProviders` is untouched; its label requirement stays proven by the existing `build-providers.test.ts` cases (operator_ranking absent/blank label halts). Re-run as criterion-3 regression proof, not as a new test.
- D7. The verify test uses the `treatment_menu_breadth` dossier with evidence values that are never printed in bodies and that are not '20' (the only digit in the criterion text), so `assertNumberCoverage` never fires: values 18/14, `planned_topn_slug` set to the failing page so the authored client link count stays 1 and the re-verify is clean.
- D8. `check-home-display.ts`, `prepare-briefs.ts`, `record-fixture-weave.ts` consume `loadProvidersDossier` unchanged; all checked-in `providers.json` fixtures use Google criteria or stored non-equal labels, so none change.

## Criterion proofs

Each done-criterion, its proving observation, size and rerun trigger. Commands run through `akrogon run-check --name <label> -- <cmd>` from the worktree root.

### C1 — reported dossier shape loads and assembles (fails on base)

Observation: `loadProvidersDossier` reads a `providers.json` holding `criterion: 'treatment_menu_breadth: number of 20 fixed med spa treatment categories ...'` with no `label` (before: `PROVIDERS_SCHEMA_INVALID ... requires a label`; after: label "treatment menu breadth"), then the real `assemble-page.ts` `main` on a brief whose `provider_context` is that loaded geography produces `ASSEMBLY_OK` for a body naming "treatment menu breadth".
Test: new case in `.claude/skills/write-satellite-content/test/assemble-page.test.ts`, mirroring the label-less `provider_context` test at ~1020 but loading through `loadProvidersDossier`.
Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
Size: seconds. Rerun trigger: any change under `content-weaver-contract.ts` or `assemble-page.ts`.

### C2 — byte-equal stored label derives

Observation: `parseRanking` and `runReviewPageChecks` on a stored `provider_context` whose `label` byte-equals `criterion` return/require the derived label (before: the raw criterion string is kept and the methodology check demands it; after: "treatment menu breadth" is required), and assembly on such a brief emits `ASSEMBLY_OK` for the derived-label body and `methodology_note_missing` for the raw-criterion body.
Tests: `parseRanking`/`loadProvidersDossier` byte-equal cases in `ranking-label-contract.test.ts`; `runReviewPageChecks` pass/fail pair in the methodology describe; assembly pair in `assemble-page.test.ts`.
Commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` and the assemble command in C1.
Size: seconds. Rerun trigger: derivation or check code changes.

### C3 — explicit labels, Google labels, halt, buildProviders requirement kept

Observation: non-equal stored labels (including one differing by one character and one on a headless criterion) are kept trimmed; the Google derivations stay; `parseRanking`/`loadProvidersDossier` halt `PROVIDERS_SCHEMA_INVALID` on `'42 treatment categories'` naming the criterion; the existing build-providers label-less halt tests stay green.
Tests: the ranking-label-contract cases (kept + moved + new) and existing `build-providers.test.ts` cases.
Commands: `bun test --isolate ./.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` and `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-providers.test.ts`.
Size: seconds. Rerun trigger: derivation code or `build-providers.ts` changes.

### C4 — real verify emits the review repair, repair brief carries the label, corrected draft re-verifies; provider_review exempt; lane names content-review

Observation through the real `verify-network.ts` `main` on a tmp repo fixture (valid generation hashes via `writeEvidence`/`writeWeaveManifest`, workflow state via `seedPhaseEntry`, bound verdict via `writeVerdict` inside `runVerify`): a planned `topn_list` body printing the raw criterion emits one repair unit `{unit_id: 'site-1/raw-key-topn', kind: 'review'}` with item `methodology_note_missing: treatment menu breadth`, and its written repair brief carries `provider_context.ranking.label === 'treatment menu breadth'`; a corrected body assembled through the repair brief's `spec_path` then re-verifies with `repairs: []`; a `provider_review` page with no methodology note emits nothing; `providers.json` is never re-written after seeding.
Test: new case in `.claude/skills/write-satellite-content/test/verify-network.test.ts` after 'criterion-label 4/5'.
Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
Size: seconds-to-a-minute (file is large). Rerun trigger: verify-network.ts, contract or assemble changes.
Instruction leg: `lanes/satellite.md` names `content-review`, proven by a new lane assertion in `direction-instructions.test.ts` (`bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`, seconds).

## Checked conditions

Each plan decision traced against every condition its criterion states; each reachable violation gets a case shown red by a temporary edit (discarded before the test commit). Red-run evidence, all through `akrogon run-check` (log paths under `implementation/`):

- C1, D1/D2: "label-less custom criterion loads" — violation: `validateDossierRanking` keeps the Google-only clause. Case: loader on the `treatment_menu_breadth` dossier, red on base since the clause fires (`check assemble: 1`, check-assemble-1793799474783). Second violation: identifier head stops at `_` instead of running the snake_case span. Temporary edit `^[A-Za-z][A-Za-z0-9]*` head → `a label-less custom criterion derives its identifier head`, the byte-equal custom and the load cases fail (`check violation-underscore: 1`, check-violation-underscore-1793799522336). Edit discarded.
- C2, D1: "byte-equal stored label derives" — violation: stored label always wins. That is the base state; the parse/load/methodology cases are red without any edit (`check ranking-label: 1`, check-ranking-label-1793799468826). Second violation: byte-equal matches near-equal strings. Case: `treatment_menu_breadthx` label kept; under the same violation-underscore edit the kept-label case stays green while the equal case fails, proving the boundary (`check violation-underscore: 1`).
- C3, D1/D2: "a criterion with no identifier head still halts" — violation: derivation accepts a digit-leading head. Temporary edit `^[A-Za-z0-9_]+` head → `a criterion with no identifier head halts` and `a stored label byte-equal to a headless criterion still halts` both fail (`check violation-headless: 1`, check-violation-headless-1793799517306). Edit discarded. "byte-equal label on a headless criterion" — same run shows the case fails when the head check is skipped.
- C4, D4/D3: "repair brief carries the derived label" — violation: `repairBrief` copies the prep brief's byte-equal `provider_context` verbatim. Traced reason it cannot break: verify-network.ts:2234 replaces `provider_context` with `site.geography` loaded via `loadProvidersDossier` (line 341), so the label is derived on load in the same process the brief is written; the test still asserts the spec label (red on base through the dossier halt, `check verify-network: 1`, check-verify-network-1793799478397). "provider_review outside methodology" — violation: methodology check applied to every review kind. Temporary edit removing the `provider_review` exclusion → `client-co-review` emits a repair and the unit list gains it (`check violation-provider-review: 1`, check-violation-provider-review-1793799533613). Edit discarded.
- C4 lane leg, D4: "lane names content-review as the re-entry" — the doc assertion is red on base (string absent, `check direction-instructions: 1`, check-direction-instructions-1793799481346); no deeper condition reachable.

## Waves

`implement: subagents`, two units, disjoint paths, no shared test resource, no ordering between them → one wave of 2. Not serial-solo (some wave holds more than one unit).

- U1 `contract-and-derivation`: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (D1, D2). Tests land on the leaf branch first (by A, below); the unit runs `bun test --isolate` on `ranking-label-contract.test.ts`, `assemble-page.test.ts`, `verify-network.test.ts`, `content-weaver-contract.test.ts`, `review-page-contracts.test.ts` as targeted proofs.
- U2 `lane-note`: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (D4). Targeted proof: `direction-instructions.test.ts`.

## Test plan (A, before delegation)

New/changed cases, all committed on the leaf branch before product code, each run through `akrogon run-check` and shown red on base with output recorded above per criterion:

1. `ranking-label-contract.test.ts`: derive cases (label-less custom criterion → "treatment menu breadth"; byte-equal label → same; byte-equal Google label → Google label; near-equal and non-equal stored labels kept; byte-equal headless label halts); moved halt tests to `'42 treatment categories'`; methodology describe cases for the custom derived label. Header comment updated to the new rule.
2. `assemble-page.test.ts`: the C1 load-and-assemble case and the C2 byte-equal pass/refuse pair. Adds the `loadProvidersDossier` import.
3. `verify-network.test.ts`: the C4 case (raw criterion → review repair → repair brief label → corrected assemble → clean re-verify; `provider_review` page silent).
4. `direction-instructions.test.ts`: lane names `content-review` re-entry.

Commits: one commit per test file touched, each carrying `Test-Change: <path> ...` naming what was added and what moved, per the trailer rule; moved expectations cite the leaf's own criterion (custom criteria no longer require a label).

## Docs

Agent/human docs affected, one line each: `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (re-entry note, D4). `content-weaver-contract.ts`'s `parseRanking` comment and the `ranking-label-contract.test.ts` header comment updated with the new rule. No `AREA.md`, `SKILL.md`, kit, runbook or index line names the old Google-only rule — verified by grep for `requires a label` / `label` guidance across `.claude/skills/write-*/**` and `kit/`; `.claude/workspaces/seo/satellite-network/runbook.md` already names `content-review` for copy defects and needs no edit.

## Known limitation

A page whose body prints both the derived label and the raw criterion passes the methodology check (carried from design 2b's accepted residual). A stored label byte-equal to a headless criterion halts at load (correct: nothing readable exists to print).

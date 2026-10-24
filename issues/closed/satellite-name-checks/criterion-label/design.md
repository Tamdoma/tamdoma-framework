# Design: criterion-label

## Binding decisions, verbatim

From issues/chart/satellite-name-checks/forks/criterion-label.md, Taken (A's pick under autopilot, 2026-10-21):

- Q1: `ranking.label` (reader wording) beside `ranking.criterion`. build-providers writes `label: "Google rating"` on the default path; an `operator_ranking` must carry a nonblank `label` and build-providers refuses it otherwise with an actionable halt. Both providers.schema.json copies, `validateDossierRanking` and every ranking type accept `label`. One parse function returns a ranking with a required label for any input: the stored label, else for a label-less (pre-fix) ranking `google_rating` → "Google rating", `google_review_count` → "number of Google reviews", any other criterion as written. Prep, assembly (reading `brief.provider_context`) and verify read the label only through that function. Reason: operator criteria are unbounded, so a stored label is the only non-guessing way custom criteria read well; it rides the channel that already reaches the writer. Rejected: code-only derivation (leaves #318's key prefix, needs a second writer-facing copy of the map); required label with a version bump (breaks every built network); humanizing underscores (guessing).
- Q2: methodology check requires the word methodology plus the exact label, case-sensitive; link handling unchanged. Reason: one canonical string for writer, allowlist and checker; published #318 workaround bodies keep passing. Rejected: case-insensitive (forms nobody taught); closing the link-text hole (a tightening outside this destination).
- Binding consequences: writer and repair text (page-kind-topn_list.md, page-kind-comparison.md, page-kind-provider_review.md, repair-links.md, repair-paragraphs.md, repair-review.md) name `ranking.label`, never the criterion; a published body printing only a raw known key fails verify after the fix and goes through the normal repair path; fixtures printing `ranked by google_rating` are re-recorded.
- Standing dissent: A and B first preferred code-only derivation; B did not endorse either writer-delivery mechanism.

Excluded here (owner sourced-name-allowlist): capitalized runs of the label and provider facts entering the proper-noun allowlist; assembly allowing names from `brief.provider_context`. This leaf does not change either proper-noun checker or `buildReviewProperNounAllowlist`.

/home/ivan/.akrogon/releases/92dddada7b2d0a1b37fcb3b1bce9993d535bb62b/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: proof is the existing bun:test suites beside build-providers.ts, content-weaver-contract.ts, assemble-page.ts, verify-network.ts and generate-sitemap.ts, run by the repo's `checks`. Each criterion gets the cheapest test at the script boundary (call the exported function or run the script on a temp directory). No model or outside call is involved, so no recording is needed. `test/fixtures/providers.json` in write-satellite-content halts `PROVIDERS_GBP_INVALID` (B's map R4); build the labeled and label-less dossiers through `buildProviders` or hand-written minimal valid geographies, never through that fixture as proof of the producer contract. Fixtures and expected strings that print `ranked by google_rating` are re-recorded to the label; criterion 6 is checked by reading the diff in review, not by a test that asserts prose. Writer and checker share one rule: the writer reads `ranking.label` from the brief's `provider_context`, and the checker reads it through the same parse function, so there is no second copy of the map.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`: `rankGeography` writes the label; `rankWithOverride` requires and copies `operatorRanking.label`; the `Ranking`/`OperatorRanking` types.
- `.claude/skills/arch-discover-providers/schemas/providers.schema.json` and `.claude/skills/arch-differentiate-satellite-anatomy/data/providers.schema.json`: `ranking` accepts an optional string `label` that must contain a non-whitespace character (`pattern: "\\S"`); `_schema_version` stays "1.0.0". The hand validator `validateDossierRanking` rejects the same blank labels, so the parse function never sees one. (C)
- `.claude/skills/arch-discover-providers/SKILL.md`, `kit/quickref.md` and `subroutines/finalize/build-providers-file.md`: `operator_ranking` described as criterion, label, direction, evidence. (C)
- `build-providers.ts` validates `operator_ranking.label` once at the input boundary in `buildProviders`, before the inactive-dossier return, halting through the existing `schemaInvalid` (`PROVIDERS_SCHEMA_INVALID`), so no new halt code enters build-providers-file.md. (B,C)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/operator-ranking.json` and `fixture-network-bookstore/00-network/operator-ranking.json`: gain a `label`. These are operator inputs, not model recordings, so editing them is input migration, not hand-patching a recording. (B,C)
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`: `DossierRanking` gains `label`; `validateDossierRanking` accepts an optional nonblank label; one exported parse function (name is the plan's) returns the ranking with a required label, and `loadProvidersDossier` applies it so every loaded geography carries the label (prep and verify both load through it); `runReviewPageChecks` passes the label to `assertMethodologyNote`, whose failure message names the label. (B,C)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` `repairBrief`: when it spreads a prep brief, `provider_context` is replaced by the loaded (parsed) geography, the same precedent as its hub `children` refresh, so repair writers see the label. (B,C)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`: its Ranking type accepts `label`.
- Writer and repair text listed in criterion 6.

Consumers that rely on the changed state:

- `verify-network.ts` `loadSite` loads the dossier through `loadProvidersDossier` and runs `runReviewPageChecks`; it gets the label from the loaded geography.
- `assemble-page.ts` `assemble` passes `brief.provider_context` to `runReviewPageChecks`; a pre-fix brief's `provider_context.ranking` has no label, so the parse function must run on it before the check. Open for the plan: whether to parse once where assemble reads the brief or inside `runReviewPageChecks`.
- `prepare-briefs.ts` writes `provider_context: inputs.geography`; because it loads through `loadProvidersDossier` the label is present in new briefs, including briefs prepared from a pre-fix dossier.
- An unfinished unit consuming a pre-fix prep brief directly has no label in front of its writer; its first assembly fails `methodology_note_missing` naming the label, and the repair brief carries the label (criterion 5). That is the migration; no refresh script. (B,C)
- `arch-plan-satellite-network/scripts/network-plan.ts` `runPlan` reads providers.json without validation and hashes it into the plan input hash; a label does not break it, and this leaf rewrites no existing dossier, so no hash changes for built networks. `arch-discover-providers/scripts/build-pools.ts` copies providers.json for its parity run and does not read ranking. Neither needs a change. (B,C)
- Workflow replays `.claude/workflow/scripts/run-satellite-live-replay.ts` `buildResearchOutputs`, `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts` and `lib/satellite-replay-consumer.ts` `seedFixtureNetwork` forward the recorded `operator-ranking.json`; criterion 8 keeps them building. (B,C) `page-brief.schema.json` keeps `provider_context` as a loose object, so no brief-schema change.
- `EMPTY_GEOGRAPHY` in assemble-page.ts builds a ranking literal; it must satisfy the new type.
- `resolveBinding` keeps comparing `dossier_ref.key` with `ranking.criterion` (criterion 5).

Exclusions: dev-render-satellite (no renderer change); proper-noun checkers and allowlist (sourced-name-allowlist); rewriting existing consumer providers.json files; any path under `issues/`.

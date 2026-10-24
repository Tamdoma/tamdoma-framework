# Leaf review C: satellite-name-checks

Disagreements only. Leaf files are in the scratchpad `satellite-name-checks/` drafts named in the brief. Evidence: BT = live code read 2026-10-21.

## criterion-label

F1. Normalization point is guesswork, and writer delivery on a label-less dossier has no criterion.
- Lines: design.md:25 "one exported parse function … returns the ranking with a required label"; design.md:31-33 (verify "gets the label through the parse function", assemble parse point "Open for the plan", prep "after loading through the parse function the label is present in new briefs"); owned surfaces (design.md:20-27) list neither prepare-briefs.ts, verify-network.ts, nor assemble-page.ts.
- Defect: prep and verify only see a label for a pre-fix dossier if the parse function runs inside `loadProvidersDossier`, the one loader both use (BT: write-satellite-content/scripts/prepare-briefs.ts `main`, verify-network.ts `loadInputs`, both calling `loadProvidersDossier` in content-weaver-contract.ts). The design never says that. If the plan instead parses inside `runReviewPageChecks`, checkers pass but new briefs on a legacy dossier carry a label-less `provider_context.ranking`, so the writer told to name `ranking.label` cannot see the derived phrase. Brief criterion 4 proves the checker side only, with a hand-written body.
- Correction: pin in the design that `loadProvidersDossier` applies the parse function so every loaded geography carries the label, and add a done-criterion: a brief prepared after the fix from a label-less `google_review_count` dossier carries "number of Google reviews" in `provider_context.ranking.label`.

F2. Repair briefs spread the stale `provider_context`; the repair writer never sees a derived label.
- Lines: design.md:29-35 consumers list omits `repairBrief`; criterion 6 requires repair text to name the label for `methodology_note_missing`.
- Defect: `repairBrief` returns `{ ...prep }` and refreshes only hub `children`, with the comment that a stale prep copy must not reach repair for that one field (BT: verify-network.ts, `repairBrief`). A repair generated from a pre-fix prep brief therefore carries a label-less ranking while repair-review.md will tell the writer to name `ranking.label`. Assembly can derive it (checker side), the writer cannot.
- Correction: name verify-network.ts `repairBrief` as a consumer in this leaf: when spreading a prep brief, replace `provider_context` with the loaded (parsed) geography, same precedent as the hub-children refresh. Add that to owned surfaces or state why repair writers get the phrase another way.

F3. Criterion 2's "every providers.json reader" enumeration is incomplete.
- Line: brief.md:14 "both load through every providers.json reader: content-weaver-contract.ts `loadProvidersDossier`, generate-sitemap.ts, and validation against both providers.schema.json copies".
- Defect: arch-plan-satellite-network also reads the dossier and hashes the whole parsed object into the plan input hash (BT: arch-plan-satellite-network/scripts/network-plan.ts, `runPlan`-path read of `providersPath` via `readJsonFile<ProvidersFile>` and `inputHash` over `providers`). It is a cast-only reader so a label will not break it, but re-stamping a dossier with labels changes that hash and forces replan, a consumer consequence no leaf text names. build-pools.ts also copies providers.json into its scratch parity run (BT: arch-discover-providers/scripts/build-pools.ts, providers copy at the parity check).
- Correction: either limit criterion 2 to "every validating reader" and name network-plan as a non-validating consumer in the design, or add it to the criterion. Do not leave "every" standing over a partial list.

F4. The `operator_ranking` input change has unnamed consumers and a missing surface.
- Lines: brief.md:13 criterion 1 (halt without a nonblank `label`); design.md:24 owned text surfaces list SKILL.md and build-providers-file.md only.
- Defect (a): arch-discover-providers/kit/quickref.md still defines the input as `operator_ranking` (`{criterion, direction, evidence}`) (BT: that file, inputs paragraph). An operator following the quickref supplies no label and hits the new halt.
- Defect (b): three workflow replay scripts forward a recorded `operator-ranking.json` as `operator_ranking` (BT: .claude/workflow/scripts/run-satellite-cadence-capture.ts, run-satellite-live-replay.ts, run-satellite-update-replay.ts, the `operator_ranking:` reads). Recorded control files predate `label`; after this leaf those replays halt at build-providers. No leaf text names them or states the disposition.
- Correction: add kit/quickref.md to owned surfaces; name the replay scripts as consumers of the input shape with an explicit disposition (fixtures gain a label, or replays over pre-fix recordings are accepted as broken).

F5. Criterion 6 can pass while templates still describe `ranking` without `label`.
- Line: brief.md:18 "page-kind-topn_list.md, page-kind-comparison.md and page-kind-provider_review.md name `ranking.label`".
- Defect: each template also splices the input as "`ranking`: the geography `ranking` (`criterion`, `direction`, `evidence`, `order`)" (BT: write-satellite-content/subroutines/targeted/page-kind-topn_list.md, page-kind-comparison.md, page-kind-provider_review.md, inputs lists). Changing only the methodology/verdict step satisfies criterion 6 literally while the input enumeration tells the writer the object has no label field.
- Correction: extend criterion 6 or the design's writer-text surface to the `ranking` splice enumeration in the same three files.

F6. Two guess points on the label's edge semantics.
- Lines: brief.md:13 "halts with a named error"; design.md:23 schema "optional string `label` (minLength 1)"; design.md:25 "`validateDossierRanking` accepts an optional nonblank label".
- Defect: (a) The error name is unpinned. Reusing `PROVIDERS_SCHEMA_INVALID` via `schemaInvalid` (BT: build-providers.ts, `rankWithOverride` validation) needs no doc change; inventing a code means build-providers-file.md's halt-code list must grow, which the owned-surface note for that file does not cover. (b) A whitespace-only stored label passes minLength 1, fails "nonblank" only if the hand validator trims, and the parse function's "stored label when present" (brief.md:15) would otherwise return whitespace that `body.includes` trivially satisfies. Stored-blank handling (reject at load vs treat as absent and derive) is unstated.
- Correction: pin the halt code in criterion 1, and pin stored-label blank handling once, in the parse function, with both validators matching it.

## sourced-name-allowlist

F7. Criterion 5 leaves the repair templates teaching the old rule.
- Line: brief.md:19 criterion 5 (SKILL.md, kit/quickref.md, "every page-kind template that limits names to `proper_noun_allowlist`"); design.md:26 writer-text surface repeats that scope.
- Defect: repair-links.md, repair-paragraphs.md and repair-review.md each instruct on `unknown_proper_noun`: "rewrite the named paragraph to use only names in the brief's `proper_noun_allowlist`" (BT: those three files, repair instruction lists). They are not page-kind templates, so criterion 5 as written excludes them. A fact name that assembly now accepts can still arrive through a repair round for another finding, and the repair writer is told to strip it.
- Correction: add the three repair templates' `unknown_proper_noun` line to criterion 5 and the design's writer-text surface.

## Most important

F1 and F2: the contracts prove the checker can derive a label for old dossiers and old briefs, but never prove the writer can see it. Pin the parse inside `loadProvidersDossier` and refresh `provider_context` in `repairBrief`, with one criterion each.

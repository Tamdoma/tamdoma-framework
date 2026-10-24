# Slot B leaf-contract review

Disagreements only. Read date for all evidence: 2026-10-21. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/fbab5cfa-59ff-4282-94a4-3643e2775377/scratchpad/satellite-name-checks/`. Source paths are relative to the framework repo. Evidence tier is **better-than-training** for inspected code and **model-knowledge** for proposed corrections.

## F8: Old briefs have no writer-visible label

**File and text:** `criterion-label/design.md`: “the writer reads `ranking.label` from the brief's `provider_context`”; “whether to parse once where assemble reads the brief or inside `runReviewPageChecks`.” `criterion-label/brief.md`, criterion 4: “a label-less `google_review_count` dossier and its pre-fix brief”.

**Defect:** Both proposed parse locations run after the writer has read the brief. An old prep brief has no label, and `verify-network.ts::repairBrief` copies that same old context into a repair brief. Teaching the writer to read a missing field does not deliver the derived phrase. A hand-authored passing body proves checker compatibility, not a usable repair path. This also affects the migration promised in the binding consequences.

**Correction:** Name and own the writer-facing normalization boundary. At minimum, criterion-label must normalize existing prep context when producing repair briefs. For unfinished units consuming old prep briefs directly, specify how the writer obtains the canonical derived label without guessing or duplicating the map. Make that behavior a done-criterion. Merely parsing inside assembly cannot satisfy it. No particular refresh script is required.

**Evidence:** `.claude/skills/write-satellite-content/scripts/verify-network.ts::repairBrief` returns `{ ...prep }` when prep exists; `prepare-briefs.ts::briefJson` embeds `inputs.geography`; `assemble-page.ts::assemble` reads the brief only after body generation. Existing `subroutines/targeted/repair-review.md`, inputs `spec_path`, identifies the repair brief as the writer's input.

## F9: Repair instructions still prohibit the newly accepted names

**File and text:** `sourced-name-allowlist/brief.md`, criterion 5: “every page-kind template that limits names to `proper_noun_allowlist`”; `sourced-name-allowlist/design.md`, Owned surfaces: “the page-kind templates under subroutines/targeted/ that limit names to `proper_noun_allowlist`.”

**Defect:** This omits repair templates. Each of `repair-links.md`, `repair-paragraphs.md` and `repair-review.md` explicitly tells the writer to resolve `unknown_proper_noun` using only the baked allowlist. Updating their methodology instruction in criterion-label does not fix that separate instruction. On an old brief, a repair writer can remove the valid sourced name even though assembly now accepts it.

**Correction:** Add those three repair templates to sourced-name-allowlist's owned surfaces and broaden criterion 5 to cover their noun-resolution and closing provider-context/allowlist restrictions. Keep criterion-label responsible for their methodology wording. This is coordinated text ownership, not a new product dependency.

**Evidence:** `.claude/skills/write-satellite-content/subroutines/targeted/repair-{links,paragraphs,review}.md`, Item resolutions: “rewrite the named paragraph to use only names in the brief's `proper_noun_allowlist`.” `verify-network.ts::repairBrief` preserves the old list.

## F10: Criterion-label's positive criterion has an excluded dependency

**File and text:** `criterion-label/brief.md`, criterion 4: “a body whose methodology note names the label in plain prose ... passes assembly ... and content verify”; `criterion-label/design.md`: “This leaf does not change either proper-noun checker or `buildReviewProperNounAllowlist`.”

**Defect:** A valid stored label containing `GLP-1, IV` cannot satisfy that positive outcome until sourced-name-allowlist lands. The first leaf has no dependency, and the second is blocked by it. As written, an implementer must guess whether criterion 4 means arbitrary accepted labels or only labels already accepted by the old noun gate.

**Correction:** Explicitly scope criterion-label's standalone positive to labels whose names already pass the existing noun gate. Keep the combined `GLP-1, IV` assembly/verify outcome in sourced-name-allowlist criterion 3. Do not reverse the dependency: the second leaf really consumes the first leaf's parser.

**Evidence:** `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts::buildReviewProperNounAllowlist`, `assertKnownProperNouns`, `runReviewPageChecks`; `.claude/skills/write-satellite-content/scripts/assemble-page.ts::unknownProperNoun`, `assemble`. Both noun checks precede or accompany methodology acceptance.

## F11: Required operator labels break unnamed input consumers

**File and text:** `criterion-label/brief.md`, criterion 1: “an `operator_ranking` without a nonblank `label` halts”; `criterion-label/design.md`, Owned surfaces and Consumers omit replay input production.

**Defect:** Existing replay paths pass recorded operator overrides with `criterion: "google_rating"` and no label. The intended new refusal breaks those paths. The draft grants no ownership for their recorded JSON inputs or an explicit TypeScript adaptation at the replay boundary.

**Correction:** Name the replay consumers and grant the minimal input migration needed to supply an explicit label. If JSON fixture edits remain outside the grant, own the relevant TypeScript input-building boundary instead. Keep label-less **dossier** compatibility separate from the deliberately changed **operator input** contract. State the expected behavior for recorded override callers before implementation.

**Evidence:** `.claude/workflow/scripts/lib/satellite-replay-consumer.ts::seedFixtureNetwork` copies recorded `operator-ranking.json`; `.claude/workflow/scripts/run-satellite-live-replay.ts::buildResearchOutputs` passes it directly to build-providers. `.claude/workflow/scripts/run-satellite-update-replay.ts` and `run-satellite-cadence-capture.ts` also construct `operator_ranking` from that file. Both `.claude/workspaces/seo/satellite-network/test/{fixture-network,fixture-network-bookstore}/00-network/operator-ranking.json` lack `label`.

## F12: “Every providers.json reader” inventory is incomplete

**File and text:** `criterion-label/brief.md`, criterion 2: “both load through every providers.json reader: ...”; `criterion-label/design.md`, Consumers omits network-plan.

**Defect:** `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts::runPlan` reads the dossier and includes its parsed contents in the planning input hash. It currently ignores ranking in its provider type, so it probably needs no implementation change, but it is a real state consumer that the brief expressly requires the review to identify. Label additions change that input hash when the stored dossier changes.

**Correction:** Add this consumer and its intended compatibility/hash behavior to the design. Do not normalize/rewrite existing dossier files as a hidden migration step. This does not require a dependency on another issue or an unrelated planner refactor.

**Evidence:** `network-plan.ts::runPlan` calls `readJsonFile<ProvidersFile>` for `00-network/providers.json`, then includes `providers` in `sha256(stableJsonForHash(...))`.

## F13: Invalid override behavior is undefined for inactive dossiers

**File and text:** `criterion-label/brief.md`, criterion 1: “an `operator_ranking` without a nonblank `label` halts ... and writes no providers.json”; `criterion-label/design.md`: “`rankWithOverride` requires and copies `operatorRanking.label`.”

**Defect:** A network without review cities returns an inactive dossier before `rankWithOverride` runs. The universal done-criterion is not satisfied by the specified validation location.

**Correction:** Either scope that refusal to an override actually used for an active ranking, or require validation once at the build input boundary before the inactive return. Record the choice so the implementer does not invent it.

**Evidence:** `.claude/skills/arch-discover-providers/scripts/build-providers.ts::buildProviders` returns when `reviewCities.length === 0`; `rankGeography` dispatches to `rankWithOverride` only while building active geographies.

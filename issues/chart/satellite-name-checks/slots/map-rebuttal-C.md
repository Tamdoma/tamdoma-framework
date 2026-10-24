# Rebuttal C: satellite-name-checks merged map

Disagreements only. Evidence tiers as in map-C. Files under `.claude/skills/`, read 2026-10-21.

## Tag misstatement (agreed facts)

T1. "`repairBrief` spreads the old brief without refreshing (A,B,C)" misstates my map. Map-C F4 claimed verify stamps rebuilt lists into repair briefs. The code supports the merged fact for prep briefs: `repairBrief` returns `{ ...prep }` and refreshes only hub `children`; rebuilt lists appear only in its fallback-constructed briefs (BT: write-satellite-content/scripts/verify-network.ts, `repairBrief`). Correction matters for D5: repair briefs are as stale as prep briefs, but they also spread `provider_context`, so an assembly-side union covers both without a refresh step.

## D1 Reader form

X1. Against pure derivation with no dossier change (A,B). A code map covers only the keys the framework itself emits (`google_rating`, branched in `expectedEvidenceProviders`) while operator criteria are unbounded strings copied verbatim (BT: arch-discover-providers/scripts/build-providers.ts, `rankGeography`, `rankWithOverride`). Pure derivation then forces D6: the writer cannot run the function, so the phrase must be re-taught in prose or stamped. A stored label has no D6 problem: writer templates already splice `ranking` from the brief's `provider_context` (BT: write-satellite-content/subroutines/targeted/page-kind-topn_list.md, inputs; prepare-briefs.ts, `provider_context: inputs.geography`). The merged cost line for the label (schema copies) is real, but derivation's cost is not zero either; it is paid in D6 on every future key.

X2. Against printing existing prose as written (A). #318's prose is `treatment_menu_breadth: number of ...`; printing it as written puts a snake_case key on the page, which is #328's exact complaint (OP: INTAKE #318, #328). A colon rule is required, deliberate as B says.

X3. Against refusing unknown bare keys at the point B places it. A refusal raised during content assembly or verify fires after the network is built and blocks every ranked page with no human inside the run. The enforceable point is producer side, where operator input is already validated and refused (BT: build-providers.ts, `rankWithOverride`, `schemaInvalid`/`CLIENT_NOT_RANKABLE`). For already-built label-less dossiers, humanized text is degraded output; refusal is an outage. Refuse new label-less operator rankings at build, derive for legacy.

X4. Tag note: "Required label (A O1b, C)" reads as a C proposal. Map-C listed required-label-under-version-bump only to reject it (D6). My position is optional label inside 1.0.0.

## D2 Methodology check

X5. Against closing the link-text hole now (B). `assertMethodologyNote` reads the raw body while `assertKnownProperNouns` strips links (BT: content-weaver-contract.ts, both functions), so closing the hole re-breaks every published #318-workaround body at its next verify and turns this chart from "stop rejecting sourced text" into a tightening. Once the required phrase is readable prose, new bodies have no reason to hide it in a link. Leave it, as an accepted decision.

X6. Against case-insensitive matching (A). It accepts forms the writer was never taught and the allowlist builder never derived runs from, for no evidenced failure. One canonical phrase, exact match, keeps writer instruction, builder derivation, and checker on the same string.

## D3 Capitalized runs in the criterion

None.

## D4 Names in provider facts

None.

## D5 Already-prepared briefs

X7. Against assembly rebuilding from the inputs verify uses (A). Assembly's whole input surface is two paths, brief and body (BT: assemble-page.ts, `main`, `assemble`). It has no dossier, config, persona, or supplied-facts input; verify's `loadSite` reads all of those (BT: verify-network.ts, `loadSite`). Rebuilding in assembly means inventing a network-input lookup from brief layout, a new contract. The union from `brief.provider_context` needs nothing assembly does not already hold.

X8. Against the per-brief refresh script and third leaf (B). Per T1, prep and repair briefs both carry `provider_context`, so the assembly union reaches both with no operator-run script and no extra surface. A refresh script still leaves every network broken until someone runs it, which is the adoption cost #319 already showed consumers route around by hand-copying briefs (OP: INTAKE #319).

## D6 How the writer learns the phrase

X9. Against an instruction-stated copy of the key map with an agreement test (A). That is the kept-second-copy pattern this repo has already paid for: one rule implemented twice and drifted was a named defect class in the satellite simplification (BT: learnings/LESSONS.md, 2026-09-29 last-leaf-integration line), and tests pinning guide prose reject equivalent wording (BT: learnings/LESSONS.md, 2026-09-30 prose-coupled guide lines). Under a stored label this fork mostly disappears per X1: the writer reads the phrase from `ranking` it already receives.

X10. The merged cost on my stamp position ("old briefs lack the field") overstates it. Stamping is only a writer aid on the derivation fallback path; checkers derive from `provider_context` and must never require the stamp. Making it required would fail old briefs at `BRIEF_SCHEMA_INVALID` (BT: assemble-page.ts, `assemble` on the brief schema), which is an argument against a required stamp, not against the stored label.

## D7 Duplicate proper-noun rule

X11. Against unifying the two implementations in this chart (A). They are not the same function: one throws on a whole body, the other returns the offending run per paragraph so assembly can name the paragraph (BT: content-weaver-contract.ts, `assertKnownProperNouns`; assemble-page.ts, `unknownProperNoun`). Unification is a refactor with no bearing on #318/#319/#328 outcomes. Changing only the builder and shared extraction helper makes both checkers inherit the fix without touching either.

## Split: count and order

X12. Against a third existing-brief leaf (B): removed by X8. Two leaves.

X13. Against parallel L1/L2 (A). Both edit `buildReviewProperNounAllowlist`, and both need the same extraction helper with the same punctuation semantics (comma splits, shorter name forms per D4). Parallel branches invent that helper twice and reconcile at merge. Sequential, criterion leaf first, fact leaf reusing its helper.

## Most important disagreement

X1 plus X9: pure derivation does not avoid a contract change, it moves it into writer prose. The stored label rides a channel that already reaches the writer, which is why it is the cheaper fork despite the schema copies.

# Review A: derived-criterion-label

Slot A, initial check.review, 2026-11-04. Reviewed `eb9831cc7341fa614f788c49a42f1964451fbd06`..`8ab7ee804085b2530fa00ffa85e6434aec6d95fd` (9 commits).

## Scope judged

Product diff: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (+`deriveRankingLabel`, rewired `parseRanking`/`validateDossierRanking`), `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` (`## Re-entry`). Test diff: ranking-label-contract, assemble-page, verify-network, direction-instructions, prepare-briefs. Untouched per plan: assemble-page.ts, verify-network.ts, ranked-list.ts (sibling `ranked-list-window` scope), build-providers code.

## Findings

### N1 (Nit) — trim-equal stored labels still print the raw criterion

- Reproduction: a frozen dossier with `criterion: "response_time_minutes"` and `label: "response_time_minutes "` (trailing space, or vice-versa) is not byte-equal, so `deriveRankingLabel` takes the stored branch and returns the trimmed raw criterion string; the assembled methodology note prints `response_time_minutes` — the defect class this leaf closes.
- Why deferred: criterion 2 names byte-equal labels, not trim-equal; no live dossier carries a whitespace-differing equal label (the dossier is hand-frozen operator data, and no real instance is recorded), so this is a handcrafted-input edge.
- Promotes to Fix when: any real dossier or the build path is shown to emit a criterion-plus-whitespace label; the repair is comparing `stored.trim() !== criterion` in `deriveRankingLabel`.

## Checked-conditions evidence

- C1 (label-less identifiable criterion derives and loads): covered by the ranking-label-contract `deriveRankingLabel` cases and load cases inside `check tests-all-r2: 0` (log `implementation/check-tests-all-r2-1793800576976-2794500.log`), plus prepare-briefs criterion-5 case inside `check prepare-briefs: 0` (`check-prepare-briefs-1793800639076-2810478.log`).
- C2 (byte-equal stored derives): derive case + assemble pass/refuse pair inside `tests-all-r2`.
- C3 (identifiable label still required at build; headless criterion halts): build-providers.test.ts unchanged and green in `tests-all-r2`; halt cases moved to `'42 treatment categories'`/`'42 response categories'` and green.
- C4 (raw criterion → review repair → corrected draft re-verifies clean; provider_review exempt): criterion-4 case inside `tests-all-r2`.
- `akrogon verify` on reviewed head: green receipt `verify leaf 8ab7ee8040...: green`; `framework:verify:rest-d` runs `test:satellite-content` over the whole test dir, so the receipt covers every touched test file including the late prepare-briefs commit.

## Docs and index audit

- `satellite.md` Re-entry text claims `content-verify` refuses raw-criterion pages and emits repairs — confirmed by the verify-network criterion-4 behavior (`methodology_note_missing` finding routed to `review`). `satellite-network-v2` is the operator-facing pipeline name (as the lane file already references it); `content-review`/`content-verify` phase names verified in `verify.md` line 74.
- `arch-discover-providers` SKILL.md/quickref still require `label` in `operator_ranking` — correct, C3 keeps the build-time requirement.
- `.claude/skills/AREA.md` names no path in this diff; nothing dead. SKILL.md:120 allowlist wording ("capitalized runs in ... the ranking label") still accurate — the label is now derived but still the label.
- No lesson lines removed; no grant-consuming operations launched by this leaf (none planned, none run).

## Test-quality audit

- Changed/deleted expectations: two moved halt cases and the `Response Time Score` fixture criterion — each has a `Test-Change:` trailer citing the leaf criterion the old expectation contradicts (criteria 1/3 for halts, criterion 2 for the fixture). No other assertion changed.
- Red-before evidence: `implementation/check-ranking-label-*`, `check-assemble-*`, `check-verify-network-*`, `check-direction-instructions-*` red logs from the pre-implementation pass recorded in plan.md.
- The C4 repair-draft test correction (`2856542c09`) is fixture wiring (`injectClientLink` requires `[[BODY_LINK_HOST]]` for body-position `client_link`), not an expectation change; trailer cites the real `no_natural_host` refusal.

## Grant consumption

`grants[]` empty; nothing launched.

## Verdict

`nits` — N1 is a deferred edge with no live source. All done-criteria have current green proof on the reviewed head, configured checks green, no Fixes.

# Plan: category-total-credit

Slot A, plan.synthesis, 2026-11-06. Brief and design: leaf folder. Source issue: Tamdoma/tamdoma-framework#566.

## Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertClaimBindings` (mask site), `claimSentences`, `printedNumbers`, `maskProviderNames`, `dossierNumberSet`, `assertNumberCoverage`, `resolveBinding`, `assertFieldClaimCoverage`, `runReviewPageChecks`, `parseRanking`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `assemble` calls `runReviewPageChecks` (review kinds) or `assertClaimBindings` (others) under `hashMatches`; `CLAIM_CHECK_KIND` maps claim codes to the `paragraphs` repair kind.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `checkPage` runs the same two legs per manifest page under `staleGen.length === 0`.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (`makeSite`, `baseBrief`, `expectedFinalBody`, `writeDraft`, `assemble`) and `verify-network.test.ts` (`makeRepo`, `writeConfig`, `writeLinkPlan`, `writePage`, `writeEvidence`, `writeWeaveManifest`, `writeBriefWith`, `writeGateHandoff`, `runVerify`, `readRepairs`) — the fixture patterns the caller cases reuse.
- `.claude/skills/write-satellite-content/kit/quickref.md` — `## Writing brief` section, decision-4 bullet lands here.
- `docs/reference-index.md` → `.claude/skills/AREA.md`; `learnings/LESSONS.md` — no matching reusable lesson (closest: trace each caller's normalization before claiming a shared check equivalent — both callers here feed one function, no normalization gap).
- `.claude/workflow/scripts/record-fixture-weave.ts` — a consumer of `assertClaimBindings`; inherits the rule, no edit.

## Decisions

D1. Category totals derive once per `assertClaimBindings` call: every `\d+(?:\.\d+)?` preceded by `of`/`of the` inside `parseRanking(geography.ranking).criterion` and `.label`. No other source. For the fixture geographies this yields `{15}`; a criterion/label with no "of N" yields the empty set and nothing is masked (criterion 3).

D2. Owners of a total N: providers whose dossier figures include N — `google_rating`, `google_review_count`, digits inside fact claims, and the provider's `ranking.evidence` value (same sources as `dossierNumberSet`, partitioned by provider). For N=15 that is Apollo House alone.

D3. Exempt occurrence = a printed figure whose value is a total and either (i) its digit span lies inside a verbatim occurrence of the criterion text or the label in `prose`, or (ii) it is printed `of N`/`of the N` and no owner name appears in its sentence text (sliced from `prose` at the sentence offsets `claimSentences` computes on `reviewText`) nor in the text of any heading whose section range contains the occurrence (nested sections included). Only the digit span is masked — spaces, offset-preserving — inside `assertClaimBindings` before `claimSentences`, so sentence/section computation and `printedBySentence` see the masked text and `assertNumberCoverage` never sees the figure. `resolveBinding` still runs on every supplied binding first.

D4. `assertFieldClaimCoverage` is untouched: display fields keep demanding bindings (criterion-2 field case).

D5. No new refusal codes, no dossier schema change, no new dossier field. A figure that is not a total keeps today's rules.

D6. Open-for-plan answer (design): the direct non-review call paths (`assemble`, `checkPage` non-review legs, `record-fixture-weave.ts`) pass the same `DossierGeography`; the exemption applies there identically and is correct under decision 2 — the rule lives inside `assertClaimBindings`, not per caller. No kind gating is added.

D7. Fixture bindings are rebuilt per page: `ranking_evidence` for every provider the page names, plus `google_rating`/`google_review_count`/`fact` for providers whose Google figures or facts the page cites; `source_url`/`observed_at` copied from the dossier entry. Committed in `fixtures/category-total-credit/bindings/<slug>.json`, marked rebuilt.

D8. Excerpt contract: every sentence printing `15` (per `claimSentences` on `reviewText`) becomes `excerpts/<slug>/<NN>.md` = enclosing markdown heading lines + the verbatim body sentence (links kept as markdown). `Source:` lines never enter excerpts; `pages-source-removed/` deletes whole `Source:` lines only. `expected.json` freezes `before` (real check at b30897538c), `expected` (with the exemption, computed once via a scratch copy of the contract carrying D1–D3), and `no_total` (real check under the criterion-3 variant). Tests compare `runReviewPageChecks`/`assertClaimBindings` output to the frozen column; no test re-derives outcomes. Excerpt runs pass `dilutorUrls: []` (an excerpt is not a page); committed-page runs pass the page's recorded off-site targets as dilutors.

D9. Criterion-3 variant geography: same providers and evidence values with `ranking.criterion = 'google_rating'` (derived label `Google rating`) — totals empty, so post-change output must equal the frozen `no_total` column, which equals today's behavior.

D10. quickref bullet wording (decision 4): one bullet under `## Writing brief` stating the three clauses — the total may always appear inside the quoted label or criterion; otherwise only as "of N"/"of the N"; in a sentence or under a heading that names a provider whose own figure equals N, that number needs the provider's source named in the sentence like any provider figure.

D11. Caller proofs drive `assembleMain`/`verifyMain` in-process through the existing test harnesses with the recorded excerpt as the page body and kind `provider_review` (which reaches `runReviewPageChecks` without the methodology note; the exemption itself is kind-independent). Page kinds on the recorded pages are `topn_list`/`provider_review`/`comparison` — all review kinds.

## Checklist and waves

Tests and fixtures are committed on this branch at plan.synthesis (before product code). Units for implement:

- **Wave 1**
  - U1 `content-weaver-contract.ts`: D1–D4 — derive totals, owner map, exempt-occurrence mask inside `assertClaimBindings`; `assertFieldClaimCoverage` untouched. Owns the whole surface; enables every criterion test.
  - U2 `.claude/skills/write-satellite-content/kit/quickref.md`: D10 bullet under `## Writing brief`. Disjoint path; may share wave 1.
- **Wave 2**: none — U1 is the only code surface. U2 is independent of U1 (doc only).

Wave shape: two units, disjoint owned paths, no shared resource, no dependency → both in wave 1. This is not a serial-solo run.

Committed at plan.synthesis (this pass, red-shown):

- `test/category-total-credit.test.ts` — criteria 1–3 replay and refusals.
- `test/assemble-page.test.ts` — `category-total-credit through assemble` describe (`Test-Change:` trailer on the commit).
- `test/verify-network.test.ts` — `category-total-credit through checkPage` describe plus the `writeConfig` `targetCity` parameter (`Test-Change:` trailer).
- `test/fixtures/category-total-credit/` — captured inputs, derivatives, excerpts, rebuilt bindings, `expected.json`, `README.md` (capture command, commit, date).

Docs affected: `kit/quickref.md` only. No other agent or human doc changes.

## Criterion → observation map

### C1 (recorded pages, per-sentence outcomes + committed-page parity)

- Boundary: `runReviewPageChecks` on each committed excerpt file; `assertClaimBindings` claim leg on committed pages and Source-removed copies.
- Before→after: at b30897538c every exempt `15` sentence fails `CLAIM_BINDING_WRONG_PROVIDER: 15`; after the change the admitted occurrences demand nothing. Non-total failures (WP:5, WP:4.7, WP:4.8, WP:8, WP:0) stay.
- Product failure it catches: the #566 regression — category-total occurrences demanding provider bindings — plus over-exemption (any owned/provider figure masked).
- Test: `category-total-credit.test.ts` describes `recorded replay`.
- Command: `akrogon run-check --name total-credit-unit -- bun test --isolate ./.claude/skills/write-satellite-content/test/category-total-credit.test.ts`
- Size: seconds. Rerun trigger: `content-weaver-contract.ts` changes (mask, sentence/section logic, `assertNumberCoverage`, `resolveBinding`), `assertClaimBindings` callers, fixture replaced — replay `expected.json` columns are the model-facing inputs (`pages/`, `excerpts/`, `bindings/`, `expected.json`); the recording is the committed fixture; `runReviewPageChecks`/`assertClaimBindings` replay it per criterion 1's rule.
- Red at plan: 3 excerpt-matrix tests + `committed prp` parity + `prp Source-removed` + `lone-heading clean` + `assemble page-01` + `checkPage page-01` red (fails because the exemption is missing; check log `check total-credit-unit: 1 …check-total-credit-unit-1793966838052-2828669.log`, `check total-credit-callers: 1 …-2821391.log`, `check total-credit-verify: 1 …-2823398.log`).

### C2 (refusal battery, synthetic bodies on the recorded dossier)

- Boundary: `assertClaimBindings` (and one `assertFieldClaimCoverage` pair).
- Before→after: identical — every case fails before and after; the cases exist so the mask cannot swallow them.
- Product failure it catches: over-broad exemption (any 15 masked), dropped owner guards, skipped binding resolution, field-path leakage.
- Same file/describe `refusals`, same command as C1.

Condition checks (each decision's breakable conditions → case → red shown via temporary edit, discarded):

- D3 sentence owner-guard ("of N" fails when the sentence names an owner): case `Apollo House shows breadth of 15 categories.` → red under violation "of-form mask with no guards" (`check total-credit-V1b: 1`), `Expected CLAIM_BINDING_WRONG_PROVIDER: 15 / Received clean`.
- D3 heading owner-guard (any enclosing heading naming an owner blocks): case `## Apollo House\n\n### Methodology\n\nOne of the 15 categories is PRP.` vs `## Methodology` → red under the same V1 violation (heading guard dropped along with the sentence guard); `Received clean`.
- D3 non-of-form occurrences never exempt: `Apollo House offers 15 categories.`, `Apollo House scores a total of 15.` → red under V1 and under violation "mask every printed total digit" (`check total-credit-V2: 1`, `Received clean`).
- D3 unrelated equal-valued figure in a provider-named sentence stays demanded: `Dr. Syra Aesthetics & Longevity Institute noted 15 walk-ins last week.` → red under V2; passes under V1 (it is not of-form — correct).
- D3 every supplied binding still resolves before masking: `totalBinding('https://wrong.example/')` and a bogus fact key on an all-exempt page → red under violation "resolveBinding errors swallowed to empty numbers" (`check total-credit-V3: 1`, `Received CLAIM_BINDING_MISSING: 15` instead of `UNKNOWN_FACT`).
- D3 supplied-binding-missing stays demanded: `Apollo House offers 15 categories.` with `[]` → `CLAIM_BINDING_MISSING: 15`, red under V2.
- D4 field path unchanged: `assertFieldClaimCoverage('The count is 15 categories of 15.', [], geo)` → `CLAIM_BINDING_MISSING: 15`, red under violation "mask inside assertFieldClaimCoverage" (`check total-credit-V4: 1`, `did not throw`); with the ranking-evidence binding it passes.

### C3 (no-total ranking exempts nothing)

- Boundary: `assertClaimBindings` on every excerpt under the D9 variant geography.
- Before→after: no totals → mask empty → outcomes equal `expected.json`'s `no_total` column (computed pre-change; totals can only be derived from criterion/label "of N").
- Product failure it catches: totals derived from a wrong source (evidence values, dossier numbers).
- Describe `no-total ranking`, same command. Catches V2-style and value-derived masks: the variant's recorded outcomes include `of 15` failures the over-broad mask would hide (V1 run showed all three C3 tests red).

### C4 (both callers reach the rule)

- Boundary: `assembleMain` (assemble-page.test.ts harness) and `verifyMain`→`checkPage` (verify-network.test.ts harness) on `provider_review` pages.
- Before→after: page-01 (recorded total-only excerpt, `testosterone-clinics-new-york-reviewed/04.md`) goes `claim_binding_wrong_provider: 15` → clean/`ASSEMBLY_OK`; page-02 (`Apollo House offers 15 categories.`) keeps flagging.
- Product failure it catches: the exemption implemented in `runReviewPageChecks` or a caller only, not in `assertClaimBindings` where all callers share it.
- Commands:
  - `akrogon run-check --name total-credit-callers -- bun test --isolate -t "category-total-credit" ./.claude/skills/write-satellite-content/test/assemble-page.test.ts`
  - `akrogon run-check --name total-credit-verify -- bun test --isolate -t "category-total-credit" ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- Size: seconds. Rerun trigger: `assemble-page.ts`, `verify-network.ts`, `content-weaver-contract.ts` changes; rerun inputs = the same fixture files.
- Red at plan: positive legs red on missing exemption; negative legs already flag today.

### C5 (writer-facing rule in quickref)

- Boundary: `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief`.
- Observation: the section gains the decision-4 bullet; proof command `grep -n "of N" .claude/skills/write-satellite-content/kit/quickref.md` (observes the bullet text exists; wording is judged at review). Size: seconds. Rerun trigger: quickref edit.
- No automated assertion is honest for doc wording; the deliverable is the bullet itself.

## Limitations carried

- Excerpt expectations come from the frozen `expected.json` matrix produced once by replaying the real check vs the scratch exemption copy; a bug shared by the prototype and the final implementation that produces the same outcome would not be caught here — mitigated by the refusal battery and the independent V1–V4 violation runs.
- Rebuilt bindings cannot perfectly match the lost per-page evidence bindings (the source repo lacks them); the matrix is honest against a faithful rebuild named in the README.
- B's standing dissent (F8–F10) is recorded as designer-approved tradeoffs, not reopened.

## Notes

- No brief/design conflicts found. `Open for the plan:` answered at D6.
- No paid or live operations in the plan or proof. The `gh api` capture is the read-only operation proven at charting (state.yaml proofs); re-running it is unnecessary — files are committed.
- Env: `akrogon status` shows `env_names: []` and no `Missing:` lines; the design names no credentials.

# Report: criterion-label

Base: `51285a0b0` (origin/main). Head: `7e0338a04`. One refresh ran at pass start; the leaf was already at the tip, no rebase needed. Second fetch before verify: unchanged.

## Commits

- `d0be4e9fa` planned-red tests (plan.synthesis)
- `c830c2219` Test-Change citations for the same files
- `f82e09e36` U1 producer (worker commit `6abbc604`)
- `3fabcbead` U2 reader/checks (worker commit `85c2a47c`)
- `a03322d80` U3 writer/repair docs (worker commit `a397c2ce`)
- `7e0338a04` evidence-hash rebind for the re-recorded e2e body + fixture Test-Change citations

## Changed files and reasons

- `build-providers.ts`: `Ranking`/`OperatorRanking` gain `label`; input-boundary `PROVIDERS_SCHEMA_INVALID` halt on missing/blank operator label after `validateConfig`, before the inactive return; `rankGeography` writes `Google rating`, `rankWithOverride` copies the input label. D2.
- Both `providers.schema.json` copies: optional `label` with `pattern: "\\S"`; `generate-sitemap.ts` `Ranking` gains `label?`. D1, D7.
- `content-weaver-contract.ts`: `DossierRanking.label?`, `parseRanking`, blank-label rejection in `validateDossierRanking`, `loadProvidersDossier` maps rankings through `parseRanking`, `runReviewPageChecks`/`assertMethodologyNote` require the label. D3–D5.
- `verify-network.ts`: `repairBrief` overrides `provider_context` with `site.geography` in the spread-prep path. D6.
- Six subroutine docs name `ranking.label` and enumerate `label`. D8.
- Two recorded `operator-ranking.json` fixtures gain `"Google rating"`; `operator-ranking-valid/losing.json` gain `"response time"`. Criterion 8.
- Re-recorded bodies: `two-geo-topn`, `two-geo-comparison`, `best-tucson-hvac` plus the brief and evidence hash for the e2e fixture. D9.

## Worker delegation

3 units, 1 wave, 3 workers (`sa-1`/`sa-2`/`sa-3`), detached worktrees `criterion-label-u{1,2,3}`, all removed. U2 flagged 2 reds that were U1 dependencies (schema copies missing `label`, `buildProviders` not yet emitting it); U1's commit landed first and the lane reruns went green.

## Commands run and results

- `akrogon run-check --name criterion-1238-build-providers -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` → 0, 35 pass. `implementation/check-criterion-1238-build-providers-1792582759280-2182447.log`
- `criterion-234-contract` → 0, 16 pass. `check-criterion-234-contract-1792582765958-2183208.log`
- `criterion-4-assemble` → 0, 42 pass. `check-criterion-4-assemble-1792582766081-2183210.log`
- `criterion-45-verify` → 0, 45 pass. `check-criterion-45-verify-1792582769485-2183434.log`
- `criterion-5-prepare` → 0, 30 pass. `check-criterion-5-prepare-1792582773937-2183991.log`
- `criterion-4-review-contracts` → 0, 11 pass. `check-criterion-4-review-contracts-1792582773473-2183993.log`
- `criterion-7-writer-docs-final` → 0, 12 pass. `check-criterion-7-writer-docs-final-1792582777983-2184358.log`
- `criterion-46-e2e` first run → 1 (stale `anchor_judgments_body_sha256` in `evidence/best-tucson-hvac.json` after the D9 body re-record); fixed and `criterion-46-e2e-rerun` → 0, 10 pass. `check-criterion-46-e2e-rerun-1792582797980-2187239.log`
- `akrogon verify` on `7e0338a04` → `verify leaf: green`. `check-cheap-1792582866378-2229922.log`
- Worker-kept logs: `check-u1-build-providers-…`, `check-u3-writer-docs-…`, `check-u2-*` series under `implementation/` (U2's 2 dependency reds superseded by the lane reruns above).

## Criterion mapping

1. Producer label + halt — build-providers.test.ts green, including inactive-config label halt and no `providers.json` write.
2. Labeled and label-less dossiers load through `loadProvidersDossier`; blank stored labels rejected by the hand validator and both schema copies (contract test + build-providers schema asserts).
3. `parseRanking` returns stored label / `Google rating` / `number of Google reviews` / criterion verbatim; `loadProvidersDossier` applies it.
4. Methodology checks require the label at assembly and verify, for labeled and label-less `google_review_count` dossiers; raw-key and case-changed bodies fail `methodology_note_missing` naming the label.
5. `prepare-briefs` output and verify repair briefs carry the parsed `provider_context` with `label`.
6. `resolveBinding` still compares `dossier_ref.key` to `ranking.criterion`; evidence selection untouched — diff review.
7. Six instruction files name `ranking.label`; none teaches the raw criterion — writer-instructions-label.test.ts green.
8. Both recorded operator rankings carry a nonblank `label`; the recorded replay inputs build green.

## Known limitations

None known. Fixture-network published pages still print `google_rating` inside otherwise-label-correct methodology prose; verify passes because the label is present, matching design's binding note that published raw-key bodies go through normal repair only when the label is absent.

## Unverified criteria

None.

## check.fix 2026-10-21 — review-B F1 repair

Finding: `writer-instructions-label.test.ts` asserted literal Markdown wording of agent-judged instructions — the prohibited prose-check mechanism. Handed to A (test-expectation and proof correction).

Repair commit: `6fb5cad0b` deletes the file and corrects criterion 7's proof in `plan.md` (`## Implementation notes` line) to a recorded semantic review. Head `7e0338a04` → `6fb5cad0b`; branch already at origin/main, no rebase.

Criterion 7 semantic review: all six subroutine files enumerate `label` in the `ranking` input and name `ranking.label` for the methodology note or verdict (`page-kind-*.md` lines 14/32, 14/31, 15/27; repair files line 28, repair-review also line 19 which names findings only). Judgment: the instructions teach the label and never teach printing the criterion; the deleted greps only proved formatting, not meaning, so removing them loses no criterion coverage. Executable trace: `akrogon run-check --name criterion-7-semantic-trace` exit 0, `implementation/check-criterion-7-semantic-trace-1792583164619-2519168.log`.

No code or test input changed for criteria 1–6, 8 besides the deleted criterion-7 proof file, so their green runs on `7e0338a04` stand. `akrogon verify` on `6fb5cad0b`: `verify leaf: green`, `check-cheap-1792583199759-2521402.log`.

## check.fix 2026-10-21 — merge-red repair (review-B Merge red entry)

Rejected run: `a118b154-f44b-438b-b5bf-883333e6508a` for merge attempt `60e30b84-d436-49b1-ae0d-61f789904cc6`. Base `51285a0b0`, rejected head `6fb5cad0b41ab35cce3d0fb0bcc01167fb6cc414`. Rejected command: `akrogon verify --attempt 60e30b84-d436-49b1-ae0d-61f789904cc6`, whose configured `verify` merge check exited 1 (`implementation/check-verify-1792583461558-2551483.log`) on three leaf-caused units: `test:render-satellite` chrome-copy e2e (`methodology` body prints `google_rating`), `test:render-satellite` contact page e2e (shared `METHODOLOGY` prints `google_rating`, flagged `alder-water-heater-installers`), `test:satellite-network-plan` one-client-link e2e (`body-review`/`body-topn`/`body-topn-client` print `google_review_count`).

Repair commit `6e35a47d8` re-records the four inputs to the derived labels (`Google rating`, `number of Google reviews`); each runner binds `anchor_judgments_body_sha256` at generation time, so no hash re-record was needed. A repo-wide grep found no other methodology prose printing a raw key outside deliberate negative-case tests and published pages that also print the label.

Reproducing merge command rerun on head `6e35a47d8`, base `51285a0b0`: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''` → `check verify: 0`, `implementation/check-verify-1792583837259-2731128.log`. Green.

Inputs for criteria 1–8 unchanged besides these generated/fixed bodies; earlier criterion proofs stand.

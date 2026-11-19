# Review A: homepage-photo-subjects-vary

check.review, slot A, 2026-11-19. Base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`, reviewed head `b90c79b95a1255d87f141c9a6de846c7a7701027`.

Verdict: **nits**

## Scope read

- Inputs: brief, design, plan (with implementation notes), `implementation/report.md`, and the full diff `0b944b0f8..b90c79b95`: 18 files, +628/−26.
- Live code beyond the diff:
  - `deployed-snapshot.ts`: snapshot layout and `currentSnapshot`.
  - `photos-file.ts` `loadPhotosFile`.
  - `satellite-site-capture.ts` `readSitemap`.
  - `varietyCoverageComplete`.
  - verify's existing photo-verdict slug mapping (`verify-rendered-review.ts:481-490`).

## Checks against the plan and live contracts

- **D6, approved fact.** The snapshot tree is the whole site root except `09-maintenance/` and `deploy_pending.json` (`deployed-snapshot.ts:21-22`). So `06-images/photos.json` and `06-images/pages/<slug>/<file>` exist in a real deployed tree. Real deploys (`dev-cf-pages-deploy/scripts/deploy-core.ts:456,509`, `run-network.ts:134`) and cadence (`run-satellite-cadence-capture.ts:801`) write it through the same `publishSnapshot` the cases use. The tree bytes are read only when the deployed `photos.json` names the file (the `&&` short-circuits). `loadPhotosFile` on the tree validates the schema only, with no page-body check, so a copy edit cannot fail it.
- **D7, home slug.** Verify's existing photo-verdict code already maps `entry.page` to the sitemap `slug` (`verify-rendered-review.ts:481-490`), so the new lookup matches it. A produced sitemap writes `slug: "home"` on the home row (`homepage-chain/seed/sites/site-1/03-ia/sitemap.json`).
- **D8, ordering.** The route sits inside the `>= 2` block after the `same_design` loop, before `mergeSites`, `mergeVarietyFindings` and every request or blocked write. The `sitemapPages.get(siteId)!` lookup is safe: `varietyCoverageComplete` (`satellite-review-records.ts:1377-1384`) forces `findings.sites` to equal the config sites, and the parser restricts group members to `findings.sites`.
- **D9, D10, halt text and printed line.** The halt lists new photos first and then placements, and names the change and context sites. The printed line goes through `process.stdout.write`.
- **D11, bound.** The bound is stated by path in `rendered-review-verify.md` check 4. The leaf adds no new bound.
- **Model choice.** No check decides on model-written text. Verify routes only on the recorded `call`/`groups`, which is the choice's record, and on the byte comparison (one right answer). The parser checks are function checks: schema, valid site references, non-blank reason and subject.

## Docs

- `rendered-review-verify.md`: the new check 4 matches the code. The checks were renumbered from 4–5 to 5–6, and no other doc references those numbers (searched `.claude` and `docs`).
- `rendered-satellite-variety.md`, `photo-gate.md` and `SKILL.md` were changed as the plan's D12 and D13 say. The rule 1.0.0 paragraph is byte-identical (`test:photo-relevance-rule` is green).
- `rendered-review-prep.md:50` and `fixture-network/README.md:96` name variety-findings without its shape. They stay accurate.
- No `AREA.md` or `learnings/LESSONS.md` is in the diff.
- No committed recording carries `rendered-satellite-variety.md` or `photo-gate.md` (searched `.claude` json/jsonl/yaml). Nothing needs re-recording.

## Tests against criteria

- C1: every refusal the brief lists has a case. The writer round-trip and both unit-outcome currency cases (old file and malformed block) are covered, and the malformed case was shown red by violation K7.
- C2: every scenario the brief and design decision 8 name has a case: never deployed plus rerun, copy and alt edit, same name with new bytes, partial repair, not converged, missing block. The hand chain legs are covered too. Each condition was shown red at planning (K1–K6).
- C3 and C4 are read, not tested. Their limits are recorded in the plan (D15).
- Fixture migration `c0629539e`: only the version and the added `not_converged` block change. It cites brief criterion 1 and design Leaf architecture.
- Type fix `b90c79b95`: an annotation only. It cites the real `hooks:typecheck` TS2769 output.

## Verification evidence (from report, on the reviewed lineage)

- `check c1-final: 0`, `check c2-verify-final: 0` (the 6 `photo convergence` cases PASS), `check c2-chain-final: 0`, `check consumers-final: 0` on `d7de22d1f`. `check c1-after-type: 0` after the annotation change.
- `akrogon verify` on `b90c79b95`: green. `verify cheap: 0 implementation/check-cheap-1795065039567-329384.log`.
- Nothing reran during this review: there was no code change after the receipt and no specific concern.

## Nits

- **N1 Empty home slug.** A home row with `slug: ""` passes the `undefined` check, and the photo path collapses to `06-images/pages/<file>`. Deferred because produced sitemaps write `slug: "home"`, and no producer or user flow writes an empty slug. It becomes a Fix with a producer or real sitemap that emits an empty home slug.
- **N2 Missing current home file.** If a current `photos.json` home entry names a file that is absent from the site root, while the deployed `photos.json` names it too, `readFileSync` throws a raw ENOENT instead of a named halt. Deferred because photo-gate validates files at placement (step 5, `PHOTO_ENTRY_INVALID`), and the rendered review binds affected sites' asset bytes before this point. A peer would need a placed file deleted after placement. It becomes a Fix with a real flow that removes a placed home photo without rerunning the photo gate.

## Fixes

None.

## Operator actions

None.

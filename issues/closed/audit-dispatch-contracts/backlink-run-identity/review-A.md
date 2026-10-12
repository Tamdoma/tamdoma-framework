# Review A: backlink-run-identity

Base `2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9`, reviewed head `fb3be0d35`. `debate: no`, so no positions/rebuttal files exist — expected. As the implementing slot I re-judged the diff blind against the brief's eight criteria, the locked design, plan decisions D1–D11 and the checklist.

## Evidence checked

- `git diff 2e5b2aaf3...HEAD` — 31 files, +1055/-159: 2 new scripts, 4 phase files, 18 respelled subroutine/library/doc files, target-resolution rewrite, blueprint + SKILL.md, 3 test files + fixture.
- Full text of both new scripts; the riskiest diffs (`whole-skill-setup`, `target-resolution`, blueprint, SKILL.md) read line by line.
- `git log` trailers: one `Test-Change:` on `dc8b4cba1` citing real validator output — correct and required (test-file path rule matches).
- Live runs on head: `bun test backlink-run-identity.test.ts` 8/8, `run-identity.test.ts` + `init-run-manifest.test.ts` 10/10, `hooks:parity` 23/0, `contracts:verify` ok, `hooks:selftest` 3688/0 — all recorded in `implementation/report.md`, spot-replayed.
- Base-red side of criterion 2 verified by the recorded pre-edit probe in `plan.md` (`output-parity-mismatch` on literal `seo/<site-slug>/...` for setup/analysis/review).
- Angle-placeholder audit: `outputs_written` scan via `loadSubroutineOutputsWritten` across every skill subroutine = zero `<`/`>` (asserted by the admission test); remaining `<...>` spellings are prose-only, in files outside the owned respell set, or the excluded python verifier (D10).
- Exclusions honored: no validator/substitution edits (hooks changes are tests only), no `run_root` in the manifest skeleton, no technical-SEO change, no promotion-layout pull persistence change.

## Criteria cross-check

1. Resolver new mode prints `{site_slug, run_id}`; `example.com` derived from `https://www.example.com/path?q=1`; `acme.co.uk` override accepted via dot-suffix rule; two calls same slug/different ids — proven.
2. Setup handoff admitted; every `outputs_written` resolves under `seo/<slug>/backlink-pulls/<id>/`; base red recorded — proven.
3. Pull/analysis/review admitted on resolver resume output; zero angle `outputs_written` — proven.
4. Missing `site_slug`/`run_id` refused naming the key — proven.
5. `init-run-manifest.ts` refuses existing manifest byte-identical; `--resume` keeps recorded identity — proven.
6. `RUN_FOLDER_OCCUPIED` in new mode; resume returns recorded identity; `MANIFEST_IDENTITY_MISMATCH` on path disagreement — proven.
7. Missing vocabulary: non-zero, prints path + template (`brand_tokens`/`service_tokens`/`body_scrape_sentinels`/`cluster_taxonomy`), tree unchanged — proven.
8. Declarations present; `contracts:verify` accepts — proven.

Docs: blueprint `## Handoffs` names the resolver at each boundary; SKILL.md input/dispatch sections match declarations; `url-normalisation.md` and `prep/target-resolution.md` point at the resolver as the single slug rule. No `AREA.md` in diff. One documented-behavior change (dispatch pre-step) is documented in exactly those two surfaces; no stale doc found.

## Nits

- N1 — `init-run-manifest.ts` `--resume` scans `seo/<slug>/backlink-pulls/` for any manifest when the bound path's `manifest.json` is absent (`resumeManifestPath`), accepting a manifest recorded under a sibling run folder if its stored identity matches the bound inputs. A plain refusal would match the design's "explicit resume keeps the recorded identity" more literally and remove the cross-path acceptance. Not reachable through the documented flow (the resolver's resume mode already refuses a misplaced manifest before this script runs), so deferred; promote to Fix if a flow legitimately needs resume-by-scan.
- N2 — `.claude/hooks/tests/backlink-run-identity.test.ts` writes the real `.spec/orchestrator/state.md` (`workspace: seo`) and restores it in `afterAll`; under `bun test --parallel=8` another file could overwrite it mid-suite and flake the `seo/` `deliverable_dir` admission. The same pattern is already accepted in `apply-change-routes.test.ts:63`, `validateOutputPathPolicy` has no resolution-root seam to inject, and a workspace is mandatory for the `seo/` artifact root — so the exposure is inherited, not new. Promote to Fix if a flake lands.
- N3 — Prose `<site_slug>`/`<target_url>`/`<key>` spellings remain in files outside the owned respell set (`service-page-coverage.md`, `temporal-distribution-sanity.md`, `competitor-discovery.md`, `ahrefs-credentials-doctor.md`, `anchor-classification.md`); criterion 3 scopes to `outputs_written` paths and these files carry none relevant, but the skill now mixes two placeholder spellings in prose. Deferred consistency cleanup; promote only if a future substitution consumer reads those prose shapes.
- N4 — `prep/target-resolution.md` step 4 re-states the resolver's dot-suffix acceptance in prose ("the host must equal the slug or carry it as a dot-suffix parent"); the single-rule ownership lives in the resolver, and this restatement can drift if the rule changes. Deferred; promote if the rule ever changes.

## Verdict

`nits` — all eight done-criteria proven on the reviewed head, checks green, no Fix-level defect.

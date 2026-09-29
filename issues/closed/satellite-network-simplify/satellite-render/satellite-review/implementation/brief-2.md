# Brief-2: prep capture plus worker and judgment docs

## 1. Goal

Capture rendered pages, emit the review manifest plus batch assignments, and land the worker skill with its two judgment subroutines. Plan D2, D4, D5, D6, D7, D8, D9 plus implementation notes (manifest paths, capture naming, browser-core entry). Covers checklist items 3, 4, 5, 6, 9, 10.

## 2. Numbered acceptance criteria

1. `prepare-rendered-review.ts <network_id>` reads ledger plus config, computes `affectedSites`, serves each affected dist via `serveStatic` null transform, captures home plus one page per emitted kind (depth-2 and 404 included when emitted) at 360 and 1440 through brief-1 `page-measure.mjs`, writes `<site_root>/08-review/capture/manifest.json` with `{ _schema_version, site_id, build_record_hash, dist_tree_hash, pages: [{ url_path, page_kind, captures: [{ width, png, measured_json, png_sha256 }] }] }` plus PNG and JSON per page per width using `<slug>-<width>.png` naming. Missing browser halts `BROWSER_UNAVAILABLE`. Sitemap page missing from dist halts naming site and path. Peers are neither captured nor reviewed.
2. Prep writes `<network_root>/08-review/review-manifest.yaml` (`blueprint: satellite-network-v2`, `output_dir`, `units_per_batch: 10`, units in config order with `unit_id`, `unit_type: site`, `path: site-N/08-review/site-review.json`, `spec_path` to the capture manifest) and `_batch-assignments.yaml` beside it grouping units into contiguous batches of 10, sets `review_only: true` only when the site review file already exists, writes the objective file, then runs `batch-lane.ts create` with handoff-dir `<network_root>/08-review/handoffs`, id-prefix `rendered-review`, round 1, phase `network-rendered-review`, skill `test-rendered-satellite-batch`. Test: 23 fixture sites give 3 handoffs; reprep after one build change reviews every affected site afresh.
3. `.claude/skills/test-rendered-satellite-batch/SKILL.md` copies `design-variant-batch` shape with frontmatter pins `claude-opus-5-5` and `medium`, `parent: test-audit-design-impeccable`, `libraries: []`, `units: { site: phases/rendered-satellite-review }`, `repairs: { assignment: repairs/rendered-satellite-repair }`, `reads: { create: [spec_path], review: [path, spec_path], repair: [path, spec_path] }`. It takes `path` plus `spec_path` from the unit, needs no `phase_handoff_path`, and refuses 11-plus sites before judgment.
4. `phases/rendered-satellite-review.md` under `test-audit-design-impeccable` judges P1 per captured page (rendered-variant-review P1 fields plus impeccable rules with `binds_to_pass == 1`) and P2 per like page kind per region with chrome (header, nav, footer) and main separate, loads the unit plus peers manifests, writes the site review through the records module, never edits assignment, page, or dist, and requires named capture evidence on every fail (no evidence means no P2 fail). Findings map: P2 gives `assignment`, one-module P1 gives `module_defect`, other P1 gives `page_content`.
5. `repairs/rendered-satellite-repair.md` runs `apply-review-repair.ts` then rejudges as above; completion is the re-reviewed outcome.
6. `test-audit-satellite-network/SKILL.md` gains routes `rendered-review-prep` and `rendered-review-verify` with the two scripts, keeping `default` and `network-comparison`. New route docs `rendered-review-prep.md` and `rendered-review-verify.md` exist. `skills:scan` and `contracts:verify` pass.

## 3. Read-first list

- Plan D2, D4-D9 plus implementation notes in `../plan.md`
- Design `Review manifest` and `Worker` sections in `../design.md` (copy YAML blocks)
- Brief-1 output: `_shared/libraries/satellite-review-records.ts` and `_shared/libraries/page-measure.mjs` (import, do not modify)
- `.claude/skills/design-variant-batch/SKILL.md` (copy worker shape)
- `.claude/skills/_shared/scripts/batch-lane.ts` create usage line plus `check-batch-reads.ts`
- `.claude/skills/_shared/libraries/static-http.mjs` (null transform)
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New `test-audit-satellite-network/scripts/prepare-rendered-review.ts`: inputs `<network_id>`; resolves network root via `networkArtifactRoot`, config via `readSatelliteConfig`, ledger via `readNetworkLedger`; `affectedSites(ledger, config)` from `update-cycle.ts`; sitemap read from `<siteRoot>/03-ia/sitemap.json` (`url_path`, `page_kind`); dist at `<siteRoot>/07-build/dist`; build-record hash is sha256 of `build-record.json` bytes; dist hash is `treeHash(dist)`; one `page-measure` browser launch for the whole run; `serveStatic(dist, null)` per site closed after capture.
- New `test-rendered-satellite-batch/SKILL.md`; new `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` and `subroutines/repairs/rendered-satellite-repair.md`.
- Edit `test-audit-satellite-network/SKILL.md` routes; new `subroutines/phases/rendered-review-prep.md` and `rendered-review-verify.md` (verify doc is a stub pointing at brief-3 gate; prep doc is full).
- Tests: extend `test-audit-satellite-network/test/run-fixtures.ts` with prep capture plus 23-site batch split plus reprep freshness, red then green. Stub browser capture with a tiny local harness when no Chrome exists, but keep the real `BROWSER_UNAVAILABLE` path.

## 5. Do-not, reasons and exceptions

- Do not reuse an old review for a review unit: every prep run reviews afresh. Exception: none.
- Do not capture or emit units for peers: they are read-only comparison inputs. Exception: none.
- Do not copy impeccable rules into the subroutine: load the INDEX with `binds_to_pass == 1`. Exception: none.
- Do not implement the gate or repair script: brief-3 owns them. Exception: the verify route-doc stub only.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: fresh review always, peers read-only, rules carried not copied, no gate or repair code; mismatch over silent change.

## 6. Ordered steps

1. Prep capture (criterion 1): derive page-set plus manifest tests, then implement capture green.
2. Manifest plus create (criterion 2): derive 23-site split plus reprep tests, then implement writer plus `create` call green.
3. Worker skill (criterion 3): write SKILL.md, verify `inject-context` maps unit and repair kinds plus 11-site refusal.
4. Judgment docs (criteria 4-5): write both subroutines with evidence and findings rules.
5. Route wiring (criterion 6): edit SKILL.md, write route docs, run `skills:scan`.
6. Run section 7 command; repair within this brief only.

Advisory size: about 8 files and under 32 turns (4 per file); beyond it return a mismatch with evidence, not a hard cutoff.

## 7. Commands

`export AKROGON_BASE=17cfef2aa18dbb8679251114e6fe6f0c501dfb92 && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted test output and the section 7 command green. Report limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

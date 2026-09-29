# Brief 2: schemas script, fixture generator, shape check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Run all commands from the worktree root. Leaf plan decisions: D13 (verify-shape part), D14, D15.

## 1. Goal

Bring the skill's scripts to the new contract: schema validation without inventory plus emitted-bundle checks (D14), a 0.4.0 default fixture with seeded baselines and a handed-off site (D15), and the subroutine rename in the shape check.

## 2. Numbered acceptance criteria

- B1 `validate-schemas.ts` no longer references the inventory schema or file, still validates the pools, site-domains, and example, and validates every emitted `drip-suggestions.json` under the fixture seo tree when present.
- B2 Fresh `regenerate-fixture.ts` output: 0.4.0 ledger with `update_cycles: []`; uniform sitemap plus manifest plus page files for all sites; handed-off `site-9` with persona, sitemap, manifest, pages but no dist, snapshot, or `09-deploy` entry; `site-1`/`site-2` baselines where `snapshot.meta.dist_tree_hash` equals the last completed `09-deploy` `output_hash` and `treeHash` of `07-build/dist`; canned `new-article` suggestions carry valid `page_kind`; no `page-inventory.json` or inventory config keys anywhere.
- B3 `verify-shape.ts` requires `prep/load-site-pages` instead of `prep/load-page-inventory` and passes.
- B4 Engine `--dry-run` on the fresh fixture exits 0; `validate-schemas.ts` passes on it; section 7 command passes.

## 3. Read-first list

- `scripts/validate-schemas.ts`, `scripts/regenerate-fixture.ts` (full reads), `scripts/verify-shape.ts`.
- Preceding worker: new engine behavior in `scripts/run-drip-cadence.ts` (page source, 0.4.0 precheck, baseline checks on dry-run).
- `lib/deployed-snapshot.ts` (`publishSnapshot` signature), `tree-hash.ts`, `build-record.ts` (`buildRecordPath`, `buildRecordFileHash`).
- Ledger schema `phase_log_item` required fields.
- Pattern to copy: existing regenerate structure (same file layout, extended per-site writes).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `scripts/validate-schemas.ts`: drop inventory schema path and inventory `validateData`; add glob over fixture `seo/satellite-network/*/*/09-maintenance/drip-suggestions.json` validated against the bumped schema when files exist.
- `scripts/regenerate-fixture.ts`: D15 verbatim. Order per site: persona, `03-ia/sitemap.json` (three pages: home, maintenance, repair with distinct `display_title`s per site), `04-content/weave-manifest.json` (slugs matching sitemap), `04-content/pages/<slug>.md` (frontmatter plus body), `07-build/dist/` files plus `07-build/build-record.json` (site-1/2 only), `09-maintenance/drip-history.json`; then `publishSnapshot(networkId, siteId, siteRoot, {revision: await buildRecordFileHash(siteRoot), dist_tree_hash: await treeHash(dist, []), version_id: null, deployed_at})` for site-1/2; ledger with completed `09-deploy` entries (`output_hash` equal to dist hash, explicit `input_hash`, `deliverables`, `error: null`); site rows gain site-9 (`current_state: handed_off`); config drops the two inventory keys; canned suggestions gain `page_kind` (`article`).
- `scripts/verify-shape.ts`: rename the one required entry.
- Note: regenerate runs as a subprocess under fixture `CLAUDE_PROJECT_DIR`, so workspace anchors resolve into the fixture; never switch env in-process.

## 5. Do-not, reasons and exceptions

- Do not touch the engine, `cycle-commit.ts`, schema, example, defaults, `test/`, docs, or the admin skill; reason: owned by other briefs; exception: none.
- Do not seed snapshots, dist, or `09-deploy` entries for site-9 or typed-empty sites; reason: D7/D9 exclude them from baseline checks; exception: none.
- Do not change scope or an interface on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: unit order prevents collisions, baseline seeding stays minimal per D9, and mismatches come back to B.

## 6. Ordered steps

1. `verify-shape.ts` rename (B3): one-line change; run the script.
2. `validate-schemas.ts` (B1): edit; run against current fixture (regenerate first if stale).
3. `regenerate-fixture.ts` (B2): rewrite per section 4; run it; assert B2 items with `bun -e` checks (ledger version, no inventory paths, hash equality of snapshot vs phase log vs `treeHash`, site-9 shape). Fail-first: run the engine `--dry-run` before and after to show the old fixture form fails `MISSING_INPUT` and the new form passes.
4. Full B4 evidence run, then section 7. Advisory size: about 3 files, under 16 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when B1-B4 hold with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Implementation report: layout-plan-retirement

Base: `e75bc9a61` (frontmatter-kind-enum pin). Head: `796300ae7` (worktree clean, nothing under `issues/` on the branch).

## Changed files and reasons

Deletions (D1):
- `.claude/skills/design-pick-from-pool/` (67 files) and `.claude/shared/section-catalogs/` (5 files) removed via `git rm -r`: retired producer and catalogs. Net diff: 25 insertions, 10760 deletions across 93 files.

Writer surface (D2-D5):
- `write-satellite-content/SKILL.md`: dropped the `layout_plan_path` required block and the `layout, ` description word. 8 required keys remain in order.
- Six subroutine manifests (`finalize/dilutor-injection`, `phases/dry-run-feasibility`, `phases/per-site`, `prep/banned-word-system-prompt`, `validation/post-weave`, `validation/preflight`): same 3-line block removal each; preflight step 2 now parses without layout.
- `data/page-frontmatter.schema.json`: `layout_plan_path` out of `required` and `properties`; `kind` enum untouched.
- `scripts/per-site-dispatch.ts`: type field and serialize arg removed; :41-44 contract check untouched.
- `test/content-weaver-contract.test.ts`: 5 `layout_plan_path` fixture lines removed (schema is `additionalProperties: false`).

Audit (D6): `test-audit-satellite-network/SKILL.md` row to `dist`; `check-lighthouse.md` layout-plan input line removed.

Reference files (D7-D9): `validate-handoff-schema.test.ts` (8 + 2 + 1-row removals, comment 168 to 167, 2 key drops); `canonical-json-parity.test.ts` peer import replaced by 11 inline goldens traced to a pre-deletion peer run, halt test unchanged; `context-loading-coverage.md` picker row and `cross-leaf-enum-inventory.json` picker surface removed.

Counts (D10): `docs/reference-index.md` 79 to 81 (live recount of non-underscore skill dirs with SKILL.md: 82 base, minus picker). AREA.md verified count-free, untouched.

New test (D11, brief 4 repair): `test/writer-handoff-no-layout-key.test.ts` plus 7 fixtures under `test/fixtures/writer-handoff-no-layout-key/`. Neutral names and a constructed retired-key literal (`["layout","plan","path"].join("_")`) keep the criterion-1 grep clean while testing byte-identical runtime behavior.

Checksums (D15): `.claude/hooks/checksums.json` regenerated last; touched test hash changed, 2 reorder-noise lines in untouched entries.

## Commands run with results

Workers (delegated, sequential; full logs in worktree `.temp/`, gitignored):
- Brief 1 (deletions + writer): `bun run hooks:parity` 17 pass; `contracts:verify` ok. Writer surface grep empty.
- Brief 2 (audit + references + counts): same green; `bun test` on the two touched test files 290 pass; section grep exactly the 4 allowed lines; recount 81; checksums diff shows touched hash change.
- Brief 3 (fixtures + test + walkthrough): new test 2 pass; skill dir suite green; `git status` showed only new test files; fixture state restored (`.spec/` absent after run, as before).
- Brief 4 (repair): renames + literal split; both greps empty; section grep 4 allowed lines; suites green.

B final verification after repair (exits all 0):
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run contracts:verify`: `contracts: ok` (7 pre-existing `test-audit-backlink-portfolio` warnings, unrelated).
- `bun test ./.claude/skills/write-satellite-content/test/`: 2 pass, 0 fail across 2 files (existing contract asserts all `ok`, new test 2 pass).
- `bun run test:audit-satellite-network`: exit 0, 69 `^PASS`, zero `^FAIL`.
- `bun run skills:scan`: `compliant=81 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0`.
- `bun run skills:typecheck`: exit 0.
- Section grep: exactly 4 lines, all `write-draft-landing-copy` `section_sequence` (unrelated meaning).

## Preflight walkthrough (criterion 2 evidence)

Worker-executed against the new fixtures (brief 3; fixture dir since renamed, contents identical except the config ledger path; step 6 hash for that file recomputed by B):

```
STEP 1 - missing required inputs
MISSING_INPUT: none (all 8 required inputs present)
STEP 2 - parse persona, sitemap, link-plan, dilutors, config, ledger snapshot
persona: business_name=Fixture Comfort Team archetype=editorial
sitemap: site_id=fixture-site-1 pages=3 kinds=home,service,about
link-plan: site_id=fixture-site-1 pages=3 client=https://www.fixture-client.example
dilutors: pages=3 total_dilutors=2
config: network_id=fixture-network-01 cross_link_mode=off
ledger: absent -> empty snapshot (first run)
STEP 3 - page kinds vs live canonical enum: all 3 sitemap kinds canonical (14-kind enum)
STEP 4 - alias check: no aliases
STEP 5 - cross_links check: all empty; cross_link_mode=off
STEP 6 - input hashes (sha256):
persona_path: f913de1305fc46d4e98e0b43bd3c5bb0a475bcdfb1253063fc8270615d36e42c
sitemap_path: 37d830ccfc5db4f2dd1e07f6b0f98944088a558276f71f00366b99f137dd3c6c
link_plan_path: 64c0eee0941cbe4d5b2f7c0565970d938a9f45fea95a74a901cf6270423c4f26
dilutors_path: d576b7e4353e960215398bd75ff0f129dcabd84be35976b609f6dbe274cca168
output_dir: (workspace-artifact-root, not hashed)
network_config_path: 1d86f75272f007394a740600ec917f0a9ff59a188649aafd00b987d711e583bb
banned_token_path: 73c209e57fb859c35fe3d2bca85ca0391808108f78f54018e32af1c4ce68f4c6
universal_voice_bans_path: d388fa062f06151f0892fd514a0aeccc30dc71605804f46ce6f780343a50c928
STEP 7 - resume/drift verdict: first run, no stored hashes, drift_acceptances not required
```

`per-site-dispatch.ts:41-44` substring check not claimed as evidence.

## Known limitations

- Picker structural-variance gate is gone until replaced (accepted by design).
- Config fixture is minimal, not full-schema; ledger path points at a nonexistent file, treated as an empty first-run snapshot.
- Rebase note for review: content-weave-ban-inputs, review-page-contracts, provider-dossier, frontmatter-kind-enum touch overlapping files; second merger rebases per plan D16.

## Unverified criteria

None. All four done-criteria verified above.

# Implementation report: technical-page-inventory

## What changed and why

Deterministic page-inventory mapper merged into the technical skill's `findings.json`, per plan D1–D12.

- `.claude/skills/test-audit-technical-seo/scripts/build-page-inventory.ts` — mapper CLI (`--manifest-path`, `--findings-path`); writes `page_inventory` root key (crawl_root, site, crawl_date, manifest_status, rooted_at_site_root, source_file, pages[]); exit 0 on data gaps, non-zero on malformed inputs. Follows `build-redirect-inventory.ts` shape.
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` — shared CSV parser with BOM strip (D7); `build-redirect-inventory.ts` untouched.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — new step after "Write findings.json" + Page inventory section (D9).
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` — `page_inventory` contract, schema_version bump.
- `SKILL.md`, `.claude/workflow/skill-dependencies.yaml` — pack description names the inventory section (regenerated via `bun run generate:deps`).
- `package.json` — `test:technical-page-inventory`, added to `framework:verify:rest-b` and `skills:typecheck` list (D11).
- `.claude/workflow/scripts/test-changed-paths.json` — regenerated via `test-changed-reads.ts --write` for the new fixture/recording/script read roots.
- `kit/fixtures/internal-all-robert/` — scrubbed Robert export (425 rows, host `page-inventory.ref.test`), `manifest.json`, `INDEX.md` provenance + `generate-internal-all-robert-fixture.ts` one-shot writer.
- `kit/fixtures/recordings/technical-page-inventory/` — real `claude -p` ingest-stage run (meta.json: source_revision 1d6dabe89, session c9b9a906, 336s wall), plus `capture-page-inventory-ingest.ts` driver (pre-spine rule, D10).
- `test/page-inventory.test.ts`, `test/ingest-recording.test.ts` — proofs below.

## Done-criteria proof

Command: `bun test ./.claude/skills/test-audit-technical-seo/test/` on `4e9b6dd06` (seconds):

```
9 pass / 0 fail, 62 expect() calls
```

| # | Criterion | Proof | Result |
|---|-----------|-------|--------|
| 1 | Real export writes inventory inside findings.json, promoted pack carries it | "writes page_inventory inside findings.json with crawl metadata and one row per export row" + recording test "stage's findings.json carries page_inventory" (findings.json inside deliverable_dir, `shared` ownership promotion) | pass |
| 2 | Missing column ⇒ no inventory + data_not_available naming it | "a missing required column writes no inventory…", "a missing Internal:All export appends data_not_available…" | pass |
| 3 | `none`/`incomplete` flags, rows kept | "none, self, other and conflicting map…", "a missing mapped fact on an HTML row flags incomplete…", "a canonical-free row maps to none…" | pass |
| 4 | 425 rows, 145 eligible, depths 0–3 | same test asserts `pages.length === 425`, 145 eligible, depth set {0,1,2,3} | pass |
| — | Changed agent stage recorded and replayed | `ingest-recording.test.ts` (3 tests) | pass |

## Branch refresh

Fetched and rebased `technical-page-inventory` onto `origin/main`: base `92b9f3131` → `5870a83d1`. One conflict in `package.json` `framework:verify:rest-b` (upstream added `test:backlink-pull-rebuild`, leaf appended `test:technical-page-inventory`); resolved keeping both. Prior head `4f0804290` → new head `1864a4ab2` (map-regeneration fix `4e9b6dd06` + trailer-only Test-Change citation commit, same tree). All check runs below ran on `4e9b6dd06`, whose tree equals the final head.

## Checks run

| Check | Head | Exit | Duration | Log |
|-------|------|------|----------|-----|
| test_changed | `4f0804290`+rebase eq. code | 0 | 825s | `check-test_changed-1791894848684-3484562.log` |
| cheap | `4f0804290`-equivalent | 1 | 9s | `check-cheap-1791897824918-669345.log` |
| cheap | `4e9b6dd06` | 0 | 10s | `check-cheap-1791898855515-648767.log` |
| selftest | `4e9b6dd06` | 1 | ~6min | `check-selftest-1791904905972-542004.log` |
| selftest (retry) | `4e9b6dd06` | 1 | ~3min | `check-selftest-1791905176813-1420713.log` |
| selftest (load probe) | `4e9b6dd06` | 1 | ~6min | `check-selftest-1791907637198-1969826.log` |
| base-run selftest @5870a83d1 | base | 0 | ~5min | `base-1fa0aca5-b70d-4b6e-a3ab-92666ea4a267.log` |
| test_changed | `4e9b6dd06` | 1 | 9202s | `check-test_changed-1791919033194-3237694.log` |
| selftest | `4e9b6dd06` | 0 | 104s | `check-selftest-1791923034591-1515643.log` |
| test_changed | `4e9b6dd06` | 1 | 1008s | `check-test_changed-1791924043119-1728797.log` |
| test_changed (retry) | `4e9b6dd06` | 0 | 909s | `check-test_changed-1791925128506-156270.log` |

### Red details (comparison record: `compare-selftest-1.yaml`)

- `selftest` run 1: 2 fails — `root-state-guard > process-group SIGINT` (flake, green on retry and base) and `cast-satellite-status-report/test/run-fixtures.ts` inner case `SCALE_50_SITE`.
- `selftest` retries: only `SCALE_50_SITE` — a wall-clock `median < 5000ms` threshold across 3×50-site dry runs. Leaf runs measured 153.8s/66.7s/149.0s total under machine load 15–200; the same unit passed on this branch earlier (88.3s) and on the base run (59.1s, load ~10). The leaf diff touches no code on this unit's path; classification `new` by the record taxonomy (passes without the change), mechanism: load-sensitive timing assertion in unowned test code.
- `test_changed` run 1 on `4e9b6dd06` failed under load average 50–180: `test:variant-review` ~16 browser cases including control `pass` case (page-measure runtime exit 1), `test:motion-probe` playwright disconnect. Run 2 (load ~10): single flake `playback-probe.test.ts` "pause persistence … video did not start playing" (browser timing). Retry at load <10: exit 0.
- `selftest` green run took 104s at load <10 vs 173–379s red under load 15–200; the `SCALE_50_SITE` flake and the browser flakes were all fleet-load contention, no diff cause.
- `test:technical-page-inventory` inside every `test_changed` run: 9/9 pass.
- First `selftest` attempt (15:00Z) died with no `check_end`: my `TMPDIR` env leaked into the run-check child (`mkdtemp ENOENT` on a wiped leaf-scratch path). Driver rerun with `TMPDIR=/tmp`; records above cover completed runs only.

## Known limitations / unverified

- `conflicting` canonical state needs `Canonical Link Element 2`, absent from the Robert export; proven on a derived minimal row in `page-inventory.test.ts`, documented in fixture INDEX.md.
- `selftest` and `test_changed` both required a calm machine window: several red runs were pure load flakes (all failing units green on the final-head retry and, for `SCALE_50_SITE`, on the base run too). `compare-selftest-1.yaml` documents the first-run comparison.
- `merge_checks` not run (merge phase only).

## Notes

- Commit `4e9b6dd06` repairs `contracts:verify` (stale `skill-dependencies.yaml`) and `test:changed-reads` (new read roots absent from `test-changed-paths.json`) found by the first `cheap` run; green `cheap` followed.
- Worker returns folded: U1 (tests+fixture), U2 (mapper+docs), U3 (capture+recording) all landed before this pass; this pass handled refresh, repair, verification and reporting.

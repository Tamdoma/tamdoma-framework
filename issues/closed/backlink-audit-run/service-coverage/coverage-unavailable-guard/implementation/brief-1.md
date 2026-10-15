# Worker brief 1 — coverage entry `service-page-coverage.ts`

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard-u1
Skill: test-audit-backlink-portfolio
Leaf: coverage-unavailable-guard

## 1. Goal

Create the deterministic coverage entry `scripts/service-page-coverage.ts` implementing plan decisions D1–D3: one `CoverageFinding` per `cluster.csv` row, `coverage_status: "unavailable"` while no declared `page_inventory` exists in the shared technical pack, no `severity`, no `recommendation_seed`, no network, no sitemap read.

## 2. Acceptance criteria

- `bun scripts/service-page-coverage.ts --manifest <run>/manifest.json` exits 0 and writes `<run>/analysis/coverage-findings.json` (JSON array, one row per cluster.csv row, sorted by `cluster_signature`).
- Each row: `detector_id:"service-page-coverage"`, `cluster_id`=CSV `normalized_label`, `cluster_signature`=CSV `cluster_signature`, `cluster_anchor_count`=Number(CSV `link_count`), `coverage_status:"unavailable"`, `service_page_count:0`, `service_page_urls:[]`, `source_used:"unavailable"`, `unavailable_reason` non-empty string; **no `severity` key, no `recommendation_seed` key**.
- With `--shared-pack-root <dir>` pointing at a dir whose `findings.json` parses but lacks `page_inventory`: reason `shared-pack-no-page-inventory: no declared page_inventory in <dir>/findings.json`. With a `findings.json` absent or unparseable: `shared-pack-missing-findings: no findings.json at <dir>` (same unavailable shape).
- Refusals exit non-zero with `CODE: <path>` on stderr: `USAGE` for bad args (same style as `rebuild-analysis-inputs.ts`), `MISSING_MANIFEST`, `MISSING_CLUSTER_CSV`, `CLUSTER_CSV_HEADER_MISSING` when `cluster_signature`, `normalized_label` or `link_count` headers are absent.
- No `fetch`, `http`, `https`, `net`, `tls`, `dgram`, `dns` usage anywhere in the file or its imports.
- Planned tests are red until this file exists: run `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — the first describe block must pass all 4 cases.

## 3. Read-first list

- `.claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts` (entry shape, arg parse, `RebuildRefusal` pattern — copy this style)
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` (:840-860 cluster.csv write, header order `cluster_signature,normalized_label,member_anchor_set,link_count`)
- `.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` (the proof)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/` (run shape)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/coverage/no-inventory-pack/` (pack fixture the test uses)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list / interfaces

Create **only** `.claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts`.

Signature:
```text
bun service-page-coverage.ts --manifest <path> [--shared-pack-root <dir>]
```
- `--shared-pack-root` default: `.spec/shared/deliverables/seo/technical-seo-audit/<manifest.site_slug>/` relative to cwd.
- Reads: `<manifest dir>/manifest.json` (`site_slug`, `target_site_tokens.cluster_taxonomy` — parse, tolerate absent), `<manifest dir>/cluster.csv` (CSV parse; header `cluster_signature,normalized_label,member_anchor_set,link_count`), `<shared_pack_root>/findings.json` (probe only).
- Writes `<manifest dir>/analysis/coverage-findings.json`, atomic like `writeTargetOutputs` does (check pull-rebuild for its write helper — reuse the same technique, temp+rename).
- Writes stdout: the same JSON array.

No other file is yours. Shared paths you must NOT touch: package.json, any `.md`, fixtures, tests.

## 5. Do-not

- Do not implement inventory counting, matching, `zero|one|covered` states, seeds or severity logic — excluded to `coverage-page-inventory`; only the `page_inventory` probe + unavailable branch exist.
- Do not read sitemap files or fetch anything (criterion 2).
- Do not edit the test file, fixtures or docs — mismatch to A if a test looks wrong.
- Do not add dependencies; stdlib + `node:fs`/`node:path` only.

Reasons: deterministic script boundary (spine 2a), unavailable-only semantics (locked design 3a). Exception: a revised brief from A.

## 6. Ordered steps

1. Read rebuild-analysis-inputs.ts and pull-rebuild's cluster.csv + atomic write sections.
2. Write the entry: arg parse → manifest read → cluster.csv parse → pack probe → findings build → atomic write + stdout.
3. `bun install` is already done in the worktree; run `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts` — first 4 tests green, recordings tests stay red (missing recordings are expected; that's A's concern, not yours).
4. Commit only the new file.

~1 file, ≤8 turns.

## 7. Commands

Your changed-test command:
```
AKROGON_BASE=5870a83d16328d25fd878834351dea6dce837eb6 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```
Also run the direct test: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts`.

## 8. Done-when, evidence, report

Entry exists, first describe block green, refusals verified by hand, committed on your detached HEAD. Return commit ID plus:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

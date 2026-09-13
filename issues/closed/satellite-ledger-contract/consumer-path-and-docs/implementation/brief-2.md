# Brief 2: audit dist path + doc lines

## 1. Goal

The satellite audit reads `07-build/dist` (where the build writes) instead of `siteRoot/dist`, its fixtures match, and three doc lines state the repo-root artifact root and the `operator_ds_root` owner. Plan decisions D5, D6.

## 2. Acceptance criteria

1. `audit-core.ts` resolves every built-output path through one `siteDist(siteRoot)` helper returning `join(siteRoot, '07-build', 'dist')`; no `join(siteRoot, 'dist'` remains.
2. `test/run-fixtures.ts` writes all built-output fixtures under `07-build/dist` (including image-manifest slot paths `07-build/dist/logo.jpg` and `07-build/dist/missing.jpg`); `bun run test:audit-satellite-network` exits 0.
3. The ten subroutine input lines under `subroutines/validation/` that name `dist/` name `07-build/dist/` instead; `check-rendered-contrast.md`'s `site_root/dist/` becomes `site_root/07-build/dist/`; `SKILL.md` line ~68 `dist/` mention becomes `07-build/dist/`.
4. `framework-overview.md` Deliverables section and `llm-context.md` Deliverables list each state that satellite-network artifacts live at the repo root under `seo/satellite-network/<network_id>/` (the `seo` workspace `artifact_root`), not under `.spec/`.
5. `cast-satellite-status-report/SKILL.md` line ~73 names `admin-bootstrap-operator-ds` as the owner of `operator_ds_root`.

## 3. Read-first list

- `issues/open/satellite-ledger-contract/consumer-path-and-docs/plan.md` (registered checkout)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — every `join(siteRoot, 'dist'` site: ~474, 557-559, 576, 580, 689, 750, 908, 950, 1033, 1069-1070, 1148-1149, 1190
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `dist` writes at ~293, 310-312, 329, 333, 426, 436, 552-559, 1054, 1237
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/paths.ts` line 1 (`BUILD_DIST_PATH = "07-build/dist"` — production confirmation)
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` (`per-site-audit` input `07-build/dist`)
- `.claude/docs/framework-overview.md` Deliverables section (~323-405), `.claude/docs/llm-context.md` Deliverables list (~100-104)
- `.claude/skills/cast-satellite-status-report/SKILL.md` ~line 73; `.claude/skills/admin-bootstrap-operator-ds/SKILL.md` (writes `.claude/shared/design-systems/_operator/`)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- `audit-core.ts`: add `function siteDist(siteRoot: string): string { return join(siteRoot, '07-build', 'dist'); }` near the other path helpers; replace every `join(siteRoot, 'dist')` and `join(siteRoot, 'dist', ...)` with `siteDist(siteRoot)` / `join(siteDist(siteRoot), ...)`. Do not touch `'dist'` strings that are not paths (e.g. `route: 'dist'` label, `ajv/dist/2020` import).
- `run-fixtures.ts`: same conversion for fixture writes; manifest slot `path`/`output_path` values `dist/logo.jpg` → `07-build/dist/logo.jpg`, `dist/missing.jpg` → `07-build/dist/missing.jpg` (slots join against `siteRoot`).
- Subroutine docs: `check-cross-site-content-overlap-deferred.md`, `check-dom-uniqueness-deferred.md`, `check-generator-metadata.md`, `check-image-slots-and-exif.md`, `check-lighthouse.md`, `check-link-payload.md`, `check-llm-tic.md`, `check-schema-validity.md`, `check-sitemap-and-robots.md`, `check-rendered-contrast.md` — input lines only (`dist/**/*.html` → `07-build/dist/**/*.html`, `dist/**` → `07-build/dist/**`, `dist/sitemap.xml` → `07-build/dist/sitemap.xml`, `dist/robots.txt` → `07-build/dist/robots.txt`, `site_root/dist/` → `site_root/07-build/dist/`). Keep `check-image-slots-and-exif.md` step text "source and dist raster hashes" as-is (prose, not a path).
- `SKILL.md` line ~68: `dist/` → `07-build/dist/` in the "never mutates production deliverables" sentence.
- `framework-overview.md`: one sentence in the Deliverables section — satellite-network artifacts live at the repo root under `seo/satellite-network/<network_id>/` (the `seo` workspace `artifact_root`); `.spec/` holds control-plane state only.
- `llm-context.md`: same fact added to the Deliverables list.
- `cast-satellite-status-report/SKILL.md`: `operator_ds_root` line gains "owned by `admin-bootstrap-operator-ds` (writes `.claude/shared/design-systems/_operator/`)".

## 5. Do-not, reasons and exceptions

- Do not change check logic, halt codes, or schema versions — path derivation only.
- Do not rename `dist` shorthand in the SKILL.md subroutine table's "key inputs" column — those are input names, not paths.
- Do not touch wrapper, consumers, or drip fixtures — brief-1 owns them.
- Do not write under `issues/` in the worktree.
- Mismatch: return evidence to B instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. `audit-core.ts` `siteDist` helper + all call sites (criterion 1).
2. `run-fixtures.ts` fixture paths (criterion 2). Run `bun run test:audit-satellite-network` — expect red before step 1 lands if run early, green after both.
3. Subroutine input lines + `SKILL.md` line 68 (criterion 3).
4. `framework-overview.md`, `llm-context.md`, `cast-satellite-status-report/SKILL.md` (criteria 4-5).
5. Run the changed-test command below.

Advisory size: ~15 files, under 60 turns.

## 7. Commands

```text
AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted run: `bun run test:audit-satellite-network`.

## 8. Done-when, evidence and report

All five criteria verified with pasted command output; `test:audit-satellite-network` green is the end-to-end evidence for the path change.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

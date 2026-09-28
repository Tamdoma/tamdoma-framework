# Brief 1: all-noindex detector, prep/bring-up wiring, schemas, tests

## 1. Goal

Implement plan D1-D9 for leaf `noindex-deploy`: one detector reads the built dist, prep skips the sitemap-finalizer pair on all-noindex builds without claiming the proof, bring-up records the `all_noindex` skip, with schemas, types, and tests.

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/noindex-deploy-u1` (detached at leaf HEAD). Commit only this brief's chunk there.

## 2. Numbered acceptance criteria

1. `detectAllNoindexDist(distDir, phase)` exported from `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` returns `{ allNoindex, pageCount }`; true only when at least one `*.html` exists (recursive, case-insensitive) and every page has a robots meta containing a `noindex` token. It is the only noindex decision source.
2. Missing dist dir or zero HTML files returns `{ allNoindex: false, pageCount: 0 }` without halting. File read errors halt `INVALID_CONFIG` in the passed phase with the path in context.
3. Prep on an all-noindex dist skips only the finalizer-pair check, still enforces the `astro build` package-script proof, stamps `worker.artifact_authority` without `finalizer_contract_version`, and writes `sitemap_skip: { reason: "all_noindex", page_count }` in schema-valid prep evidence.
4. Non-skip prep behavior and evidence shape are unchanged (no new field present).
5. Non-dry-run bring-up with an all-noindex local dist records `sitemap_verification: { skipped: true, reason: "all_noindex" }` without calling `verifyDeployedSitemap`; dry-run still records `dry_run` without reading the dist; any indexable page keeps the live sitemap check.
6. `project-deploy.schema.json` makes `finalizer_contract_version` optional and bumps `_schema_version` to `4.0.0`; `deploy-log.schema.json` prep variant gains optional `sitemap_skip` and bumps that variant to `3.0.0`; `contracts.ts` types match both.
7. New tests in `deploy-core.test.ts` cover criterion 2 edge cases, criterion 3 prep skip (fixture uses a stale finalizer pair to prove the skip), prep negative with indexable dist, non-dry-run bring-up skip via `installLiveBringUpStubs` with 404 sitemap roots and zero sitemap fetch requests, bring-up `SITEMAP_MISSING` negative, mixed-dist failures, and empty-dist prep failure.

## 3. Read-first list

- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/cf-deploy-fixes/noindex-deploy/plan.md` (D1-D9, binding)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (:446-470 authority, :1108-1160 runPrep, :1525-1565 bring-up)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`, `data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (:586-720 fixtures, `installLiveBringUpStubs`, :2356 source assertion)
- Copy pattern: `inspectReviewDocument` in deploy-core.ts for `node-html-parser` query usage
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

Owns: `scripts/deploy-core.ts`, `scripts/libraries/contracts.ts`, `data/deploy-log.schema.json`, `data/project-deploy.schema.json`, `test/deploy-core.test.ts`. No prerequisites; no shared test resource beyond the file itself.

- `detectAllNoindexDist(distDir: string, phase: string): Promise<{ allNoindex: boolean; pageCount: number }>`; dist = `path.join(projectRoot, outputDir)` at both call sites; per-page test: any `meta` with lowercase `name === "robots"` and `content.split(/[,\s]+/)` containing case-insensitive `noindex`.
- Split `assertArtifactAuthority` into finalizer-pair + build-script asserts; `runPrep` calls the pair check only when not all-noindex; `projectConfigFromPrep` omits `finalizer_contract_version` on skip (pass the decision in).
- Bring-up :1530 ternary per D8; keep the `verifyDeployedSitemap(config.worker.workers_dev_url, config.worker.canonical_host, "validation/sitemap-host")` call text verbatim.
- Add `readdir` to the `fs/promises` import. No new dependencies.
- Update `3.0.0`/`2.0.0` version assertions and `artifact_authority` fixtures in the test file touched by D6/D7.

## 5. Do-not, reasons and exceptions

- Do not touch `dev-build-astro` finalizer sources: locked exclusion, owned by another surface.
- Do not change docs (`SKILL.md`, subroutines, kit): owned by brief 2; parallel edits would conflict on cherry-pick.
- Do not invent a declared-routes cross-check: design 1a forecloses it; detection reads built output only.
- Do not use `as unknown` casts for new fixtures against contract types: hides required-field drift.
- Do not change scope or an interface on conflict: return a mismatch with evidence instead; the exception is a revised brief from B authorizing that change.
- Reasons restated: exclusions prevent scope creep and pick conflicts; mismatch return keeps the plan authoritative; B revision is the only exception.

## 6. Ordered steps

1. In `test/deploy-core.test.ts`, add detector unit tests + prep/bring-up cases (criteria 1, 2, 7); run the file to show red.
2. In `contracts.ts` + both schemas, apply D6/D7 (criteria 3, 6).
3. In `deploy-core.ts`, add `detectAllNoindexDist`, split authority asserts, wire prep + bring-up (criteria 1-5).
4. Run the targeted file to green; fix only within this brief.
5. Update stale version/authority assertions in the same test file (criterion 7).

Advisory size: about 5 files, under 24 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root after `bun install`:

```sh
export AKROGON_BASE=ead88a1771f93144035299920451266ebdd3d63d
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

The last command is this leaf's targeted check; B runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with the targeted file green and checks passing. Paste command results. Note limitations explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

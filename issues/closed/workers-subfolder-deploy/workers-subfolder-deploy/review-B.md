# Review B: workers-subfolder-deploy

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6`
Reviewed head: `43dc0dabf5936208c3dfead8c13fb9d6b2dc7c57` (feature `dcd92746` + learnings commit)

## Verification evidence

- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 145 pass, 0 fail (re-run at review time).
- Reports claim `hooks:selftest` 1321/0, `hooks:parity` 13/0, `contracts:verify` ok, `test:migrate-deploy-workers:typecheck` clean; consistent with the diff surface.
- `grep -rn "root_directory"` over deploy/setup skills and blueprints: only `cf-rest.ts:36` (`BuildTriggerInput` wire field), the two `createBuildTrigger` call sites, and the test assertion on the POST body. Matches plan checklist item 6.
- No `AREA.md` in the diff; no area-path check applies.

## Done criteria

1. `repo_subdirectory` optional, default `/`: schema adds it to prep `properties` only (`unevaluatedProperties: false` still rejects `root_directory`); `normalizeRepoSubdirectory` maps absent/`.`/`/` to `/`; covered by test at `deploy-core.test.ts:1887`.
2. `root_directory` removed from input contract, wire field kept: confirmed by grep and by `root_directory: config.worker.repo_subdirectory` at both trigger call sites (`deploy-core.ts:1465`, `:1481`), asserted by the bring-up test (`:1856`).
3. `build_command` contract unchanged: no diff to the parser or its description beyond context lines.
4. Subfolder semantics: `assetsDirectoryFor` derives `assets.directory` relative to `repo_subdirectory`, halts `INVALID_CONFIG` on escape; `wrangler.jsonc` writes anchor to `project_root` (the workspace artifact root = the subfolder), so config-relative resolution holds. `_schema_version` const `"3.0.0"` makes stale 2.0.0 configs fail `readProjectConfig`, forcing re-prep as planned.

## Findings

### Nits

- N1 — `project_root` variant descriptions still say "Repository root where wrangler.jsonc is written" / "Repository root containing wrangler.jsonc" (SKILL.md prep, bring_up, review_deploy, go_live). Under this feature `project_root` is the workspace artifact root, which for a subfolder deploy is the subfolder, not the repository root. The `path_class` and blueprint intake wording carry the correct meaning, so this is stale description text, not a contract break.
- N2 — `normalizeRepoSubdirectory` does not collapse interior `.` or `//` segments: `website//nested` or `a/./b` are stored and sent to Cloudflare verbatim. `assetsDirectoryFor` still resolves correctly via `path.posix.relative`, and all planned halt cases are covered, so this is a normalization polish gap only.

### Fixes

None.

## Verdict

`nits`

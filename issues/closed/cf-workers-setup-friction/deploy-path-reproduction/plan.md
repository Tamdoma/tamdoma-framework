# Plan: deploy-path-reproduction

## Decisions

- D1: Reproduce first at HEAD, no source change until a defect is observed. The reproduction is a real `run-prep.ts` invocation against a scratch consumer clone under `.temp/`, not a mock. No Cloudflare or GitHub credential is needed: `runPrep` (`deploy-core.ts:1079`) performs only local fs work plus the static `checkSitemapFinalizer`/`package.json` proof.
- D2: The reproduction handoff uses the documented repo-path forms from `invoke-contract.md:124` (marker-rooted `/.temp/...` and repo-relative `.temp/...`) for the local filesystem fields, with `repo_subdirectory: website` and `output_dir: website/dist`. `project_root` is the local build root `<clone>/website` per the `repo_subdirectory` commit (`48f25a37f`: "project_root stays the local build root").
- D3: Expected-correct result at HEAD: all `project_root`-anchored artifacts (`wrangler.jsonc`, `lens-review-worker.mjs`, `review-csp-contract.ts`) land inside the clone, and `assets.directory` in the emitted `wrangler.jsonc` is `dist` (relative to `repo_subdirectory`, via `assetsDirectoryFor` at `deploy-core.ts:287-297`). If this holds for both path forms, the leaf closes with the reproduction record and zero source diff.
- D4: If a defect reproduces, normalize once at the handoff read (`parseHandoff`, `deploy-core.ts:123`): a single pure function maps each local filesystem field to a repo-rooted absolute path before any fs call. Fields normalized: `handoffPath` argument, `inputs.project_root`, `inputs.project_config_path`, `inputs.registry_path`, `inputs.analytics_config_path`, `outputs.log_path`. Not normalized: `output_dir` (clone-relative descriptor consumed by `assetsDirectoryFor`), `repo_subdirectory` (repo-relative descriptor), `affected_files` (project-relative names joined to `project_root` downstream).
- D5: Normalization semantics reuse `resolveRepoPathField` from `.claude/skills/_shared/libraries/repo-paths` (marker-rooted `.spec`/`.claude`/`.temp` and repo-relative resolve against `repoRoot()`), plus one added rule: a native absolute local path (leading `/`, first segment neither a repo-root marker nor an existing repo-rooted directory) halts `INVALID_HANDOFF`. This keeps the handoff contract unchanged and matches `invoke-contract.md:124`.
- D6: Normalizing inside `parseHandoff` covers all four `require*Handoff` wrappers and `outputs.log_path` before `writeDone`/`writeFailure` use it, so a schema halt still writes `deploy-error.json` to the resolved log directory. One normalization site, no per-field scattering.
- D7: Tests pin the resolved paths for a `repo_subdirectory: website` handoff and the native-absolute rejection. Existing fixtures pass repo-relative `.temp/...` paths, which normalize to the same locations, so no fixture rework is needed.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `parseHandoff` (:123), `runPrep` (:1079), `assetsDirectoryFor` (:287), `normalizeRepoSubdirectory` (:275).
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts` — 5-line delegate; passes `process.argv[2]` raw.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField`, `REPO_ROOT_MARKERS`, `repoRoot`.
- `.claude/workflow/orchestrator/invoke-contract.md` — :124 documented path forms.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `fixturePaths` (:452), `writePrepFixtureHandoff` (:517), `materializeArtifactAuthorityProject` (:466), halt assertions via `rejects.toMatchObject`.
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/artifact-authority-project/` — minimal `astro.config.mjs` + `package.json` pair that passes `checkSitemapFinalizer`.
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` — the finalizer source copied beside the fixture config.
- `learnings/LESSONS.md` — fixture shims need `chmod 0o755`; `bun test` needs `./` prefix; leaf artifacts belong to the authoritative checkout's `issues/` tree.

## Interfaces needed

- `resolveRepoPathField(inputPath: string): string` — existing, imported from `../../../../skills/_shared/libraries/repo-paths` (verify the relative depth from `scripts/` matches the existing `../../_shared/libraries/atomic-write` import convention).
- New pure function in `deploy-core.ts`, e.g. `resolveDeployPathField(value: string): string` — returns the repo-rooted absolute path or halts `INVALID_HANDOFF` on a native absolute local path. Applied inside `parseHandoff` to the fields listed in D4.
- `checkSitemapFinalizer(projectPath)` — existing `createRequire` import; the scratch clone must carry the exact fixture pair.

## Ordered checklist

| # | File / action | Criterion |
|---|---------------|-----------|
| 1 | Build scratch consumer clone at `.temp/deploy-path-repro/consumer-clone/` with `website/` containing the artifact-authority fixture pair (`astro.config.mjs`, `package.json` with `"build": "astro build"`) and `sitemap-finalizer.cjs` copied from the dev-build-astro kit | `checkSitemapFinalizer` preconditions met; no credentials required |
| 2 | Write prep handoff JSON with `repo_subdirectory: website`, `output_dir: website/dist`, `project_root`/`project_config_path`/`outputs.log_path` in marker-rooted form (`/.temp/deploy-path-repro/...`) | Handoff passes `deploy-handoff.schema.json` |
| 3 | Run `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts /.temp/deploy-path-repro/prep-handoff.json` from the worktree root; record exit, error, and where artifacts landed | Reproduction record captures command, handoff, resolved `project_root`, `project_config_path`, `output_dir`, assets directory |
| 4 | Repeat step 3 with repo-relative field form (`.temp/deploy-path-repro/...`) | Same record fields captured |
| 5 | Branch: if both runs land artifacts inside the clone with `assets.directory === "dist"`, stop — write the reproduction record into the leaf report, no source diff | Done-criteria 1, 2 |
| 6 | If a defect reproduces: add `resolveDeployPathField` + apply in `parseHandoff` per D4–D6 | Single normalization site; `output_dir`, `repo_subdirectory`, `affected_files` untouched |
| 7 | Add tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: (a) prep handoff with `repo_subdirectory: website`, `output_dir: website/dist`, marker-rooted path fields → `wrangler.jsonc` at resolved `project_root`, `assets.directory === "dist"`, `project_config_path` written at resolved location; (b) native absolute `project_root` (e.g. `/etc/deploy-path-repro`) → rejects `INVALID_HANDOFF` | Done-criterion 3 |
| 8 | Re-run the step-3 reproduction command; confirm artifacts land inside the clone and `assets.directory === "dist"` | Defect closed at the same surface it was observed |
| 9 | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` then `bun run hooks:parity && bun run contracts:verify` | Exit 0; done-criterion 4 |

## Verification

- Reproduction record (done-criterion 1) must name verbatim: the command, the handoff JSON used, and the resolved values of `project_root`, `project_config_path`, `output_dir`, and the assets directory at HEAD — per the lesson that criteria naming items require them written verbatim in the report.
- Fix branch only: `bun test` on the skill test file green, both new tests present, and the reproduction command re-run clean.
- Both branches end with `bun run hooks:parity && bun run contracts:verify` exit 0.

## Implementation notes

- 2026-09-16 (check.fix round 1): D5's native-absolute detection compares `resolved === path.resolve(value)` on the raw input, not the normalized string — `resolveRepoPathField` passes the raw input to `operations.resolve`, so a quoted/backslashed absolute (`\"/etc/x\"`) must still compare equal to be rejected (review-A N1).
- 2026-09-16 (check.fix round 1): done-criterion 1 requires the handoff JSON and resolved values verbatim inside `report.md` itself; the `.temp/` reproduction record is gitignored and cannot carry the evidence (review-A F1).

## Open limitation

Normalization is scoped to this skill's deploy boundary. Other skills' scripts still receive raw handoff path fields, and `Skill`-tool argument resolution stays with the SKILL.md `cat` line; widening that is out of scope.

## Note for review

Brief cites `invoke-contract.md:124` as the contract for handoff path fields; that line literally governs the `Skill` tool argument (the handoff file path), not field values. The plan applies the same documented forms to the local filesystem fields, matching the brief's intent and the design's normalization boundary.

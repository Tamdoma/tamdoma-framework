# Implementation report: deploy-path-reproduction

## Outcome

Defect reproduced at HEAD, then fixed. Marker-rooted handoff paths (`/.temp/...`) hit the filesystem root: the handoff read threw `ENOENT` and prep writes threw `EACCES: mkdir '/.temp'` — the reported failure. Repo-relative fields worked only because cwd happened to be the repo root.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — added `resolveDeployPathField` (pure; reuses `resolveRepoPathField` + `normalizePath` from `_shared/libraries/repo-paths`, halts `INVALID_HANDOFF` when the resolver passes a native absolute path through untouched) and applied it inside `parseHandoff` to the `handoffPath` argument, `inputs.project_root`, `inputs.project_config_path`, `inputs.registry_path`, `inputs.analytics_config_path`, and `outputs.log_path`. `output_dir`, `repo_subdirectory`, `affected_files` untouched (clone-relative/project-relative descriptors). Handoff contract unchanged.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — added two tests (marker-rooted handoff + fields resolve correctly with `repo_subdirectory: website` / `output_dir: website/dist` → `assets.directory === "dist"`; native absolute `project_root` rejects `INVALID_HANDOFF`) and updated 12 existing expectations from relative to `path.resolve` absolute, since context/evidence paths are now normalized.

## Reproduction record

Full record with all stderrs: `.temp/deploy-path-repro/reproduction-record.md` (untracked, gitignored). Done-criterion 1 items verbatim below.

### Commands

- (a) `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts /.temp/deploy-path-repro/prep-handoff.json`
- (b) `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts .temp/deploy-path-repro/prep-handoff.json` (same marker-rooted-field handoff)
- (c) `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts .temp/deploy-path-repro/prep-handoff-rel.json`

### Handoff used (marker-rooted form; the rel variant differs only in the three path fields losing the leading `/`)

```json
{
  "$schema": "handoff-v1",
  "objective": "emit Workers deploy config",
  "inputs": {
    "deploy_action": "prep",
    "project_root": "/.temp/deploy-path-repro/consumer-clone/website",
    "project_config_path": "/.temp/deploy-path-repro/consumer-clone/.spec/workspaces/website/infrastructure/deploy.yaml",
    "workspace": "website",
    "account_label": "primary",
    "repo_owner": "tamdoma",
    "repo_name": "fixture-site",
    "repo_id": "987654",
    "worker_name": "fixture-site",
    "production_branch": "main",
    "compatibility_date": "2026-06-11",
    "build_command": "bun run build",
    "output_dir": "website/dist",
    "repo_subdirectory": "website",
    "workers_dev_url": "https://fixture-site.tamdoma.workers.dev/",
    "zone_id": "zone-1",
    "custom_domains": ["www.example.test", "example.test"],
    "canonical_host": "www.example.test",
    "dry_run": true
  },
  "outputs": {
    "log_path": "/.temp/deploy-path-repro/logs/prep.log"
  }
}
```

### Resolved values at HEAD (run c, the only run that emitted wrangler.jsonc)

- `project_root`: `.temp/deploy-path-repro/consumer-clone/website`
- `project_config_path`: `.temp/deploy-path-repro/consumer-clone/.spec/workspaces/website/infrastructure/deploy.yaml`
- `output_dir`: `website/dist` (persisted verbatim in `deploy.yaml worker.output_dir`)
- `assets.directory`: `dist` (relative to `repo_subdirectory` `website`, per `assetsDirectoryFor`)

HEAD results: (a) marker-rooted arg → `ENOENT` on `/.temp/.../prep-handoff.json`; (b) repo-relative arg + marker-rooted fields → `EACCES: mkdir '/.temp'`; (c) repo-relative arg + fields → exit 0, artifacts inside clone, `assets.directory = "dist"`.

Post-fix re-runs: (a) and (b) both exit 0, artifacts inside `.temp/deploy-path-repro/consumer-clone/`, `assets.directory = "dist"`.

## Commands run

- `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts /.temp/deploy-path-repro/prep-handoff.json` — red: ENOENT; green after fix: exit 0
- `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts .temp/deploy-path-repro/prep-handoff.json` (marker-rooted fields) — red: EACCES; green after fix: exit 0
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — 147 pass, 0 fail (log: `.temp/deploy-path-repro/full-test-after-fix.log`)
- `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac bun run hooks:parity && bun run contracts:verify` — exit 0 (only pre-existing test-audit-backlink-portfolio warnings)

## Commits

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`
- `b50774b0380cf562ad161aa2ce4b266f9aa38db8` — `fix(dev-cf-workers-deploy): normalize handoff repo-path fields at parseHandoff`
- `575483346083b17bf1ed4fac945979548be664ee` — `fix(dev-cf-workers-deploy): reject quoted native-absolute handoff paths` (check.fix round 1, review-A N1: compare `resolved === path.resolve(value)` on the raw input so a quoted absolute cannot bypass the halt; test extended with the quoted case, red-then-green)

## Repair round 1 (review-A)

- F1 (Fix): report now carries the verbatim handoff JSON and resolved values inline (Reproduction record section above); the `.temp/` record remains the full-stderr appendix.
- N1 (Nit): repaired in `575483346` — one-expression change plus quoted-absolute test case; full file 147 pass, `hooks:parity` + `contracts:verify` exit 0 post-repair.

## Worker returns folded in

- brief-1 (reproduction): 12 files under `.temp/deploy-path-repro/` only; three runs recorded; changed-tests exit 0; `git status` clean.
- brief-2 (fix): red-then-green evidence for both new tests (logs under `.temp/deploy-path-repro/`), full test file green, reproduction re-runs green, changed-tests exit 0.

## Known limitations

- Normalization is scoped to this skill's deploy boundary. Other skills' scripts still receive raw handoff path fields; `Skill`-tool argument resolution stays with the SKILL.md `cat` line.
- Native-absolute rejection preserves `resolveRepoPathField`'s rooted-artifact-dir semantics: `/website/...` resolves repo-rooted when `website/` exists at the repo root, matching the shared resolver.

## Unverified criteria

None. All four done-criteria verified: reproduction record (1), defect reproduced so fix branch taken (2→3: pinning test + negative test green), checks exit 0 (4).

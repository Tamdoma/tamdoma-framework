# Brief 2: normalize handoff repo-path fields at the deploy boundary

## 1. Goal

Fix the reproduced defect (plan D4–D7): marker-rooted handoff paths hit the filesystem root (`ENOENT` on the handoff read, `EACCES: mkdir '/.temp'` on prep writes). Normalize local filesystem path fields once where the handoff is read so every downstream fs call receives a repo-rooted absolute path. Handoff contract unchanged.

## 2. Acceptance criteria

1. `parseHandoff` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` resolves the `handoffPath` argument before reading, and returns a handoff whose local fs fields are repo-rooted absolute paths: `inputs.project_root`, `inputs.project_config_path`, `inputs.registry_path`, `inputs.analytics_config_path`, `outputs.log_path` (whichever are present for the action).
2. `inputs.output_dir`, `inputs.repo_subdirectory`, and `inputs.affected_files` are NOT rewritten — they are clone-relative/project-relative descriptors, not local fs paths.
3. A native absolute local path in a path field halts `INVALID_HANDOFF` (per `invoke-contract.md:124`: native absolute paths unsupported).
4. New tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: (a) prep handoff with `repo_subdirectory: website`, `output_dir: website/dist`, marker-rooted path fields and marker-rooted handoff argument → `wrangler.jsonc` written at resolved `project_root`, `assets.directory === "dist"`, `deploy.yaml` at resolved `project_config_path`; (b) native absolute `project_root` (e.g. `/etc/deploy-path-repro`) → rejects `INVALID_HANDOFF`.
5. Re-running the reproduction commands (a) and (b) from `.temp/deploy-path-repro/reproduction-record.md` exits 0 with artifacts inside the clone and `assets.directory === "dist"`.
6. `git status` shows only `deploy-core.ts` and `deploy-core.test.ts` modified; `.temp/` artifacts stay untracked.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `parseHandoff` (:123), `requirePrepHandoff` (:135), `runPrep` (:1079)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resolveRepoPathField` (:120), `normalizePath` (:73), `REPO_ROOT_MARKERS` (:97), `repoRoot` (:69)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `fixturePaths` (:452), `writePrepFixtureHandoff` (:517), `materializeArtifactAuthorityProject` (:466), existing `rejects.toMatchObject` halt assertions
- `.temp/deploy-path-repro/reproduction-record.md` — the observed failure and the two commands to re-run

## 4. Change list and needed interfaces

- `deploy-core.ts`: add one pure function `resolveDeployPathField(value: string): string` and apply it inside `parseHandoff` to `handoffPath` and the fields in criterion 1. Return a normalized handoff object (spread, do not mutate the parsed value).
- Reuse `resolveRepoPathField` for the marker-rooted/repo-relative resolution. Native-absolute detection: normalize with `normalizePath`, then reject when `path.isAbsolute(normalized)` and `resolved === path.resolve(normalized)` — i.e. the shared resolver passed it through untouched as a native absolute. This preserves `resolveRepoPathField`'s rooted-artifact-dir semantics exactly.
- Import path convention: existing imports use `../../_shared/libraries/atomic-write` from `scripts/`; the repo-paths library is at `.claude/skills/_shared/libraries/repo-paths` — match the existing convention (`../../_shared/libraries/repo-paths`).
- `deploy-core.test.ts`: add the two tests. For (a), build the fixture with `projectRoot` pointing at a `website/` subdir (`path.join(root, "project", "website")`), materialize the artifact-authority project there, write the handoff with marker-rooted fields (`"/" + fixturePath`), and invoke `runPrep("/" + fixture.prepHandoffPath)`.

## 5. Do-not, reasons and exceptions

- Do not change `deploy-handoff.schema.json`, `contracts.ts` types, SKILL.md, or any subroutine doc — the handoff contract is unchanged by design (locked decision).
- Do not normalize `output_dir`, `repo_subdirectory`, or `affected_files` — they are descriptors consumed relative to `repo_subdirectory`/`project_root`; rewriting them corrupts `assetsDirectoryFor`.
- Do not add normalization anywhere but `parseHandoff` — one site covers all four actions and `outputs.log_path` before `writeDone`/`writeFailure`.
- Do not weaken or delete existing tests; repo-relative fixture paths must keep passing unchanged.
- If `resolveRepoPathField`'s semantics cannot express criterion 3 without breaking the rooted-artifact-dir case, return a mismatch with evidence instead of inventing a second resolver.

Restated: contract and descriptors untouched, single normalization site, no test weakening; blocking surprises are mismatch returns.

## 6. Ordered steps

1. Write failing test (a) from criterion 4; run it, paste the red output (expected: ENOENT reading `/.temp/...` handoff or EACCES on mkdir).
2. Write failing test (b); run it, paste the red output (expected: currently passes through and writes to the absolute path or fails differently — record actual).
3. Implement `resolveDeployPathField` and wire it into `parseHandoff` per section 4.
4. Re-run both tests green; run the full test file `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (note the `./` prefix requirement).
5. Re-run reproduction commands (a) and (b) verbatim from the record; confirm exit 0, artifacts inside `.temp/deploy-path-repro/consumer-clone/`, `assets.directory === "dist"` (criterion 5).
6. Run the changed-tests command in section 7; confirm `git status` shows only the two source files (criterion 6).

Advisory size: 2 files, under 30 turns.

## 7. Commands

Changed-tests command: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`.

Targeted test: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.

## 8. Done-when, evidence and report

Done when criteria 1–6 hold: paste red-then-green test output, the two reproduction re-run outcomes, and the changed-tests result. Report the exact normalization semantics chosen for criterion 3.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

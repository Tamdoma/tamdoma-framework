# Brief 1: reproduce deploy path failure at HEAD

## 1. Goal

Reproduce the reported deploy-path failure at HEAD before any source change (plan D1–D3). Produce the reproduction record; make zero source edits.

## 2. Acceptance criteria

1. A scratch consumer clone exists at `.temp/deploy-path-repro/consumer-clone/` with `website/` containing `astro.config.mjs` and `package.json` copied from `.claude/skills/dev-cf-workers-deploy/test/fixtures/artifact-authority-project/`, plus `sitemap-finalizer.cjs` copied from `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` into `website/`.
2. A prep handoff JSON exists with `deploy_action: prep`, `repo_subdirectory: website`, `output_dir: website/dist`, `build_command: "bun run build"`, `dry_run: true`, all other required prep fields populated (workspace `website`, any plausible account_label/repo_owner/repo_name/repo_id/worker_name/production_branch/compatibility_date/workers_dev_url/zone_id/custom_domains/canonical_host), and local filesystem fields in marker-rooted form: `project_root: "/.temp/deploy-path-repro/consumer-clone/website"`, `project_config_path: "/.temp/deploy-path-repro/consumer-clone/.spec/workspaces/website/infrastructure/deploy.yaml"`, `outputs.log_path: "/.temp/deploy-path-repro/logs/prep.log"`.
3. Three runs of `bun .claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts <arg>` from the worktree root are recorded: (a) marker-rooted arg `/.temp/deploy-path-repro/prep-handoff.json` against the marker-rooted handoff; (b) repo-relative arg `.temp/deploy-path-repro/prep-handoff.json` against the same marker-rooted-field handoff; (c) repo-relative arg against a second handoff identical except all local fs fields repo-relative (`.temp/deploy-path-repro/...`).
4. A reproduction record at `.temp/deploy-path-repro/reproduction-record.md` names verbatim: each command, each handoff JSON (full content), exit status, error output, where each prep artifact landed (`wrangler.jsonc`, `lens-review-worker.mjs`, `review-csp-contract.ts`, `deploy.yaml`), and the resolved values of `project_root`, `project_config_path`, `output_dir`, and `assets.directory` from any emitted `wrangler.jsonc` at HEAD.
5. No file outside `.temp/` is created or modified; `git status` stays clean.

## 3. Read-first

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts` (5-line delegate, passes argv raw)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `parseHandoff` (:123), `runPrep` (:1079), `assetsDirectoryFor` (:287)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `writePrepFixtureHandoff` (:517) is the handoff shape to copy
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — required prep fields
- `.claude/workflow/orchestrator/invoke-contract.md` :124 — documented path forms

## 4. Change list and needed interfaces

No source changes. Create only files under `.temp/deploy-path-repro/`. The handoff must satisfy `deploy-handoff.schema.json` prep branch (required keys listed there; `unevaluatedProperties: false`, so no extra keys).

## 5. Do-not, reasons and exceptions

- Do not edit any file outside `.temp/` — this unit is observation only; a fix without a recorded reproduction targets stale code.
- Do not set or print Cloudflare/GitHub credentials — prep performs only local fs work; none are needed.
- Do not mock or stub `runPrep` — the reproduction must be a real invocation (design binding).
- If the handoff schema rejects the documented shape or the fixture cannot satisfy `checkSitemapFinalizer`, return a mismatch with the error output instead of improvising a different setup.

Restated: observation only, real invocation, no credentials; any blocking surprise is a mismatch return, not a scope change.

## 6. Ordered steps

1. Create the scratch clone per criterion 1 (criterion 1).
2. Write the marker-rooted handoff per criterion 2 (criterion 2).
3. Run (a): marker-rooted arg + marker-rooted fields. Record exit status and stderr (criterion 3a).
4. Run (b): repo-relative arg + same handoff. Record exit status, stderr, and any artifact paths created — this isolates field handling from argument handling and is the run expected to show the reported EACCES (criterion 3b).
5. Write the repo-relative-fields handoff; run (c). Record exit status, artifact locations, and `assets.directory` from the emitted `wrangler.jsonc` (criterion 3c).
6. Write `.temp/deploy-path-repro/reproduction-record.md` per criterion 4.
7. Run the changed-tests command in section 7 and confirm `git status` clean (criterion 5).

Advisory size: ~5 files under `.temp/`, under 25 turns.

## 7. Commands

Changed-tests command: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`.

Primary evidence is the three `run-prep.ts` invocations in section 6.

## 8. Done-when, evidence and report

Done when the reproduction record exists with every field in criterion 4 and `git status` is clean. Paste the three run outcomes (exit status + first error line each) and the record path in your return.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

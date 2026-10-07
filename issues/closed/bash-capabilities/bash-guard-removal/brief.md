# Brief: bash-guard-removal

## What
Remove every framework Bash PreToolUse block. The `settings.json:122` Bash matcher, `pretool/pretool-bash-astro-init.ts`, `validation/classify-spec-bash-mutation.ts`, and the engine rules `variant-builder-no-browser` and `integration-write-non-canonical` all go. The Bash branches in `browser-path-policy.ts` and `business-write-gate.ts` also go. A non-blocking Bash PreToolUse observer refreshes the session lease. Tests, fixtures and docs are trimmed to match, and `checksums.json` is regenerated. The `dev-lens-connector` steps keep staging in the deliverable folder and run review-state writes as inline code.

Outcome: the framework's prescribed commands run with no framework Bash block. These are blepsis evidence into a `.spec` run directory, `bun run integration lens ...` upload/pull/resolve, review-state writes, staging cleanup, `sed`/`paste` and inline read scripts. Write/Edit/Skill/Read hooks and the `settings.json` Bash permission denials (`:26-56`) behave as before.

## Why
- #137: the `spec-bash-write` guard blocks the blepsis connector entry point, so impeccable audits cannot save evidence and never advance.
- #146: it blocks the Lens publish upload and the pull/resolve steps.
- #147: it blocks read-only inspection commands and names the wrong hook.
- #133: the 36-spawn `write-lane-reachability` test spawns the Bash adapter, takes longer than Bun's 5 s budget on consumer hosts, and reports the timeout as a policy miss.

The operator ruled that current models do not need terminal command guards.

## Done-criteria
1. A Claude Code PreToolUse Bash payload sent to every hook the shipped `settings.json` registers for Bash exits 0 with no block decision. The payloads cover each prescribed command form (`blepsis screenshot <target> <.spec run dir>/shot.png` and `blepsis html <target> > <.spec run dir>/page.html` in blepsis 0.1.0's positional form (B), `bun run integration lens upload --dir <deliverable>/_lens-publish/round-001/`, `sed -i` on a deliverable, a `paste`/`grep` pipeline, an inline `bun -e` review-state write). Proven by the leaf's own hook tests in `bun run hooks:selftest`.
2. The lease observer refreshes the lease the calling session owns and leaves another session's lease unchanged. Malformed stdin and a refresh failure both exit 0 with no block. Proven by its own tests in `bun run hooks:selftest`.
3. Nothing in the repo references the removed hook files, the classifier or the two engine rule IDs (`git grep` over `.claude/` and `package.json` is empty outside `LESSONS` history lines). With `checksums.json` regenerated, `bun run hooks:parity` and `bun run contracts:verify` exit 0.
4. Write/Edit/Skill/Read hook behavior is unchanged:
   - a `.spec` Write outside any lane is still refused
   - a business-data Write still passes through the business write gate's real-path checks
   - a Skill or Agent call that breaks the browser path policy is still refused

   Proven by the leaf's own hook tests in `bun run hooks:selftest`.
5. `bun run hooks:selftest` spawns no Bash adapter. No per-test timeout was raised, and no Bash classifier is kept for any test (the #133 slow case is gone with the code it tested).
6. One real headless Claude Code session uses the leaf's shipped `settings.json` (B).
   - Launch (B): `launchSkillSession` with `skipPermissions: false`, giving `claude -p --output-format json --model <m> --effort low "<prompt>" --allowedTools Skill` with no `--dangerously-skip-permissions`. The cwd is the trusted consumer `.temp/proof-34b/consumer`, rebuilt from the leaf commit with a disposable workspace. Any skill child runs on Sonnet 5.5, because a Haiku 4.5 child fails `checkChildTier` with effort-missing. This is the launch mode proven on Claude Code 2.1.292 in the 2.1.292 launcher proof (verifier-boundaries chart).
   - blepsis writes a screenshot into a `.spec` run directory.
   - `sed -i` edits a deliverable.
   - A Lens publish round runs against the retained Lens Upload Verification project (operator decision 2026-10-07) (A,B):
     1. A reuse-only partner lookup (`GET /v1/projects`) finds the project whose id equals `LENS_PROJECT_ID_PROD` (012e1556-e25e-45c8-8630-233b30214988) (A,B). No match stops the run with a named error. It never runs `ensure-project` and never sends `POST /v1/projects` (B).
     2. `GET /v1/projects/{id}/mockups` lists no path before upload. Any listed path stops the run, because upload mirrors and prunes the whole project root (`integrations/lens/commands/upload.ts:64-75`) (B).
     3. Staging at `<deliverable_dir>/_lens-publish/round-001/`, then upload with the framework `.env` values of `LENS_PROJECT_ID_PROD` and `LENS_PROJECT_API_KEY_PROD` (A,B).
     4. Every path in the upload result's `written` list is recorded before any cleanup (B).
     5. The `GET .../mockups` read-back shows no local review metadata, and each written path's served URL returns its bytes.
   - The staged set is removed while round evidence and durable state stay.
   - Cleanup runs on success and on failure. It sends `DELETE /v1/projects/{id}/mockups?path=<exact path>` once per recorded path, because Lens deletes one exact path per call (lens `workers/api/src/handlers/mockups.ts:173-186`). An authenticated `GET .../mockups` then lists none of them, and each served URL returns 404 (B).
   - No Bash call is blocked by a framework hook.
   - The report records the capture command, framework commit, Claude Code version, Lens response statuses, the recorded path list and the cleanup read-back (B).

   This is the live run that no smaller test proves: the shipped settings plus the real harness let the prescribed operations finish end to end.

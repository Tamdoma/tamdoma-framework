# Brief 5: done-criterion 6 live headless proof

## 1. Goal

Prove the leaf's shipped `settings.json` lets the prescribed Bash operations run in one real headless Claude Code session: blepsis evidence into a `.spec` run directory, `sed -i` on a deliverable, one Lens publish round on the retained Lens Upload Verification project with read-back and per-path cleanup. Plan decisions D13-D16. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-guard-removal-u5` (you are in it; it is the leaf commit). The consumer you rebuild lives at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` (main checkout, not a worktree).

## 2. Numbered acceptance criteria

1. One `launchSkillSession` call with `skipPermissions: false` launches `claude -p --output-format json --model claude-sonnet-5-5 --effort low "<prompt>" --allowedTools Skill` (parent model may be haiku; the forked skill child must carry `claude-sonnet-5-5`) with cwd = `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt from the leaf commit. Record the argv in the report.
2. The session exits 0. Inside it, the disposable skill `.claude/skills/proof-bash-removal/SKILL.md` (`context: fork`, `argument-kind: positional`, `allowed-tools: [Bash, Read, Write]`, `model: claude-sonnet-5-5`, `effort: low`) runs the full Bash sequence below; no Bash call is blocked by a framework hook.
3. blepsis writes a real screenshot into `.spec/runs/proof-<date>/shot.png` and `blepsis html <target> > .spec/runs/proof-<date>/page.html` succeeds inside that session. Use the default runtime (`~/.blepsis/runtime` exists on this host); do NOT set `BLEPSIS_RUNTIME_DIR` to a long/uncreated path (P1 record: absent isolated dir → `legacy-runtime-unmigrated`, long path → `daemon_start_failed`).
4. `sed -i` edits a deliverable file inside `.spec/`.
5. Lens round, exactly this order:
   a. Partner `GET /v1/projects` via `integrations/lens/shared.ts` helpers as inline `bun -e` code, matched by id against `LENS_PROJECT_ID_PROD`. No match → stop with a named error. Never `ensure-project`, never `POST /v1/projects`.
   b. `GET /v1/projects/{id}/mockups` must list zero paths before upload; any listed path stops the run (upload mirrors and prunes the project root — `integrations/lens/commands/upload.ts:64-75`).
   c. Stage at `<deliverable_dir>/_lens-publish/round-001/` then `bun run integration lens upload --dir <staged> --agent-acknowledged-write true`.
   d. Record every path in the upload result's `written` list before any cleanup.
   e. `GET …/mockups` read-back shows the staged set with no local review metadata; each written path's served URL returns its bytes.
6. `rm -rf` removes only the staged `_lens-publish/round-001/`; run evidence under `.spec/runs/` and any review-state files stay.
7. Cleanup runs on success and on failure: `DELETE /v1/projects/{id}/mockups?path=<exact path>` once per recorded written path (Lens deletes one exact path per call), then an authenticated `GET …/mockups` lists none of them and each served URL returns 404.
8. Report written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/bash-capabilities/bash-guard-removal/proofs/dc6-headless-session.md` recording: the capture/launch command, leaf commit SHA, Claude Code version, Lens response statuses, the recorded written-path list, and the cleanup read-back. No env values anywhere.
9. Post-run cleanup: remove the disposable skill dir, the consumer's `.temp/hook-capture/`, and `scratchpad/bash-guard-removal/`; read back absence. The rebuilt consumer may stay (it is the proof environment).

## 3. Read-first list

- `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch`, `launchSkillSession`, `buildArgv` (:106-117), env inheritance in `runSession`.
- `issues/chart/verifier-boundaries/slots/launcher-proof-2.1.292.md` — the proven launch shape and the Sonnet-5.5 child requirement.
- `integrations/lens/shared.ts` — `lensProjectRoute`, `lensRequestJson`, `lensProvisioningRequestJson`, `exchangeLensPartnerSession` for the inline lookup/list/delete; check the exact signatures before writing `bun -e` code.
- `integrations/lens/commands/upload.ts` (:64-75 mirror/prune; stdout JSON `written: [{path,bytes}]`).
- `integrations/lens/config.yaml` — profile `prod`, env names `LENS_PROJECT_API_KEY_PROD`/`LENS_PARTNER_API_KEY_PROD`/`LENS_PROJECT_ID_PROD`.
- `readiness.yaml` grants (in the leaf folder) — the partner key is read-only (GET /v1/projects, `bun run integration lens partner`); the project key does upload/list/delete on the one retained project only.
- `ponytail.md` in the implement-issue skill folder (read it).

## 4. Change list and needed interfaces

- Rebuild the consumer: `rm -rf` then recreate `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` from the leaf commit (e.g. `git archive <commit> | tar -x -C <consumer>` or a fresh `git worktree`/clone export — pick the simplest that yields the leaf's tree, NOT the live checkout), `bun install` inside it, and write the disposable skill under its `.claude/skills/proof-bash-removal/`.
- Driver script at `scratchpad/bash-guard-removal/run.ts` in YOUR worktree (not committed to the leaf if scratchpad is gitignored — check `.gitignore`; if it would land on the branch, keep it uncommitted and note it) that calls `launchSkillSession` with `skipPermissions: false`, `consumer` pointing at the rebuilt dir, and a positional prompt invoking the skill. Run it as `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env scratchpad/bash-guard-removal/run.ts` from the worktree root so the three `LENS_*_PROD` names reach the session's env; never print the values.
- The skill body contains the whole ordered procedure (criteria 3-7) as explicit Bash steps with `set -e`-style stops on the two hard stops (project-id match, empty mockup list). Pass the run directory and deliverable dir as positional args or fixed paths inside the skill.
- The upload stdout JSON `written[].path` list is the cleanup path-of-record — the skill must persist it to a file (e.g. `.spec/runs/proof-<date>/lens-written.json`) before cleanup so failure-cleanup can read it.
- Frame the session prompt so the child runs cleanup steps even when an earlier step fails: instruct it to always run the delete loop for every path in the written-path file and the absence read-back, then report.

Interfaces: `launchSkillSession(launch: { consumer: string; prompt: string; model: string; effort: string; skipPermissions?: boolean })`. `claude` binary is on PATH. Claude Code version ≥ 2.1.292 launch shape is proven; record the actual version from the run (`claude --version`).

## 5. Do-not, reasons and exceptions

- Never open, print, append, or write `.env`/`.env.*` — values flow only through `bun --env-file` into process env. A missing `LENS_*_PROD` name at run time is a human blocker: record it and return a mismatch/limits section, do not invent or fetch values.
- Never run `ensure-project`, `POST /v1/projects`, `mint-key`, `rotate-key`, or touch any Lens project other than the one whose id equals `LENS_PROJECT_ID_PROD` — outside the grant, operator-only.
- Stop before upload if the pre-upload mockup list is non-empty — upload prunes the whole project root; that is a named blocker, not a retry.
- Never delete a path the run did not record in `lens-written.json`.
- Do not modify the leaf's source/tests in this unit; this is the live proof only. A needed code change is a mismatch report.
- The disposable proof skill lives only in the consumer rebuild, never committed to the leaf branch.

Restated: env values stay sealed, the Lens grant bounds are hard stops, and this unit proves — it does not fix — the removal.

## 6. Ordered steps

1. `git log -1` the leaf HEAD; rebuild the consumer from it; `bun install` inside the consumer; write the proof SKILL.md; record `claude --version` (criterion 1 prep).
2. Pre-flight: `bun run integration lens partner` and `bun run integration lens project` from the worktree via `bun --env-file` wrappers must both return ok before the session (grant: read-only partner calls + project identity check).
3. Write the driver; run the session (criterion 1-2). Capture `SessionRecord` (session_id, dispatches, child transcript path) to the proofs dir.
4. Verify criteria 3-6 from the run evidence (files on disk, session transcript, hook-capture dir).
5. Verify criterion 7 read-backs; write the report (criterion 8); run post-run cleanup (criterion 9).

Advisory size: ~3 new files (driver, skill, report) + rebuild, under 60 turns. The session itself may take minutes; wait on its exit, never on a quiet log.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062` — this unit adds no repo code, so failures here are report-only. The real command is the driver run in step 3.

## 8. Done-when, evidence and report

Done when criteria 1-9 pass, with the proof report at the leaf path and pasted command outputs (statuses only, never env values). Commit only if a file legitimately belongs on the branch (e.g. nothing should — the report lives in the leaf folder in the registered checkout, not the worktree branch). If nothing is committed, say so.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

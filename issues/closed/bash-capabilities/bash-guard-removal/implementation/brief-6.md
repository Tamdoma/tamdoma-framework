# Brief 6: DC6 live proof rerun on repair head c1ce433ad

## 1. Goal

Re-run done-criterion 6's live headless session on the new leaf head `c1ce433ad` (B's check.repair commit, test-only). Plan D13-D16 and brief-5 apply unchanged; this brief supersedes brief-5's commit reference. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/bash-guard-removal-u6` (you are in it, detached at `c1ce433ad`, node_modules installed).

## 2. Numbered acceptance criteria

Same as brief-5 criteria 1-9, with these deltas:

1. Consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` rebuilt via `git archive c1ce433ad | tar -x` from this worktree (or equivalent yielding exactly `c1ce433ad`'s tree), `bun install`, disposable `proof-bash-removal` skill. Leaf fidelity asserted at launch AND at exit (`cmp` settings.json, `pretool-bash-lease.ts` present, `pretool-bash-astro-init.ts` absent).
2. The prior run's recipe is proven — reuse the same shapes: `launchSkillSession` + `skipPermissions: false`, prompt `Invoke the Skill tool with skill "proof-bash-removal" and no args.`, isolated blepsis runtime at a pre-created short path with `/proc/self/cwd` pins (`BLEPSIS_RUNTIME_DIR=/proc/self/cwd/rt`, `CDP_PROFILE_DIR=…/rt/browser-profile`, `CDP_PORT_FILE=…/rt/DevToolsActivePort`), env via `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env <driver>`.
3. Lens round identical: partner `GET /v1/projects` id-match → empty `GET …/mockups` gate → stage `<run>/deliverable/_lens-publish/round-001/` → `bun run integration lens upload --dir … --agent-acknowledged-write true` → record `written[]` paths to a file before cleanup → list + served-URL read-back (strip the one injected widget script for `.html` equality) → `rm -rf` staged set only → `DELETE ?path=<exact>` per recorded path → list-empty + 404 read-back. All inside the session's Bash calls.
4. Update `proofs/dc6-headless-session.md` (or write `proofs/dc6-headless-session-rerun.md` and update the original's header to point at it — prefer a new rerun file plus a one-line pointer) with new session id, commit `c1ce433ad`, statuses, path list, cleanup read-back; copy the new `SessionRecord` and post-run evidence into `proofs/`.
5. Post-run: remove the disposable skill, `.temp/hook-capture/`, `scratchpad/` driver from the worktree; leave the rebuilt consumer.

## 3. Read-first list

- `implementation/brief-5.md` (same leaf folder) — the original brief; its sections 2-8 apply except where this brief overrides.
- `proofs/dc6-headless-session.md` and `proofs/run-evidence-post/` — the accepted prior run; copy its working shapes (driver, skill, evidence layout).
- `issues/chart/verifier-boundaries/slots/launcher-proof-2.1.292.md` — launch shape + Sonnet 5.5 child requirement.
- `integrations/lens/{shared.ts,commands/upload.ts,config.yaml}` and `readiness.yaml` grants.

## 4. Change list and needed interfaces

Only leaf-folder artifacts (`proofs/` in the registered checkout `/home/ivan/Work/infra/tamdoma/framework/issues/open/bash-capabilities/bash-guard-removal/`) plus the consumer rebuild and uncommitted scratch. Nothing commits to this branch.

## 5. Do-not, reasons and exceptions

- Same hard stops as brief-5: never `.env` reads/writes, never `ensure-project`/`POST /v1/projects`/other projects, stop before upload on a non-empty list, delete only recorded paths.
- Do not rerun on a different commit or accept a contaminated run — if the consumer flips mid-session, discard and retry (up to 3).
- Do not edit leaf source or tests — this unit is the live proof only; a defect found is a named blocker, not a fix.

Restated: identical bounds to the accepted run, different commit.

## 6. Ordered steps

1. Pre-flight `bun run integration lens partner` and `project` via `bun --env-file` — both ok before launching.
2. Rebuild consumer from `c1ce433ad`, install, write the disposable skill, recreate the driver under `scratchpad/`.
3. Launch; wait on exit. Verify criteria and leaf fidelity.
4. Write/update proof report + evidence under the leaf `proofs/` dir.
5. Post-run cleanup (skill dir, hook-capture, scratchpad driver).

Advisory size: ~4 files, under 60 turns.

## 7. Commands

`bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env scratchpad/bash-guard-removal/run.ts` for the live run; `bun run integration lens partner|project` for pre-flight. The configured checks command is not applicable here (no repo code changes).

## 8. Done-when, evidence and report

Done when the rerun's criteria all pass with the proof artifacts updated. Return the report with the new session id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

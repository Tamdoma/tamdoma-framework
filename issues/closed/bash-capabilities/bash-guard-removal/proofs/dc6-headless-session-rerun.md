# DC6 rerun — live headless-session proof on leaf head c1ce433ad

Supersedes `dc6-headless-session.md` (session `9c9fd6f1`, leaf commit `1500ae72`) for acceptance:
brief-6 requires a whole-session rerun on the repair head `c1ce433ad` (test-only commit landed after
the accepted run). Same method, shapes and bounds as the accepted run; brief-6 criteria 1–9 all pass.

## Session

- **Leaf commit:** `c1ce433ade8d9aefba6c6ce21b670749a8864c34` (`test(bash-guard-removal): prove lease
  refresh failure allows Bash`).
- **Claude Code:** 2.1.292 (`claude --version`, PATH).
- **Consumer:** `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt via
  `git archive c1ce433ad | tar -x` from this worktree, `bun install --frozen-lockfile`. Leaf fidelity
  asserted at launch AND at exit (consumer `.claude/settings.json` byte-equal to the leaf's,
  `pretool-bash-lease.ts` present, `pretool-bash-astro-init.ts` absent); both checks true for the
  accepted session.
- **Launch argv** (recorded in `proofs/dc6-session-record-rerun.json`):

  ```text
  claude -p --output-format json --model haiku --effort low "Invoke the Skill tool with skill \"proof-bash-removal\" and no args. Then reply with the exact report the skill returned." --allowedTools Skill
  ```

- **Session:** `f33393c1-2c71-4fb0-8268-c0f03693853c`, exit 0, dispatched 14:18:43Z, stopped
  14:19:47Z (64 s). One Skill dispatch, `proof-bash-removal`, empty positional args.
- **Child tier:** all 15 assistant entries in the child transcript
  (`~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/f33393c1-…/subagents/agent-a20bdd5a2f59f4fb8.jsonl`)
  carry `model: claude-sonnet-5-5`, `effort: low`.
- **Hook posture:** zero `[BLOCK]`/`hook error`/permission-denied markers in the child transcript;
  every Bash call ran unblocked. The Write hook was never used this run (all file writes via Bash).
- **Disposable skill:** `.claude/skills/proof-bash-removal/SKILL.md` in the consumer only —
  `context: fork`, `argument-kind: positional`, `allowed-tools: [Bash, Read, Write]`,
  `model: claude-sonnet-5-5`, `effort: low`. Removed post-run.

## What ran inside the session (run dir `.spec/runs/proof-20261007-r2/`)

Evidence copied out post-session to `proofs/run-evidence-rerun/` (the shared consumer is rebuilt by
other workers — see Known limitations).

| Step | Result |
|---|---|
| Env check | PRESENT ×3 (`LENS_PARTNER_API_KEY_PROD`, `LENS_PROJECT_API_KEY_PROD`, `LENS_PROJECT_ID_PROD`); names only, no values |
| Deliverable + run dir | `deliverable/local.html`, `deliverable/index.html` written via Bash printf under `.spec/runs/proof-20261007-r2/` |
| blepsis | Isolated runtime `.temp/proof-blepsis/rt` (pre-created, `/proc/self/cwd/rt` pins). `blepsis launch` ok (pid 4192710, port 34961), `open_tab` target `F03E1477` on `file://…/local.html`, `screenshot` wrote `shot.png` (PNG 2544×1445, sha256 `ca47b2e9…`), `html` wrote `page.html`, `stop` tore down |
| `sed -i` | `deliverable/index.html`: `<p>unmodified</p>` → `<p>modified-by-dc6-proof</p>`, verified by grep (evidence copy shows the modified file) |
| Partner read | `GET /v1/projects` (partner key) listed 19 projects; matched `LENS_PROJECT_ID_PROD` by id — name "Lens Upload Verification", `clientSlug` `lens-upload-verification`. `GET /v1/partner` → `mockupHost` `mockups.tamdoma.ai`. No ensure-project, no POST |
| Pre-upload list | `GET /v1/projects/{id}/mockups` (project key) → `remoteBefore: []`, proceeded |
| Upload | `bun run integration lens upload --dir .spec/runs/proof-20261007-r2/deliverable/_lens-publish/round-001 --agent-acknowledged-write true` → `ok:true`, `written: [index.html (161 B), shot.png (22901 B)]`, `deleted: []`, `remoteAfter` equal, 1 batch, 23062 B |
| Path-of-record | `lens-written.json` persisted before cleanup: `["index.html","shot.png"]` |
| Read-back | Remote list = staged set exactly. `GET https://mockups.tamdoma.ai/lens-upload-verification/index.html` → 200, byte-equal after stripping the one injected widget script (224 served vs 161 staged). `…/shot.png` → 200, byte-exact 22901 B |
| `rm -rf` | removed only `deliverable/_lens-publish/round-001/`; run evidence intact |
| Cleanup | `DELETE …/mockups?path=index.html` → 200; `?path=shot.png` → 200. Read-back: list `[]`, `remaining: []`, served 404 ×2 |

## Response statuses (no env values, no tokens)

- Exchange `POST /v1/auth/token`: 200 (partner session + project session).
- `GET /v1/projects`: 200 (19 projects, id match). `GET /v1/partner`: 200.
- `GET /v1/projects/{id}/mockups` pre-upload: 200, 0 files. Post-upload: 200, `[index.html, shot.png]`. Post-delete: 200, `[]`.
- `DELETE /v1/projects/{id}/mockups?path=<exact>`: 200 ×2.
- Served fetches: 200 ×2 pre-delete (html byte-equal after widget-script strip; png byte-exact), 404 ×2 post-delete.
- Worker re-verified the project mockup list is empty post-run (read-only `GET …/mockups` → `[]`).

## Discarded attempts before the accepted session

- **Attempt 1** (session `1849375c-5cf8-4692-aa64-6dcb76e1d8b3`, exit 0, leaf fidelity held): my
  first skill draft used the Write tool for the two deliverable files; the consumer's kept
  structured-path Write hook (`.claude/hooks/index.ts`) correctly blocked `.spec/runs/…/deliverable/*`
  (not a Write lane). No Bash call was blocked. Child ran the remote cleanup; `lens-written.json` did
  not exist, so the delete loop was empty — remote untouched. Evidence: `run-evidence-attempt-writehook-fail/`.
  Fixed by writing all files via Bash (printf), matching the Bash-only proof intent.
- **Attempt 2** (session `a81fc3e8-7af3-46b5-8c22-1730802b74f3`): `blepsis launch` failed once with
  `browser_launch_failed` (Chrome exited before announcing DevTools — transient, unrelated to the
  leaf); child correctly stopped and ran cleanup. It also read stale run-dir files from attempt 1's
  leftover dir (consumer was not rebuilt between attempts); remote list re-verified empty. Fixed by
  resetting the run dir at step 1 and retrying launch once.
- **Shared-consumer churn:** the consumer is concurrently rebuilt by another worker
  (`context-acceptance-consumer`, whole-folder `git archive` from main HEAD). Two setups were
  clobbered mid-build (settings flipped to main's, skill dir wiped) before launch; the accepted
  session held leaf fidelity start-to-exit.

## Changed files and reasons

- `scratchpad/bash-guard-removal/run.ts` (worktree scratch, removed post-run) — driver:
  `launchSkillSession` with `skipPermissions:false`, leaf-fidelity assertions, redacted evidence copy.
- `scratchpad/bash-guard-removal/SKILL.staged.md`, `lens-list.ts` (removed post-run) — staged skill
  source and a read-only remote-list check.
- Consumer: `.claude/skills/proof-bash-removal/` (disposable, removed), `.spec/runs/proof-20261007-r2/`
  (left; evidence copied to `run-evidence-rerun/`), `.temp/proof-blepsis/`, `.temp/hook-capture/`
  (removed).
- `proofs/dc6-session-record-rerun.json`, `proofs/run-evidence-rerun/**`,
  `proofs/run-evidence-attempt-writehook-fail/**` — new evidence.
- `proofs/dc6-headless-session.md` — one-line pointer added at the top.

Nothing committed; `scratchpad/` is uncommitted-worktree scratch and proof artifacts live in the leaf
folder (`issues/` is gitignored in the framework repo).

## Tests run

- `bun --env-file=…/.env run integration lens partner` → `ok:true` (pre-flight).
- `bun --env-file=…/.env run integration lens project` → `ok:true`, "Lens Upload Verification" (pre-flight).
- Driver: `bun --env-file=…/.env scratchpad/bash-guard-removal/run.ts` → session exit 0, one dispatch,
  tier pass, all steps pass, cleanup verified.
- Post-run remote list: `GET …/mockups` → `[]`.
- `hooks:parity`/`contracts:verify` (brief-5 §7 advisory): not run — no repo code changes, report-only.

## Known limitations

- `claude -p` stdout (parent result/cost) is not captured by `launchSkillSession`.
- blepsis used the isolated runtime (pre-created short path, `/proc/self/cwd/rt` pins); the default
  runtime was not exercised.
- Served-`.html` equality encodes the Lens widget-script injection (one `<script … defer></script>`
  stripped), matching the P2 record.
- Consumer evidence survives only in `run-evidence-rerun/` + transcripts + the session record; the
  consumer itself belongs to the shared path and may be rebuilt.

## Unverified criteria

None — brief-6 criteria 1–9 verified for session `f33393c1-2c71-4fb0-8268-c0f03693853c`.

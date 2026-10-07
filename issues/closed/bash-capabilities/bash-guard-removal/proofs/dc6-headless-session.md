# DC6 — live headless-session proof (bash-guard-removal leaf)

> Superseded for acceptance by `dc6-headless-session-rerun.md` (session `f33393c1-2c71-4fb0-8268-c0f03693853c`, leaf commit `c1ce433ad`, rerun per brief-6 after a test-only repair commit). This file records the accepted run on `1500ae72`.

Proves the leaf's shipped `settings.json` lets the prescribed Bash operations run unblocked in one
real `claude -p` session (plan D13–D16, brief-5). One launchSkillSession call, `skipPermissions:
false`, against a consumer rebuilt from the leaf commit.

## Session

- **Leaf commit:** `1500ae723ba2cc996681e4eeed0738decaa0fb99` (`chore(bash-guard-removal): regenerate hook checksums after Bash guard removal`).
- **Claude Code:** 2.1.292 (`claude --version`, recorded from PATH).
- **Consumer:** `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, rebuilt via
  `git archive HEAD | tar -x` from the leaf worktree, `bun install --frozen-lockfile`. Leaf fidelity
  was asserted at launch and at exit (consumer `.claude/settings.json` byte-equal to the leaf's,
  `pretool-bash-lease.ts` present, `pretool-bash-astro-init.ts` absent); both checks returned true
  for the accepted run.
- **Launch argv** (recorded in `proofs/dc6-session-record.json`):

  ```text
  claude -p --output-format json --model haiku --effort low "Invoke the Skill tool with skill \"proof-bash-removal\" and no args. Then reply with the exact report the skill returned." --allowedTools Skill
  ```

- **Session:** `9c9fd6f1-aba5-4a67-abfe-1035138a4464`, exit 0, dispatched 12:24:42Z, stopped
  12:25:41Z (59 s). One Skill dispatch, `proof-bash-removal`, empty positional args.
- **Child tier:** every assistant entry in the child transcript
  (`~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/9c9fd6f1-…/subagents/agent-ae4c623a40371cd6d.jsonl`)
  carries `model: claude-sonnet-5-5`, `effort: low` — 12 assistant entries, no mismatch.
- **Hook posture:** zero `[BLOCK]`/`hook error` tool results in the child transcript; the leaf's
  Bash PreToolUse hook is `pretool-bash-lease.ts` (lease refresh only, always allows) and
  `permissions.allow` includes bare `"Bash"`.
- **Disposable skill:** `.claude/skills/proof-bash-removal/SKILL.md` in the consumer only —
  `context: fork`, `argument-kind: positional`, `allowed-tools: [Bash, Read, Write]`,
  `model: claude-sonnet-5-5`, `effort: low`.

## What ran inside the session (run dir `.spec/runs/proof-20261007/`)

Evidence copied out post-session to `proofs/run-evidence-post/` (the shared consumer is rebuilt by
other workers — see Known limitations).

| Step | Result |
|---|---|
| Env check | PRESENT ×3 (`LENS_PARTNER_API_KEY_PROD`, `LENS_PROJECT_API_KEY_PROD`, `LENS_PROJECT_ID_PROD`); names only, no values |
| Deliverable + run dir | `deliverable/index.html`, `local.html` written under `.spec/runs/proof-20261007/` |
| blepsis | Isolated runtime `.temp/proof-blepsis/rt` (pre-created, `/proc/self/cwd/rt` env pins per the P1 record — the default runtime was under concurrent churn). `blepsis launch` ok (pid 2077218-era Chrome, port pinned), `open_tab` target `B3D04904` on `file://…/local.html`, `screenshot` wrote `shot.png` (PNG 2544×1445, sha256 `ca47b2e9…`), `html` wrote `page.html` (121 B), `stop` tore down |
| `sed -i` | `deliverable/index.html`: `<p>unmodified</p>` → `<p>modified-by-dc6-proof</p>`, verified by grep |
| Partner read | `GET /v1/projects` (partner key, `projects.read` scope) listed 19 projects; matched `LENS_PROJECT_ID_PROD` by id — name "Lens Upload Verification", `clientSlug` `lens-upload-verification`. `GET /v1/partner` (`partner.read`) → `mockupHost` `mockups.tamdoma.ai`. No ensure-project, no POST |
| Pre-upload list | `GET /v1/projects/{id}/mockups` (project key) → `remoteBefore: []`, proceeded |
| Upload | `bun run integration lens upload --dir .spec/runs/proof-20261007/deliverable/_lens-publish/round-001 --agent-acknowledged-write true` → `ok:true`, `written: [index.html (161 B), shot.png (22901 B)]`, `deleted: []`, `remoteAfter` equal, 1 batch, 23062 B |
| Path-of-record | `lens-written.json` persisted before cleanup: `["index.html","shot.png"]` |
| Read-back | Remote list = staged set exactly. `GET https://mockups.tamdoma.ai/lens-upload-verification/index.html` → 200, byte-equal after stripping the one injected widget `<script src=… defer></script>` (224 served vs 161 staged — the documented Lens transform, P2 record 2026-10-07). `…/shot.png` → 200, byte-exact 22901 B |
| `rm -rf` | removed only `deliverable/_lens-publish/round-001/`; run evidence intact (asserted in-session) |
| Cleanup | `DELETE /v1/projects/{id}/mockups?path=index.html` → 200; `?path=shot.png` → 200. Read-back: list `[]`, `remaining: []`, served `index.html` → 404, `shot.png` → 404 |

## Response statuses (no env values, no tokens)

- Exchange `POST /v1/auth/token`: 200 (partner session: `projects.read`+`partner.read`; project session: `projects.read`+`mockups.read`+`mockups.write`).
- `GET /v1/projects`: 200 (19 projects, id match). `GET /v1/partner`: 200.
- `GET /v1/projects/{id}/mockups` pre-upload: 200, 0 files. Post-upload: 200, `[index.html, shot.png]`. Post-delete: 200, `[]`.
- `DELETE /v1/projects/{id}/mockups?path=<exact>`: 200 ×2.
- Served fetches: 200 ×2 pre-delete (html byte-equal after widget-script strip; png byte-exact), 404 ×2 post-delete.

## Environmental incidents during the run window (not leaf defects)

- `.temp/proof-34b/consumer` is concurrently rebuilt by another worker
  (`.claude/workflow/scripts/lib/context-acceptance-consumer.ts`, whole-folder `git archive` from
  main HEAD). It flipped the consumer to main HEAD at 13:29, 13:45, 13:50 and again after this run.
  Two earlier attempts were contaminated: one child ran against main's settings (blocked at step 1 by
  the old `pretool-bash-astro-init` hook — itself a live demonstration that the removal matters), one
  had its evidence wiped post-run. The accepted run's leaf fidelity held at launch and at exit.
- The default blepsis runtime's pinned Chrome had a hung compositor (Page.captureScreenshot 15 s
  timeouts on every tab; manual screencast never delivered a frame). Operator-approved fix: killed the
  pinned pid 405388 (blepsis-owned profile, disposable tabs only); fresh launch screenshotted fine.
  The skill then used an isolated runtime inside the consumer to stay clear of continued churn.
- Lens served-`.html` check relaxed to the documented transform (strip exactly one injected widget
  script, then byte-equality) after run 4 showed the raw-body compare false while bytes differed only
  by the known injection (224 vs 161 B).

## Changed files and reasons

- `scratchpad/bash-guard-removal/run.ts` (worktree, uncommitted, now removed per criterion 9) —
  driver: `launchSkillSession` with `skipPermissions:false`, leaf-fidelity assertions, post-session
  evidence copy to this proofs dir.
- `scratchpad/bash-guard-removal/SKILL.staged.md` (removed) — staged copy of the disposable skill.
- Consumer: `.claude/skills/proof-bash-removal/SKILL.md` (disposable, removed), `.spec/proof-env.json`,
  `.spec/runs/proof-20261007/*` (removed), `.temp/proof-blepsis/`, `.temp/hook-capture/` — all under
  the shared consumer path; current consumer contents post-rebuild belong to other workers.
- `proofs/dc6-session-record.json`, `proofs/run-evidence-post/**` — captured SessionRecord and run
  evidence, copied before the shared consumer's next rebuild.

Nothing was committed; scratchpad is uncommitted-worktree scratch and the proof artifacts live in the
leaf folder (`issues/` is gitignored in the framework repo — the leaf folder lives in the registered
checkout, not a branch).

## Tests run

- `bun --env-file=…/.env run integration lens partner` → `ok:true` (pre-flight).
- `bun --env-file=…/.env run integration lens project` → `ok:true`, name "Lens Upload Verification" (pre-flight).
- Driver: `bun --env-file=…/.env scratchpad/bash-guard-removal/run.ts` → session exit 0, one dispatch,
  all skill steps passed, cleanup verified.
- `hooks:parity`/`contracts:verify` (section 7 advisory): not run — this unit adds no repo code and the
  worktree is shared; failures would be report-only anyway.

## Known limitations

- The accepted run's evidence survives only in `proofs/run-evidence-post/` + transcripts +
  `dc6-session-record.json`; the consumer itself was rebuilt by another worker after the session
  (consumer `.spec/runs` evidence is gone there — expected, shared path).
- The served-`.html` equality check encodes the Lens widget-script injection (one
  `<script src=… defer></script>` stripped before byte compare), matching the 2026-10-07 P2 record.
- `claude -p` stdout (parent result text/cost) is not captured by `launchSkillSession`.
- blepsis used an isolated runtime (pre-created short path, `/proc/self/cwd/rt` pins) because the
  default runtime's pinned browser was being restarted by a concurrent worker; the default-runtime
  path itself was not exercised in the accepted run.

## Unverified criteria

None — criteria 1–9 all verified for the accepted run (session `9c9fd6f1-aba5-4a67-abfe-1035138a4464`).

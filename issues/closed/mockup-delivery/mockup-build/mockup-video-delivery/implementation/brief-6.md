# Worker brief u8 — Lens live transport proof (plan U8, D9)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D9 verbatim). Lane HEAD carries U1 (`stageMockupBundle` video staging + `video_groups[]` adapter). Brief done-criterion 6.

## 1. Goal

One script `integrations/lens/scripts/prove-mockup-video.ts` proving the live Lens transport for a staged video bundle on the retained Lens Upload Verification project, run once for real, evidence recorded.

## 2. Numbered acceptance criteria

1. Script seeds a temp spec root exactly like the U1 test fixture: a `video-map.json` + `video-uses.json` + managed-tree bytes — one real MP4 generated with the project ffmpeg (`ffmpeg-static` via `createRequire`, lavfi `testsrc` ~0.5-1s), one `.webp` poster (sharp), one `.vtt` companion — then runs the real `stageMockupBundle` so the uploaded bytes come from the real chain.
2. Live sequence (single run):
   - Preflight `GET /v1/projects/$LENS_PROJECT_ID_PROD/mockups` must list 0 files; non-empty → stop, print the leftover paths, upload nothing.
   - Upload the staged bundle by spawning `bun integrations/_runner.ts lens upload --dir <bundle-dir>` (same entry the `bun run integration` script uses — check `package.json` for the exact command and use that exact argv) so `validateMockupFiles` + `checkMockupSupport` + mirror upload run real. Assert exit 0; collect the written path list from the remote list afterward.
   - GET `https://mockups.tamdoma.ai/lens-upload-verification/<delivered mp4 path>`: assert 200, `content-type` `video/mp4`, body sha256 equals local bytes; then `Range: bytes=0-1023` → 206 with `content-range`.
   - GET the `.vtt` path: 200, `content-type` `text/vtt`.
   - DELETE `?path=<p>` for every recorded written path; re-GET list = 0 files; GET each served URL = 404.
   - On any failure the cleanup (DELETE recorded paths) still runs before the error reports (try/finally); the run report names what was left, if anything.
3. Auth is `Authorization: Bearer $LENS_PROJECT_API_KEY_PROD` for the direct list/GET/DELETE calls (same identity the recorded 2026-10-07 transport proof used); `LENS_PROJECT_ID_PROD` names the project. Both come from `process.env` populated by `bun --env-file`. Never print env values; print paths, statuses, sha256s only.
4. The script is committed under `integrations/lens/scripts/` and the real run's output + result is pasted in your report (and noted for A to append to `readiness.yaml` proofs — you do not edit readiness.yaml).
5. Grant bounds (readiness.yaml `grants[0]`, binding): only the Lens Upload Verification project (`$LENS_PROJECT_ID_PROD`); only GET list, POST mockups (through the real upload command), GET served files incl. Range, DELETE recorded mockup paths; never touch other projects, never create/rename/delete projects, never mint/rotate/revoke keys. Anything outside this is a blocker — return it, don't do it.

## 3. Read-first list

- `integrations/lens/commands/upload.ts` (prepare/mirror/delete flow you reuse by spawning the runner) and `integrations/lens/shared.ts` (`lensProjectRoute`, `validateMockupFiles`, `enumerateLocalMockupFiles`, `LensMockupFile` if you build the FormData yourself)
- `integrations/lens/config.yaml` (base URL, `api_key_env`, `settings.project_id_env`)
- `package.json` `integration` script (exact runner argv)
- `.claude/skills/_shared/scripts/mockup-bundle.ts` (landed staging API) + `.claude/hooks/tests/mockup-bundle.test.ts` video cases (seeding pattern to copy)
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` (`MANAGED_VIDEOS_REL`, `VIDEO_MAP_REL`, `VIDEO_USES_REL`, map field names)
- Leaf `readiness.yaml` `proofs[0]` (the 2026-10-07 transport proof record — served-URL host and path shape)
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `integrations/lens/scripts/prove-mockup-video.ts` (new only).

Interfaces: `stageMockupBundle(specRoot, outputPath)`; env `LENS_PROJECT_API_KEY_PROD`, `LENS_PROJECT_ID_PROD`; served host `https://mockups.tamdoma.ai/lens-upload-verification/`; API base `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev/v1`.

## 5. Do-not, reasons and exceptions

- Do not read, print, or write `.env*` — values live only inside `process.env` via `--env-file`. Exception: none.
- Do not call the API with any other project or any destructive op outside DELETE on paths this run wrote. Exception: none — grant bound.
- Do not fake the run — if the network or credentials fail, report the verbatim error (status + body snippet, never the key) as a blocker for A. Exception: none.
- Do not weaken preflight: a non-empty project stops the run. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Write the script (seed → stage → preflight → spawn upload → GET/Range/DELETE/404 assertions).
2. Run it for real: `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env integrations/lens/scripts/prove-mockup-video.ts` from the worktree root. Wall time expected in the minutes range.
3. Paste the run output into the report; run the changed-tests command; commit the script (script is not a test-path file — no trailer).

Advisory size: 1 file + 1 live run, under 30 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env integrations/lens/scripts/prove-mockup-video.ts
```

## 8. Done-when, evidence and report

Script committed; real run passed with pasted output (paths, statuses, hashes); grant bounds kept.

Changed files and reasons: <paths and why>
Tests run: <commands and results; the live run's pasted output>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

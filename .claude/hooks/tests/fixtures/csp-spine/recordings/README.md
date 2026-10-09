# csp-spine recordings

Captured by ../scripts/capture.ts (csp-contribution-compiler brief-5, plan
D9). Each stage directory is the verbatim evidence of one real claude -p
session launched through launchSkillSession
(.claude/workflow/scripts/lib/session-trace.ts) with
skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
--allowedTools Skill.

## Consumer

Sessions run with cwd at a lane-dedicated consumer copy of this worktree at
.temp/proof-34b/consumer-csp-spine (trust accepted via acceptConsumerTrust).
The lane's .claude/, integrations/, shared/ and dependency manifests are
rsynced in before each session so the recorded run sees this lane's skill
docs and hooks, not the live checkout's.

## Layout

- stage-1/ - one arch-create-analytics-config run (mode: plan) over
  ../inputs/privacy-context.yaml. handoff.json (sent verbatim),
  session.json (argv, session id, dispatch), transcript-child.jsonl (the
  forked skill transcript), captures/ (hook captures when present), output/
  (the produced analytics-config.yaml), log.md, meta.json.

- stage-8/ - capture.json replayed by csp-spine.test.ts stage 8 through
  check-effective-policy.ts --served (csp-effective-policy-check, plan
  D8/D11). Format: { provenance, routes: [{ path, status, headers, body?,
  expected_csp? }] }; provenance carries the same
  source/date/command/revision_hint fields. body is the built index.html
  so the served policy is checked against the page's real requests;
  expected_csp pins the exact CSP on routes that have no collectible page
  requests (/dyn). The committed content is the live Worker run capture
  of 2026-10-08 (tamdoma-csp-proof-20261008-497b, deleted in the same
  run): / 200 _headers CSP, /index.html 307 _headers CSP, /dyn 200 with
  the compiled policy set by the proof Worker. Re-run with
  scripts/live-worker-proof.ts --deploy (grant G2, wrangler OAuth).

## Caveats

- meta.json revision_hint records the worktree HEAD at capture time. The
  recording is committed after the capture run, so the hint predates the
  containing commit.
- The handoff carries .temp/ paths for session-scoped outputs
  (deliverable_dir, log_path). Replaying dispatch requires re-running
  scripts/capture.ts, which rewrites the recording in place.
- stage-1/ is absent until the capture is run; csp-spine.test.ts skips the
  stage-1 suite while the directory is missing. It is never fabricated.
- stage-8/capture.json is live evidence from scripts/live-worker-proof.ts
  --deploy 2026-10-08; its provenance.source names the worker and URL.
  Never hand-patch it — re-run the script to recapture.

## Recapture

    bun .claude/hooks/tests/fixtures/csp-spine/scripts/capture.ts --stage 1

# Charting proofs

Every run below: door seat A on this host, no credential, framework working tree at b510c9faa, bun 1.4.4, 2026-11-19. Writes only temp dirs; cleanup none needed. Free, no network, no model launch.

| Id | Command | Result | Limits |
|---|---|---|---|
| P705a | `bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts` | 2 pass, 0 fail | current helper only; not the per-case baseline |
| P705b | `bun run test:satellite-update-discard` | 52 pass, 0 fail across 7 files, 13.9s | unloaded host; the reported timeout is a load case |
| P706 | `bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` | 13 pass, 0 fail | current liveness rows; no attestation yet |
| P708a | `bun test ./integrations/tests/lens-closure-proof.test.ts ./integrations/tests/lens-verify-closures.test.ts` | 62 pass, 0 fail | single-root evidence only |
| P708b | `bun test client-voice-spine.test.ts apply-change-proof.test.ts apply-change-routes.test.ts` (under `.claude/hooks/tests/`) | 207 pass, 0 fail | replays current recordings; not the re-records |
| P715 | `bun test homepage-chain-review.test.ts homepage-chain-spine.test.ts` (under `.claude/workspaces/seo/satellite-network/test/`) | 21 pass, 0 fail | current variety records, no `homepage_photos` |
| P716 | `bun test ia-spine.test.ts business-facts-check.test.ts business-record-lane.test.ts trust-facts.test.ts schema-spine.test.ts` (under `.claude/hooks/tests/`) | 248 pass, 0 fail | current records and recordings; not the coordinates record |
| PC1 | `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (no case) | usage lists `refine`, exit 2 | argument parse only; no paid session reached |
| PC2 | `bun .claude/workflow/scripts/run-apply-change-proof.ts --help` | usage lists `--case write-content`, exit 0 | argument parse only |
| PC3 | `bun .claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts --help` | usage lists `--case buffalo`, exit 0 | argument parse only |
| PC4 | `bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage` (no value) | usage lists `producer-local` and `worker`, exit 1 before the consumer build | argument parse only |
| P705c | `bun run framework:verify` at b510c9faa in a clean akrogon verify worktree (run 9c22d192, `issues/verify-runs.jsonl`; log `issues/open/page-briefs-take-the-stem-brief/page-briefs-take-the-stem-brief/implementation/check-verify-1795062251317-2498019.log`) | exit 0, 710s | baseline for #705 criterion 4; a run in the main checkout is not a baseline (see note) |

Note on the main checkout (2026-11-19): `framework:verify` there failed the cheap stage on host state, not code: `node_modules` lacked the declared `@types/babel__traverse` (fixed by `bun install --frozen-lockfile`), an undeclared `node_modules/bun` canary shadowed `/usr/bin/bun` 1.4.4 inside `bun run` (moved aside), and `test:satellite-fixture-network` still reports `SITEMAP_FINALIZER_STALE` there. The clean worktree run above is green on the same sha.

The paid launches themselves (PC1 to PC4 with a case) are the leaves' own done-criterion runs under each leaf grant, approved by need N1. They are not observed at charting.

Re-read 2026-11-24 (A, door t1xr, signpost 9a of issues/chart/merge-suite-truth/forks/signposts.md): the "approved by need N1" sentence above is superseded. The two waiting leaves' grants are `by: standing` under `~/.akrogon/config.yaml` `paid_budget` (need N1 supplied 2026-11-23). The paid `claude -p` launches the drivers make are external operations and still need one door observation each at their pins (capture-website.ts refine opus-5-5 medium and repair sonnet-5-5 high; run-apply-change-proof.ts claude-sonnet-5-5 medium; capture-seo-planning.ts parent claude-opus-5-5 medium; schema-spine capture.ts sonnet high). The 2026-11-22 launch observation in issues/closed/site-review-rerecord-by-unit covers only claude-sonnet-5-5 medium, so it does not clear either leaf. Door paid launches wait on need N5, observed denied 2026-11-23; not retried.

## Charting proofs

Budget: one session per missing pin, `--max-budget-usd 0.5` inside the argv. Reason: the smallest call that reaches the external operation, a paid `claude -p` launch with the driver's own argv (`session-trace.ts` `buildArgv`) at its pin. Signpost 3b covers paid launches with no operator approval; N5 supplied 2026-11-24T10:45Z.

### Charting observation 2026-11-24, paid (A, door t1xr, framework a0e9156894)

Command: `akrogon run-check --name if-apply-change-launch --holder /home/ivan/Work/infra/tamdoma/framework/issues/chart/independent-fixes/direct -- claude -p --output-format json --model claude-sonnet-5-5 --effort medium "Reply with the single word ok. Use no tools." --max-budget-usd 0.5 --allowedTools Skill`, the launch `run-apply-change-proof.ts` makes (`PROOF_PIN` claude-sonnet-5-5 medium, `skipPermissions: false`). Identity: the operator's local Claude Code login, no value read. Version: framework a0e9156894, akrogon release b39da300. Date: 2026-11-24T11:42Z. Result: exit 0, `is_error` false, result "ok", model usage claude-sonnet-5-5 only, 0.09 USD, no permission denials. Log `direct/check-if-apply-change-launch-1795520536807-1246283.log`. Cleanup: none needed. Limits: a one-word session; not the write-content Skill child, its cost or wall time.

Pins already observed elsewhere this session and linked from the leaves' `proofs`: capture-website.ts PARENT claude-sonnet-5-5 high through a whole driver run (writer-follows-spec/forks/writer-spec-lock-findings.md, wfs-capture-website-happy); claude-opus-5-5 medium with `--dangerously-skip-permissions`, the capture-seo-planning.ts PARENT and refine's first dispatched skill pin (local-page-plan/forks/recordings-and-split.md, n5-capture-launch); schema-spine capture.ts LAUNCH sonnet high `--allowedTools Skill` (same file, n5-schema-producer-launch). Every driver launch of both waiting leaves now has an observation at its pin and flags. The "Re-read 2026-11-24" paragraph above is superseded: the grants cite signpost 3b, since `paid_budget` was retired (#152).

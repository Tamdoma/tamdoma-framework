# finished-site-review fixtures

Proof fixtures for the rendered-site review (finished-site-review leaf, plan
D9/D10).

## recording layout

recordings/review-unacceptable/ holds one real claude -p session that
dispatched Skill: test-verify with route render-minimal (phase
development-render-verify) over the committed unacceptable built-site
fixture:

- handoff.json - the dispatched test-verify handoff.
- session.json - launchSkillSession record (argv, cwd, dispatches).
- transcript-child.jsonl - the forked child transcript.
- captures/ - the pretool/posttool/subagentstop hook captures for the
  dispatch.
- inputs/ - snapshot of the producer-side tree the session read
  (consumer path /.temp/proof-34b/site-review/): the assembly and compose
  producer handoffs; the assembly, compose and writer manifests plus batch
  assignments and unit specs the per-producer unit binding resolves findings
  against (status pages are finalize-owned and appear in none); the fabricated
  project root (.build-published.json, .page-map.json, src/data, page
  sources); and the approved design inputs (tokens.yaml, design-system.md,
  component map + library HTML, composition maps, writer markdown). The
  replay test restores these so the recorded findings' cited paths exist
  verbatim.
- output/ - the gate run directory verbatim: findings.json, repairs.json,
  test-verify.log.md, and site-review/ (the emitted site-review.json plus
  capture/ manifest and PNG/JSON pairs).
- log.md - the gate log copy.
- meta.json - {source, revision, captured_at, capture_command} pinning the
  launch pin, worktree HEAD, capture timestamp and command line.

Recordings are never hand-patched; re-record instead.

## consumer

The session runs in the lane-dedicated trusted consumer
/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-site-review
(created under the registered repo's .temp/, outside the worktree's git
reach). scripts/capture.ts rsyncs this worktree's .claude, integrations,
shared, package.json and bun.lock into it, pre-accepts consumer trust via
acceptConsumerTrust, strips ANTHROPIC_API_KEY, CLAUDE_PROJECT_DIR,
TAMDOMA_TEST_SPEC_ROOT and CLAUDE_CODE_EFFORT_LEVEL for the session, and
launches with skipPermissions: false, model claude-sonnet-5-5, effort
medium, --allowedTools Skill.

## recapture

    bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
    SITE_REVIEW_CASE=acceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts

Re-record on a subroutine-doc, model, settings or fixture change only. The
script re-fabricates the producer tree, runs the session, collects the
dispatch captures and gate outputs, and prints capture: MISSING seeded
judgment ... when a seeded defect did not land.

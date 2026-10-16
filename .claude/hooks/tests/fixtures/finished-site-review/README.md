# finished-site-review fixtures

Proof fixtures for the rendered-site review (finished-site-review leaf, plan
D9/D10, brief-6 replay extension).

## recording layout

recordings/review-unacceptable/ and recordings/review-acceptable/ each hold
one real claude -p session that dispatched Skill: test-verify with route
render-minimal (phase development-render-verify) over the committed
built-site fixture of the same name under
.claude/skills/test-verify/kit/fixtures/finished-site-review/<case>/dist.
SITE_REVIEW_CASE selects which fixture case a run records
(default unacceptable).

- handoff.json - the dispatched test-verify handoff.
- session.json - launchSkillSession record (argv, cwd, dispatches).
- transcript-child.jsonl - the forked child transcript.
- captures/ - the pretool/posttool/subagentstop hook captures for the
  dispatch.
- inputs/ - snapshot of the producer-side tree the session read
  (consumer path /.temp/proof-34b/site-review-<case>/): the assembly and
  compose producer handoffs; the assembly, compose and writer manifests plus
  batch assignments and unit specs the per-producer unit binding resolves
  findings against (status pages are finalize-owned and appear in none); the
  fabricated project root (.build-published.json, .page-map.json, src/data,
  page sources); and the approved design inputs (tokens.yaml,
  design-system.md, component map + library HTML, composition maps —
  custom/{index,services-drain-clearing}.json plus the 'service' family's
  templates/service.json and its wireframe — writer markdown). The replay
  test restores these so the recorded findings' cited paths exist verbatim.
- output/ - the gate run directory verbatim: findings.json, repairs.json,
  test-verify.log.md, and site-review/ (the emitted site-review.json plus
  capture/ manifest and PNG/JSON pairs from real browser captures at 360 and
  1440).
- log.md - the gate log copy.
- meta.json - {source, revision, captured_at, capture_command} pinning the
  launch pin, worktree HEAD, capture timestamp and command line.

The unacceptable recording proves the fail path: seeded defects bind
dev-assemble-batch (rendered colors, dropped hero action, assembly-flattened
price list), design-compose-batch (contact action the custom composition
never declares on /services/drain-clearing, plus the booking action the
'service' template composition never declares on /services/water-main-repair
— that finding binds the unit_type: template unit, proving the template
branch), write-batch (writer-flattened services list) and operator (the
manifest-less finalize-owned /404.html). The unacceptable recording also
seeds one defect per storefront judgment on /products/drain-jetter
(product-first-screen: price and Add to basket below the first 800 CSS px;
image-delivery: a 1600px image rendered at ~305 CSS px; card-navigation: a
related-products card whose photo and title own no anchor), all bound to
dev-assemble-batch. The acceptable recording proves the pass path: empty
findings, result pass, filled unproven, with /products/drain-jetter carrying
the valid variations (sticky buy bar, object-fit cover crop flagged by the
2x pointer, one unobserved lazy image, stretched-title/whole-card/
sibling-control cards). Both fixture dists carry 6 routes (/, /404.html,
/products/drain-jetter, /services/drain-clearing, /services/water-main-repair,
/thank-you) in file-format layout; build_id is sha256 of the sorted route
list joined by newlines.

Recordings are never hand-patched; re-record instead.

## consumer

Sessions run in the trusted consumer
/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-site-review
(created under the registered repo's .temp/, outside the worktree's git
reach). scripts/capture.ts rsyncs this worktree's .claude, integrations and
shared trees into it with --delete (stale consumer copies must not survive a
fixture reshape), pre-accepts consumer trust via acceptConsumerTrust, strips
ANTHROPIC_API_KEY, CLAUDE_PROJECT_DIR, TAMDOMA_TEST_SPEC_ROOT and
CLAUDE_CODE_EFFORT_LEVEL for the session, and launches with
skipPermissions: false, model claude-sonnet-5-5, effort medium,
--allowedTools Skill. Each case stages its producer tree under a case-suffixed
lane dir (.temp/proof-34b/site-review-<case>) and clears a stale
session lease in the consumer before launching; a
hook-denied dispatch attempt is purged and the session retried once.

## recapture

    bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
    SITE_REVIEW_CASE=acceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts

Re-record on a subroutine-doc, model, settings or fixture change only. The
script re-fabricates the producer tree, runs the session, collects the
dispatch captures and gate outputs, and prints capture: MISSING seeded
judgment ... when a seeded defect did not land.

## consumer path for replay

.claude/hooks/tests/finished-site-review.test.ts replays both recordings:
meta/session/transcript pins per recording, the unacceptable findings replay
through gate-repairs emit and per-producer batch-lane repair under a
throwaway git root (inputs/ materializes every cited path), and the
acceptable recording asserts the empty-findings pass verdict.

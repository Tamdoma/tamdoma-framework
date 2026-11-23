# finished-site-review fixtures

Proof fixtures for the rendered-site review (finished-site-review leaf, plan
D9/D10, brief-6 replay extension, site-review-rerecord-by-unit).

## recording layout

`recordings/review-unacceptable/` and `recordings/review-acceptable/`
each hold one real `claude -p` session that
dispatched Skill: test-verify with route render-minimal (phase
development-render-verify) over the committed built-site fixture under
`.claude/skills/test-verify/kit/fixtures/finished-site-review/<case>/dist`.
`SITE_REVIEW_CASE` selects the case (default `unacceptable`). The driver
can also run `carry` using the committed unacceptable recording. The carry
result remains unproven.

The lane's .page-map.json carries real src/pages sources: both service
routes share the parameterized src/pages/services/[service].astro file
under the 'service' template composition (member unit_ids drain-clearing
and water-main-repair in its pages list), so the capture's per-unit cover
looks at /services/drain-clearing and light-measures
/services/water-main-repair only — the fixture exercises judged set
smaller than census. The other routes are single-source pages: index, the
product page and the two finalize-owned status pages are always looked at.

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
  fabricated project root (.build-published.json, .page-map.json with real
  src/pages sources and the corresponding page files); and the approved
  design inputs (tokens.yaml, design-system.md, component map + library HTML,
  composition maps — custom/{index,products-drain-jetter}.json plus the
  'service' family's templates/service.json and its wireframe — writer
  markdown). The replay test restores these so the recorded findings'
  cited paths exist verbatim.
- output/ - the gate run directory verbatim: `_variant-review/findings.json`,
  `_variant-review/repairs.json`, `test-verify.log.md`, and `site-review/`
  (the emitted site-review.json plus
  capture/ manifest and PNG/JSON pairs from real browser captures at 360 and
  1440 of the looked-at routes).
- log.md - the gate log copy.
- meta.json - {source, revision, captured_at, capture_command} pinning the
  launch, worktree HEAD, capture timestamp and command line.

Each session reviews a lane-local copy of the fixture dist under the
lane's dist/ (recorded in inputs/): the unacceptable copy flattens the
prices section of /services/drain-clearing into one prose paragraph so
the shape-fit seed there cannot read as borderline, and its build_id is
bumped in published and origin records alike. The unacceptable recording
proves the fail path: cause-keyed seeded defects bind dev-assemble-batch
(rendered colors on / and the looked service member, dropped hero action,
assembly-flattened price list on the looked service member), the
'service' template unit (contact action the template composition never
declares on the looked service member — after the Step 4 redirect this
surfaces under producer operator), write-batch (writer-flattened services
list on /, also redirected to operator) and operator proper (the
manifest-less finalize-owned /404.html). It also
seeds one defect per storefront judgment on /products/drain-jetter
(first-screen: price and Add to basket below the first 800 CSS px;
image-delivery: a 1600px image rendered at ~305 CSS px; card-navigation: a
related-products card whose photo and title own no anchor), all bound to
dev-assemble-batch. The acceptable recording passes with no batch repairs
and one cosmetic image-delivery cause routed to the operator. Its
/products/drain-jetter page carries the valid variations (sticky buy bar,
object-fit cover crop flagged by the 2x pointer, one unobserved lazy image,
stretched-title/whole-card/sibling-control cards). Both fixture dists
carry 6 routes (/, /404.html,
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
--allowedTools Skill. Each case stages its producer tree under a
case-suffixed lane dir (.temp/proof-34b/site-review-<case>; the carry case
restores into site-review-unacceptable so the render key's design-input
paths hold) and clears a stale session lease in the consumer before
launching. Each run needs one paid reservation. A retry needs a new
`akrogon run-check --sessions 1` invocation.

## recapture

    akrogon run-check --sessions 1 -- env SITE_REVIEW_CASE=unacceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
    akrogon run-check --sessions 1 -- env SITE_REVIEW_CASE=acceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
    akrogon run-check --sessions 1 -- env SITE_REVIEW_CASE=carry bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts

Re-record on a subroutine-doc, model, settings or fixture change only. The
script re-fabricates the producer tree (or restores the committed
unacceptable run for carry), runs the session, collects the dispatch
captures and gate outputs, and prints capture: MISSING seeded judgment ...
when a seeded defect did not land. The carry run restores the unacceptable
lane, changes one product-page spec value, and checks that capture reuses
the four unchanged looked-at routes and refreshes `/products/drain-jetter`.

## consumer path for replay

`.claude/hooks/tests/finished-site-review.test.ts` checks provenance, the
looked-at route set, and emitted envelopes for both recordings. The
unacceptable recording exercises assembly unit staging and operator
dispositions through `batch-lane repair`. The acceptable recording
exercises the pass envelope with an operator disposition. The free carry
CLI test checks refusal when the base recording is missing.

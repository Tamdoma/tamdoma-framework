# image-slot-assignment recordings

Captured by ../scripts/capture.ts (brief-4 D9). Each directory is the
verbatim evidence of one real claude -p session launched through
launchSkillSession (.claude/workflow/scripts/lib/session-trace.ts) with
skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
--allowedTools Skill.

## Consumer

Sessions ran with cwd at a lane-dedicated consumer copy of this worktree at
.temp/proof-34b/consumer-image-slot (the shared proof-34b consumer is raced by
concurrent lanes; trust accepted via acceptConsumerTrust). The lane's
.claude/, integrations/, shared/ and dependency manifests are rsynced in
before each session. The replay test file and this fixture directory are
deleted from the consumer before launch, and the child transcript is scanned
for reads of them (lesson 2026-10-08 capture-child-reads-replay-test).

## Seeded scenario

The consumer's .spec tree is seeded with the committed pack at ../pack/
workspace isa, blueprint local-business-website, phase pointer
composition-maps-impeccable-audit. The pack's one-photo pool leaves the
service template's plumbing hero slot uncovered, so the audit reports
exactly the three criterion-8 gaps: suggestion_only (home feature),
empty_plural (home gallery), missing (plumbing hero).

## Layout

- audit/ - one test-audit-design-impeccable dispatch on the
  composition-maps-impeccable-audit route. handoff.json and
  inputs/phase-handoff.json (sent verbatim), session.json (argv, session id,
  dispatch), transcript-child.jsonl, captures/ (hook stdin captures),
  inputs/compositions/ (post-assign state incl. assignment-manifest.json)
  and inputs/pool/photo-map.json (what the recorded check read),
  output/findings.json + output/repairs.json + output/log.md, meta.json.
- repair/ - one design-compose-batch dispatch whose work.items[0] is the
  audit's recorded service missing_slots unit rebased per batch-lane repair
  (repair:{kind,items}, path/output_path under the seeded compositions dir).
  inputs/ holds the worker's reads incl. assignment-manifest.json (produced
  by a real seeded assign run against a grown pool); output/ holds the
  repaired templates/service.json and the batch log.

## Recapture

    bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts audit
    bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts repair

repair consumes audit/output/repairs.json; run audit first.

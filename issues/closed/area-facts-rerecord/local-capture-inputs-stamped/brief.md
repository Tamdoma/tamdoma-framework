# Brief: local-capture-inputs-stamped

## What

The committed local-case wireframe inputs meet write-content prep's current contract, so the two prep sessions `capture-local.ts --case local` sends (S4 prep create, S7 prep rewrite of sports-injury) get past their scripted steps (Step 4 `map-unit-types.ts`, Step 5c `carry-wireframe-briefs.ts`) without a paid session.

- `.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/` moves from the old four-file per-type set (`home.md`, `service.md`, `location.md`, `contact.md`) to the wireframe set shape the rewrite case's `website/inputs/rewrite/wireframes/` holds after capture-inputs-stamped: stem files, page briefs, section-source maps and `overrides.yaml`, covering the same six routes.
- It keeps the two local deltas `local/README.md` names: every service page gains a `local-context` section whose brief asks for local area content from the page's assigned area facts, and the location page's `areas-served` section asks for the nearby towns from the page's assigned area facts.
- `local/README.md` describes the new set.
- One test beside capture-inputs-stamped's prep-step test runs the scripted prep steps over the inputs the local case's S4 and S7 handoffs send, built by `capture-local.ts`'s own handoff builders, which the leaf exports without changing what the capture sends (A,B).

## Why

`5a5b8299f` made prep read page identity from a stamped page plan. capture-inputs-stamped brings the shared and rewrite inputs and `prepHandoff` to that contract, and the local case reuses the rewrite handoff (page plan, IA, meta mapping) with only `wireframes_path` swapped to `local/inputs/wireframes`. That set is still the old per-type shape: on capture-inputs-stamped's head, Step 4 exits 0 on the local case's page plan, and Step 5c exits 1 in `readWireframes` over `local/inputs/wireframes`, while the same step exits 0 over the rewrite case's set (issues/chart/local-capture-inputs/forks/charting-proofs.md P1). The local re-record's one paid capture halted at S4 prep on this drift (issues/open/area-facts-rerecord/local-recording-tie-rerecord/implementation/report.md `## Operator blocker`).

This leaf consumes capture-inputs-stamped's rewrite inputs and its `prepHandoff` rooting, so it lists capture-inputs-stamped in `blocked-by`. local-recording-tie-rerecord lists this leaf in `blocked-by`: its renewed capture grant starts once this leaf merges, and its S4 and S7 sessions read the wireframe set this leaf commits.

## Done-criteria

1. For the local case's S4 create handoff and S7 rewrite handoff (selected unit sports-injury), as `capture-local.ts` builds them, `map-unit-types.ts` exits 0 on the handoff's `page_plan_path`, and `carry-wireframe-briefs.ts` exits 0 over specs built from that map output with the handoff's `wireframes_path`, `meta_mapping_path` and `page_plan_path`, in create mode for every mapped unit and in rewrite mode for sports-injury. With the exports and the test in place and `local/inputs/wireframes` still as on the base commit, the same run exits 1 in `carry-wireframe-briefs.ts` (A,B). Proof: the leaf's own test, red before the input change and green at head.
2. In the specs carried in create mode, each of the three service pages holds a `local-context` section and the summit location page holds an `areas-served` section, each with a non-empty brief, checked per page (A,B). Proof: the same test. The reviewing seat reads the `local-context` brief of each service page and the `areas-served` brief of the location page and records whether each asks for local area content from the page's assigned area facts (A,B).
3. The rewrite case's committed inputs and recordings are unchanged by this leaf, and capture-inputs-stamped's prep-step test still passes. Proof: the leaf's diff touches no path under `.claude/hooks/tests/fixtures/client-voice-spine/website/` or `.claude/hooks/tests/fixtures/client-voice-spine/local/recording/`, and capture-inputs-stamped's prep-step test passes at head (A,B).

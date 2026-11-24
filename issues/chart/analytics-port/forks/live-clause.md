# Live clause and completion owner (#795)

## Question

1. What satisfies "a live apply on a real container publishes and reads back clean"? (1a) Reading R2: the reference apply on Buffalo's real container GTM-WM22RG2N (2026-11-20, `outputs.json` `run: built`, published 10, previous 9, `matched: true`) is the publish; the framework ships byte-identical scripts; a live leaf runs the framework copy's `check-google-access.ts` and `apply-gtm-api.ts` on a copy of Buffalo's saved deliverable dir and it converges to `readback-only` with readback matched, zero writes. (1b) Reading R1: the framework copy itself publishes, on an operator-named non-Buffalo real container fed a script-built import file (C) or on a new client's walk (B). (1c) Force a rebuild on Buffalo's container.
2. Who owns #795's completion? (2a) Two issues: `analytics-apply-port` (port and follow-on, `sources: []`) and `analytics-live-readback` (live leaf, blocked-by the port leaf, `sources: [Tamdoma/tamdoma-framework#795]`), so #795 closes only when the live readback lands. (2b) One issue holding all leaves with #795 on each; the live leaf is written later.

### Carries

- Lock: seed-795.md `## Taken`: "the first live run goes to the client's real container, not a scratch container"; "Buffalo Exterminators is the first live test"; "copy or read its code instead of writing it again, so the framework does not do the same work twice"; Done when.
- Signpost 6a: no change to the Buffalo site. N1 (signposts.md `## Needs`).
- slots/map-merged.md "Live Done-when"; map-rebuttal-B.md B1, B4; map-rebuttal-C.md K8-2.

## Findings

Research: better-than-training · Buffalo R1 `SK/scripts/apply-gtm-api.ts` `runApply` (`plan`, `ours`), read 2026-11-22 (A, B, C) · live version with `SIGNATURE` and empty `contentDiff` gives `readback-only` and skips `publish`; Buffalo's live version 10 was made by this code · a framework run on Buffalo's saved import file publishes nothing.

Research: better-than-training · Buffalo `.spec/workspaces/website/deliverables/architecture/analytics-config/buffalo-exterminators/outputs.json` (B, 2026-11-22) · `run: built`, published 10, `matched: true` · the publish and clean readback on a real client container are recorded.

Research: better-than-training · R1 `serialize-gtm-import.js` `parseArgs` (C) · a seeded desired state compiles to an import file by script · 1b is mechanically possible, but it pushes fixture goals into a real container: a client's container gets goals it never chose, and an agency container fed fixture goals is a scratch run in all but name, against the lock's "not a scratch container". A new client's walk (B) makes the live leaf wait on a client, not on N1.

- Two readings: the Done-when lists "a live apply on a real container publishes and reads back clean" after "ships"; the text does not say the publish comes from the framework copy, and the decision names Buffalo as the first live test and asks the framework not to repeat work (B B4). The leaf differs between readings. A's reading, labelled: R2. Other reading named: R1.
- L2 must take Buffalo's saved `gtm-container-import.json` by path and never re-plan: a re-plan is a model session on main's instructions and its file can differ, which turns the run into `build` and publishes version 11 (B B1).
- `runApply` has no dry-run flag; if live drifted from version 10 it builds and publishes (B F14). Readback-only still posts missing key events (`ensureKeyEvents`, B F12).
- Completion: with one issue, the port and follow-on can finish before the live leaf is written, and issue completion would close #795 before any framework live run (A).

Pitfalls avoided: a publish on Buffalo's container is removed by the grant's stop line: the seat reads `versions:live` first and runs apply only when it is version 10 with this skill's description, else stops for the operator; a re-planned file is removed by naming the saved file as the only input; output written into Buffalo's real deliverable dir is removed by running on a copy; early close of #795 is removed by 2a.

```text
1a (R2)                                1b (R1)
reference run 2026-11-20               framework copy
  Buffalo GTM: built, v10 published      other real container
framework copy, byte-identical           fixture goals or new walk
  live leaf on Buffalo GTM:              built -> publish -> readback
  readback-only, matched, 0 writes
```

## Taken

A's picks under full autopilot, 2026-11-22: 1a, 2a.

1a, reading R2 (A's, labelled; the other reading R1, "the framework copy itself publishes", is named for the operator): the reference publish on GTM-WM22RG2N (2026-11-20, version 10, readback matched) is the clause's publish; leaf `reference-apply-port` ships byte-identical scripts; leaf `buffalo-live-readback` proves the framework's current main reads Buffalo's live container back clean. Decided by the lock's "Buffalo Exterminators is the first live test" and "the framework does not do the same work twice", and signpost 6a. Rejected: 1b (fixture goals on a real container are a scratch run in all but name, or the leaf waits on a new client), 1c (6a).

Binding mechanism for `buffalo-live-readback`, final shape after final-shape-B/C.md and final-shape-2-B/C.md (B, C):
1. Copies of Buffalo's saved `analytics-apply-branch.json`, `gtm-container-import.json` and `gtm-desired-state.json` (`.spec/workspaces/website/deliverables/architecture/analytics-config/buffalo-exterminators/` in the Buffalo repo, read only) are committed as a fixture directory; no re-plan.
2. Guard and capture in one run: `runApply(client, <temp copy of the fixture dir>, now)` with a client that forwards each GET to the real `createGoogleClient` client, records every GET response (`containers:lookup`, `dataStreams`, `keyEvents`, `versions:live`, `version_headers:latest`, and any other GET on that path) and throws on POST and DELETE. It must return `run: readback-only` and `matched: true`; a throw means the run would write, and the seat stops for the operator with nothing written. The command is named in the brief; no token or secret enters the recording.
3. `bun SK/scripts/apply-gtm-api.ts --deliverable-dir <temp copy>` writes `outputs.json` with `run: readback-only` and `matched: true`.
4. The recording is committed beside the fixture and a test runs `runApply` on it with a client that answers GETs from the recording and throws on writes: `readback-only`, `matched: true`. This is the leaf's product (akrogon refuses an empty leaf branch, `src/phase.ts` `requireNonEmpty`) and replays real Tag Manager storage at no cost.
Rejected in the check: a bare `contentDiff` pre-check (`expectedOf` is private, and it misses the `SIGNATURE` half of `ours`) (B E1-E3, C).

2a: two issues. `analytics-apply-port` (leaves `reference-apply-port`, `apply-proves-its-run`, `sources: []`) and `analytics-live-readback` (leaf `buffalo-live-readback`, blocked-by `reference-apply-port`, `sources: [Tamdoma/tamdoma-framework#795]`). Decided by the completion rule: #795 closes only after a framework live readback. Rejected: 2b, which can close #795 before the live leaf is written.

Consultant dissent standing: C preferred 1b in its map and accepted the scratch-run point in neither rebuttal nor check; B held 1a.

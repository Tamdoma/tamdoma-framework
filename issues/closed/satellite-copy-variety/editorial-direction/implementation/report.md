---
kind: implementation-report
leaf: editorial-direction
repo: framework
lane_head: f808b2998
base_seed: 302003c26
refresh:
  prior_base: 142f61e9e (origin/main at branch start)
  prior_head: 52a06d5a9
  new_base: 9a1a71726 (origin/main at closeout)
  new_head: f808b2998
  conflicts: none
verification:
  check: framework:verify:cheap
  log: check-cheap-1793041475884-2069058.log
  result: green
---

# Implementation report

## Scope

All eight plan units landed. Editorial direction files under `04-content/editorial-direction.json` are gated by `editorial-direction-complete`, loaded into `SiteCtx`, and sliced into every prep brief and repair brief alongside the persona voice fields. Part-label headings refuse at assembly. The identity pool's `site_reason` frames no longer open with "This site exists".

## Waves

| Wave | Units | Outcome |
| --- | --- | --- |
| 1 | U1 gate+schema, U2 part-label refusal, U5 site_reason pool | landed as `f44b7adac`, `b592ffc29`, `37cc75c84` |
| 2 | U4 schema+prep+verify wiring, U3 docs rewrite, U6 fixture fields | landed as `936fac1bf`, `f181b61ef`, `50fcf37cd` |
| 3 | U7 recorded briefs, U8 e2e reconciliation | landed as `c92db33a9`, `d04d55c81` |

Corrections the slot A pass added on top of worker output: `findBodyH1s` keeps its `{line,text}` return shape (`da7825477`), and workspace plus review-lane brief fixtures carry the new required fields (`52a06d5a9`).

## Proofs

Counts on the pre-rebase head `52a06d5a9`; re-runs on the refreshed head `f808b2998` in parentheses where upstream overlap required them.

- direction-gate: 6/6 pass — file gate, per-site requirement, cross-site collision detection.
- direction-instructions: 20/20 pass — doc-to-PART_LABELS agreement, dropped prescriptions, no "This site" openings.
- prepare-briefs: 33/33; verify-network: 60/60; select-identity: 8/8; assemble-page: 74/74 (all inside the post-rebase suite runs below).
- write-satellite-content suite: 421/421 (post-rebase rerun 421/421, `check-u8-content-postrebase`).
- client-voice-spine recording: 185/185 (post-rebase 227/227 combined with replay + outcome spine, `check-u8-cvs-postrebase`).
- dev-render-satellite targeted: 9/9 (post-rebase rerun 9/9, `check-u8-render-postrebase`).
- satellite-network workspace tests: 127/127 (post-rebase 137/137 including the three upstream-added test files, `check-u8-workspace-postrebase`).
- satellite live replay + unit-outcome spine: 42/42 (post-rebase rerun, combined log above).
- Cheap gate on a clean checkout at `f808b2998`: green (log above).

## Deviations from plan

- `findBodyH1s` return shape kept `{line,text}`; `findBodyHeadings` carries `tag` for the part-label check. One extra `.map` call, zero callers touched.
- `body-binding` parity test writes stripped briefs into the baseline worktree's content dir because the pre-change schema forbids the new fields; the new-dir briefs carry them. Outputs remain byte-identical, which is what the criterion checks.

## Known limitation (carried from plan)

Whether real prep sessions write meaningfully different directions and whether writers visibly follow them stays unproven until the operator's next live batch run.

## Fix-round repairs (check.fix)

`review-B.md` findings repaired by A:

- **F2 (recording provenance)**: the satellite-write recording and satellite review recording were rewritten as if re-captured while `meta.json` still claimed the 2026-10-23 capture. A committed the pre-adaptation bytes to `recording/original/` and `review/satellite/original/` (34 files), declared a `post_capture` block in both `meta.json` files, and added `.claude/hooks/tests/client-voice-spine-adaptations.test.ts`, which replays each declared transform over the snapshot to reproduce the committed file byte-for-byte (heading renames, sha rebinds, brief field inserts) and regenerates `review/satellite/diff.txt` from the live before/after trees (`git diff --no-index --src-prefix=1/ --dst-prefix=2/ --abbrev=9`). READMEs at both roots now describe the adaptation layer. The session-end tree itself is the ground truth for `original/`; transcript Write calls differ because of in-session edits, so the snapshot is the honest artifact. Recapture was rejected: the fixture README requires a clean tree, Claude login and a sonnet-5-5 grant, and nothing upstream consumes the recording as a regression oracle byte-exactly.
- A-F1, A-F2, B-F1 were already repaired inside the same pass by B (`dd371f874`, `db86b72a4`, and the SKILL.md gate sentence fix); B-F2 was the sole finding routed back to A.

Proofs for the fix round (head `0888f8c21`):

- `check prov-test: 0` (check-prov-test-1793043013712-2967510.log) — 4/4 adaptations replay.
- `check spine-and-provenance: 0` (check-spine-and-provenance-1793043078234-2982006.log) — client-voice-spine + adaptations + rework-content-review 192/192.
- `check workspace-tests: 0` (check-workspace-tests-1793043177952-3003172.log) — 192/192.
- `check wsc-content: 0` (check-wsc-content-1793043196159-3019254.log) — 423/423.
- `akrogon verify`: green at `0888f8c21` (check-cheap-1793043223597-3023378.log).

## Fix round 2 (review-B F2 retained)

B's re-check kept F2: consumers still read adapted bytes as if they were the capture. Repaired in `d19628642`:

- `client-voice-spine.test.ts` gains `captured()` (writer lane) and `reviewCaptured()`/`reviewContent()` (review lane) — each resolves to `original/` bytes where a post-capture adaptation exists, else the committed file.
- Test `(e)` split: `(e-untouched)` places untouched bodies/evidence on the fresh prepared briefs and asserts the capture's real current outcome — `part_label_heading` refusals on `about`/`home`, `ASSEMBLY_OK` on `contact`/`walking-back`. `(e-compat)` reruns the adapted copies as an explicitly labeled compatibility example through assemble/finalize/verify.
- `expectSatelliteVerifies` does the same at the review lane: untouched `after/` output asserts `part_label_heading` refusal on about/home; the adapted copies then verify at exit 0.
- `(f)` body-invariant checks and `(g)` evidence bindings read `captured()` bytes.
- READMEs and both `meta.json` `post_capture` blocks now state which consumers read untouched vs adapted bytes.

Proofs: `check spine-f2: 0` (186 pass), `check f2-round2: 0` (193 pass incl. adaptations + rework lane).

# Range repair proof and deploy check

## Question

Q1. Which ranges should the deploy media check (`checkMediaRange`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:1357`) request per media file so a reader that fails past the first stream chunk cannot pass: keep only `bytes=1-`, add a mid-file bounded window and a suffix window beside it, or replace `bytes=1-` with those two?

Q2. What proves the worker repair at handoff and in the leaf: the local workerd (Miniflare) boundary with an asset larger than several stream chunks and windows starting past chunk 1, or that plus a live disposable Worker deploy under a new grant?

### Carries

- Settled in the shared opening map (A,B), `issues/chart/satellite-audit-blockers/slots/map-merged.md` `## C6 media-range-seek`: the cause is `kit/media-range.mjs:71`, where `pull` returns after discarding a pre-window chunk without enqueuing, so the stream stalls; the repair is the smallest streaming fix, never whole-file buffering.
- Prior lock: the media Worker streams the requested window (`issues/chart/video-range/forks/media-delivery.md`, Taken 2026-10-18).
- Existing evidence shape: one `results[]` row per check, each row carrying `path` and `range` (`data/deploy-log.schema.json` `$defs.mediaCheck`, `scripts/libraries/contracts.ts:485`).
- Operator words for this autopilot: INTAKE.md `## Source: operator 2026-10-19 autopilot`.

## Findings

- Measurement (A), better-than-training, 2026-10-19 at c71f316ec: scratch Miniflare run, real ASSETS binding, 3,145,851-byte asset, media entry. Current kit: `bytes=1-` 206 exact; `bytes=1500000-1500999`, `bytes=-1000`, `bytes=2000000-` fail with workerd "code had hung and would never generate a response" (intake's text). Same kit with `pull` looping until it enqueues or closes: all four 206 exact. Scratch deleted.
- Deploy check today requests only `bytes=1-` and compares committed bytes inside that window only (`scripts/deploy-core.ts:1383-1411`). Result rows already carry `range`; no reader of `media.results` outside tests (A grep 2026-10-19).
- Existing local tests never skip a chunk: 8,208-byte fixture (`test/media-range.test.ts:133`) and the 4 MiB socket-backed case requests `bytes=0-1023` (`:252`) (A,B).
- Live harness (`test/live/media-range-live.ts:193-195`) starts bounded and open ranges at 0 and 1,000; its suffix case killed the earlier pass (`issues/closed/video-range/media-range-live/media-range-live/implementation/report.md:33`) (A,B).
- Notes: [B](../slots/range-check-B.md), [merged](../slots/range-check-merged.md), [rebuttal B](../slots/range-check-rebuttal-B.md). B rebuttal R1 adopted: full GET must equal the committed file in length and every byte.

## Taken

A's pick under autopilot, 2026-10-19: **1a 2a**.

- Q1 = 1a. `checkMediaRange` replaces `bytes=1-` with a bounded middle window `bytes=S-E` (`S=floor(N/2)`, `E=min(N-1,S+1023)`) and a suffix `bytes=-min(1024,N)`, one existing `results[]` row per range, each range compared to the full GET slice and the committed slice; the full GET body must equal the committed file in length and every byte (B rebuttal R1). Reason: both windows start past chunk 1 on large files and the near-whole-file second download goes away. Rejected: keep `bytes=1-` only (it is the false-passing path); add both beside `bytes=1-` (keeps the near-whole-file download for coverage the local test gives). A zero-byte media file fails through the existing status and Content-Range halt, no new branch; B's standing dissent: an explicit empty-file failure.
- Q2 = 2a. Local workerd (Miniflare) proof only: a multi-chunk asset through the real ASSETS binding with late bounded, late open-ended and suffix windows, red on the current kit and green after; the socket-backed source case asserts early cancellation for a late bounded window well before EOF so the repair stays streaming; `checkMediaRange` halts `MEDIA_RANGE_FAILED` against a server that answers `bytes=1-` correctly but fails late windows. Rejected: mandatory live disposable Worker (bug is in the reader and reproduces locally; would need a new operator grant for no extra reader coverage); existing tests alone (never skip a chunk).

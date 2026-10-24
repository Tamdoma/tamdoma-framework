# range-check merged notes (A, B), 2026-10-19

Sources: [B](range-check-B.md), A's own view and measurement below.

## Measurement (A)

Scratch Miniflare run 2026-10-19 (framework c71f316ec, fixture miniflare from `test/fixtures/upload-review-miniflare`), real ASSETS binding, 3,145,851-byte asset, media entry. Current kit: `bytes=1-` 206 exact; `bytes=1500000-1500999`, `bytes=-1000`, `bytes=2000000-` all fail with workerd's "code had hung and would never generate a response" (same text as the intake). Same kit with `pull` looping (`continue` instead of `return` at `media-range.mjs:71`): all four 206 with exact bytes. Scratch file deleted. Tier better-than-training (measured).

## Q1 deploy check ranges

- Replace `bytes=1-` with a bounded middle window `bytes=S-E`, `S=floor(N/2)`, `E=min(N-1,S+1023)`, and a suffix `bytes=-min(1024,N)`; one existing `results[]` row per range, same full-GET and committed-bytes comparisons (A,B). Reason: both start past chunk 1 on large files; drops a near-whole-file download per media file per phase. Cost: open-ended syntax leaves the deploy probe, covered locally under Q2 (A,B).
- Keep `bytes=1-` only: rejected, it is exactly the passing path while late ranges fail (A,B).
- Add both beside `bytes=1-`: rejected, keeps the near-whole-file download for coverage the local test gives (B; A first leaned this, now picks replace).
- Evidence: `deploy-core.ts:1392-1411`; schema rows already carry `range` (`deploy-log.schema.json` `$defs.mediaCheck`); no reader of `media.results` outside tests (A grep 2026-10-19).
- Pitfalls: small files cannot show the skip; removed by the Q2 local regression, not by the deploy probe (A,B). Short files: clamping keeps N=1 satisfiable (A,B). Empty file: B proposes an explicit failure; A notes both ranges are already unsatisfiable at N=0, so the existing status/Content-Range halt fails it with no new branch.

## Q2 proof form

- Local workerd (Miniflare) proof only: an asset several stream chunks long through the real ASSETS path with late bounded, late open-ended and suffix windows asserting exact bytes, status and Content-Range, failing on the current kit and passing after; plus the socket-backed source case asserting early cancellation for a late bounded window well before EOF, so the fix cannot become buffering (A,B).
- Mandatory live disposable Worker: rejected; the bug lives in the stream reader and reproduces in local workerd; no new cloud grant needed (A,B).
- Existing tests alone: rejected, the 8,208-byte fixture and the 4 MiB `bytes=0-1023` case never skip a chunk (A,B).
- Checker proof (B Q4, A agrees): the revised `checkMediaRange` must halt `MEDIA_RANGE_FAILED` against a server that answers `bytes=1-` correctly but fails late windows (the intake's selective false pass).

## Open questions

None new. B's Q3 (lose open-ended in deploy probe) is answered by Q1's cost line; B's Q4 is a done-criterion.

## Where slots differ

- Empty asset: explicit new failure (B) vs existing halt suffices (A).

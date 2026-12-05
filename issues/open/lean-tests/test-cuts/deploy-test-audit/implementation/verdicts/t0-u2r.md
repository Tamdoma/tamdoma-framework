# T0-U2r verdict table — workers-deploy media-checker.test.ts + media-range-live-harness.test.ts

Green baseline on the scratch base (no plants were needed: zero delete verdicts):
- check t0-u2r-media-checker: 0 implementation/check-t0-u2r-media-checker-1796455092954-430267.log (8 pass, 23 expect)
- check t0-u2r-media-range-live-harness: 0 implementation/check-t0-u2r-media-range-live-harness-1796455093515-430508.log (2 pass, 8 expect)

Context read: `checkMediaRange` (scripts/deploy-core.ts:1416-1500) has no other real exerciser in the repo. Every deploy-core.test.ts call site stubs it (lines 1049, 4090, 4134, 12787, 13017, 13669, 13683), so no catcher exists outside media-checker.test.ts itself.

## file: .claude/skills/dev-cf-workers-deploy/test/media-checker.test.ts inventory: 8 | resources: server | scriptline: test:cf-workers-deploy

- case: checker records one row per requested range against the deployed origin and the commit
- case: checker halts MEDIA_RANGE_FAILED on %s :: full-200
- case: checker halts MEDIA_RANGE_FAILED on %s :: wrong-content-range
- case: checker halts MEDIA_RANGE_FAILED on %s :: short-body
- case: checker halts MEDIA_RANGE_FAILED on %s :: wrong-window
- case: checker halts MEDIA_RANGE_FAILED on %s :: bad-suffix
- case: a commit without media records none and never fetches
- case: checker halts when the full GET differs from the committed file outside both windows
- verdict: checker records one row per requested range against the deployed origin and the commit | code: KEEP | reason: guards the evidence shape: exactly the mid window and the suffix window per media file (no bytes=1-), with exact range strings, content_range, byte counts and commit_sha
- verdict: checker halts MEDIA_RANGE_FAILED on %s :: full-200 | code: KEEP | reason: guards the halt when the origin ignores Range and answers 200 full-body, the real asset-serving failure the live proof plants; no other case catches a checker that accepts a 200 and slices it
- verdict: checker halts MEDIA_RANGE_FAILED on %s :: wrong-content-range | code: KEEP | reason: only case that reaches the content-range comparison alone (206, correct bytes, wrong header)
- verdict: checker halts MEDIA_RANGE_FAILED on %s :: short-body | code: KEEP | reason: only case that guards the body-length term of bytesEqual; without it every() over a short body passes
- verdict: checker halts MEDIA_RANGE_FAILED on %s :: wrong-window | code: KEEP | reason: only case that guards the mid-window byte comparison; bad-suffix leaves the mid window correct and the full-GET case halts before any window
- verdict: checker halts MEDIA_RANGE_FAILED on %s :: bad-suffix | code: KEEP | reason: only case that guards the suffix-window byte comparison; wrong-window halts on the mid window first and the first case only checks bytes_equal on a good origin
- verdict: a commit without media records none and never fetches | code: KEEP | reason: guards the no-media early return: status none with the commit sha and zero fetches against the origin
- verdict: checker halts when the full GET differs from the committed file outside both windows | code: KEEP | reason: only case that guards the full-GET versus committed-bytes comparison for a flip outside every range window
- batch-objection: weakest keep is 'a commit without media records none and never fetches' (media-checker.test.ts:196-203): a trivial early return.
- batch-answer: KEEP stands: the table preamble (checkMediaRange stubbed at every deploy-core call site) holds on re-read, so this is the only exercise of the no-media branch; a checker that fetched or recorded a wrong status for a media-free site would pass every other case.

## file: .claude/skills/dev-cf-workers-deploy/test/media-range-live-harness.test.ts inventory: 2 | resources: none | scriptline: test:cf-workers-deploy

Resources note: spawns one bun child running `test/live/media-range-live.ts` under `test/fixtures/media-range-live/preload.ts`, which mocks every wrangler spawn and every HTTP request (unexpected ones throw). No workerd, wrangler, server, browser or build starts, which corrects the D17 planning guess for this file.

- case: a deploy that creates the Worker then fails still deletes and confirms absence
- case: the next deployment's readiness sentinel cannot be served by the previous version
- verdict: a deploy that creates the Worker then fails still deletes and confirms absence | code: KEEP | reason: only offline guard of the live proof's cleanup: a Worker created remotely by a failed deploy is still deleted and its 404/10007 absence confirmed, so the proof leaves no billable probe Worker behind | risk: yes
- verdict: the next deployment's readiness sentinel cannot be served by the previous version | code: KEEP | reason: only offline guard that each probe version gets a fresh readiness sentinel, so the live proof cannot read the previous version's assets as the new deployment ready | risk: yes
- batch-objection: weakest keep is 'the next deployment's readiness sentinel cannot be served by the previous version' (media-range-live-harness.test.ts:30-55): the preload (fixtures/media-range-live/preload.ts:27-35) stops at the second deploy, so the test only compares two sentinel snapshots, and dropping the nonce from live/media-range-live.ts:275 would still pass because consecutive configs differ.
- batch-answer: KEEP stands: the guarded failure is a sentinel body shared across versions (the previous version answering ready for the next), which this case reds and no other offline case reaches; the nonce gap is real but narrow (config label alone differs per deploy) and the live script is otherwise exercised only by paid live runs.

# Case: declared cases.json argv drifted from the recorded argv (2026-10-16)

## What happened

`dev-cf-workers-deploy` `standard/cases.json` declared `p2-r2-lifecycle-add`
as `r2 bucket lifecycle add {bucket} {rule} {prefix} --expire-days {days}
--force` while the recording `case.json` argv and the production call
(`deploy-core.ts:2968`, via `ensureR2Rule`) are `r2 bucket lifecycle add
{bucket} {rule} --expire-days {days} --force` — no prefix value. The replay
helper prefers the declared pattern over the recorded argv, so every real
lifecycle-add argv failed `recording-missing` against its own recording.

## Evidence

workers-replay plan pass diff (`standard/cases.json`, one token), leaf
`implementation/` logs; sibling `p3-r2-lifecycle-add` shows both shapes are
legal — emdash captures do pass a `sites/` prefix value there.

## Abstract learning

`cases.json` argv patterns are a second contract beside `case.json` argv:
they must be checked against the recorded argv (and the production call that
replays them), not only against the capture command that produced them. A
slot added by analogy to a sibling pattern (`{prefix}` copied from the emdash
capture) silently dead-ends replay. Fleet-replay's `d1`/`d1 execute` patterns
and any new capture declarations should be diffed token-for-token with both.

Applied 2026-11-18 by fecbd0431b: replay refuses a declaration that does not match its recording

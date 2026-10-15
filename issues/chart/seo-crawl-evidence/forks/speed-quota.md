# Speed quota

## Question
Q5. When Google's daily quota runs out with pages left unmeasured, does the audit wait for resume before it can complete, or complete with those pages marked `quota_exhausted` and resumable?

### Carries
- [page-speed-source](page-speed-source.md) Taken 4a.

## Findings
- B: hold completion until resume. Exhausted quota is a collection limit, not a finding about each page (`rebuttal-speed-B.md` X1).
- C, A: deliver with reconciled counts and `quota_exhausted` per remaining URL. Hold only the full-coverage claim, since the daily reset is outside our control (`rebuttal-speed-C.md` X1).
- Real quota limits come from the Cloud console after the key exists. No number is assumed (C).
- CrUX API docs (https://developer.chrome.com/docs/crux/api, checked 2026-10-13): "limited to 150 queries per minute per Google Cloud project, which is offered without charge". You can't pay for more, and no daily cap is stated (A).
- PSI API: third-party sources cite 25,000 queries per day and 400 per 100 seconds with a key (unlighthouse.dev rate-limits page, checked 2026-10-13). Google's own page lists no number, so the console value is proven after the key exists (A). At 2 calls per page that's about 12,500 pages a day, against 156 pages on the #219 site.

## Taken
Operator 2026-10-13: "5 - what are the daily limits?", then after the limits were shown: "5a". 5a: when quota runs out, the audit completes with each unmeasured URL marked `quota_exhausted` and resumable, and the report shows measured and expected counts per strategy. A later resume calls only the unfinished URLs of the same run and never repeats finished ones. The full-coverage claim is withheld until every slot is measured.

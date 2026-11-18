# Final-shape check brief: site-output-signal, round 2 (Q1 to Q4), slot B

You are slot B. A adopted repairs from round 1 (slots/final-check-{B,C,D,E}.md). Several add a mechanism, so they get one more focused check. Q5 (#682) is parked on a late paid-recording need (B's Q5 finding) and is not checked.

## Read

Sections Taken only, in:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/forks/hero-photo-width.md (Q1)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/forks/consent-ad-signals.md (Q2)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/forks/headers-cache-region.md (Q3)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/forks/pagespeed-lcp-diagnosis.md (Q4)

New mechanisms to check most closely:
- Q1: inline `max-width: min(100%, <W>px); max-height: <H>px`; lazy `sizes` keeps `auto`.
- Q2: `ad_signals: true` forces `consent.required`; stored choice = scope shown + accept/reject; behavioural proof in `verify-script-execution.js`; restore check only when ads are on.
- Q3: adoption by shape; one exported refusal check shared by writer and verifier (set or detach Cache-Control not provably disjoint from `/_assets/`, foreign `/*` setting a region header, any file in `public/_assets/`).
- Q4: element and subparts null independently.

## Task

Per fork, answer "holds" or list each defect: the line, why it breaks, path:line or source with URL and date, and the smallest repair. Only defects in the round-2 text count; do not repeat a round-1 point the repair already closes. Mark low-confidence items.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges.

## Return

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/slots/final-check-2-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/site-output-signal/slots/final-check-2-B.md"

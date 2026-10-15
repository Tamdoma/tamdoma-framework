# Field origin

## Question
Q6. When CrUX has no data for a page, does the audit also show the whole site's (origin) field data, labelled as site-wide, or only `no_data` for that page?

### Carries
- [page-speed-source](page-speed-source.md) Taken 4a.

## Findings
- CrUX can have no data for a URL or an origin (CrUX API guide, checked 2026-10-12) (B).
- C, A: show labelled origin data, never presented as that page's measurement. For low-traffic sites it's often the only field signal.
- B: extra scope. Per-page `no_data` already meets the destination.

## Taken
Operator 2026-10-13: "6a". 6a: when CrUX has no URL record, the page keeps `no_data` and the report also shows the origin's field data once per run, labelled site-wide and never presented as that page's measurement, with its collection period. When the origin also has no record, the report states that.

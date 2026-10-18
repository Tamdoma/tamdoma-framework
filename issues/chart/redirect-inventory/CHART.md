# Chart: redirect-inventory

## Destination
The redirect-continuity inventory builds from a real crawl of a static site: it reads a crawl CSV with a BOM, keeps only HTML pages and PDFs with a visible count of excluded rows, handles URL fragments, and crawls with a chosen approved profile, proven on one real crawl.

Route: lifecycle. Two leaves:
- inventory-projection (#267 part): shared parser, HTML and PDF filter, anchor and hashbang handling, collision diagnostics, recorded summary. Local, transferred.
- run-binding (#267 rest): approved profile selection and binding to the run pull returns or a named run. Transferred 2026-10-18.

## Forks taken
- [Crawl input](forks/crawl-input.md): anchors map to paths, hashbang routes reported, counts in the recorded summary, profile forwarded and run bound without latest.json. A's pick in autopilot.

## Open forks
None.

## Fog
None. technical-audit-v1 renders JavaScript (see Crawl input Taken).

## Off route
None.

## Pending steps
- G2 granted 2026-10-18: one SSH `--help` capture and one real crawl of https://modernmedicalfl.com/ with `technical-audit-v1 --export-tier full`, shared with seo-crawl-exports. Operator 2026-10-18T06:10Z, verbatim: "Q1 one, Q2 yes, Q3 1a, G1 yes, G2 yes, G3 yes, G4 yes, G5 later, G6 yes, G7a yes, G7b later. Just make sure to delete the throwayas carefully when youre done. I want to keep my cloudlfare account fully clean." Next: A runs it, then drafts run-binding. Used 2026-10-18T06:33Z, run 2026-10-18T06-33-38Z-6fcb2760.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- Transferred 2026-10-18 at origin/main 481c0bf0f: `issues/open/redirect-inventory/` (EPIC.md) with inventory-projection, sources []. Leaf review by B ([leaf-review-B](slots/leaf-review-B.md) F1 applied, [leaf-final-B](slots/leaf-final-B.md) agree).
- Transferred 2026-10-18 at origin/main f465760d6: run-binding (#267), blocked-by inventory-projection. G2 crawl recorded in [crawl-input](forks/crawl-input.md) Proof records. B review F1 applied ([run-binding-review-B](slots/run-binding-review-B.md)), final check "agree" ([run-binding-final-B](slots/run-binding-final-B.md)). Gaps empty, no collisions.
- Usage unmeasured: chart-usage fails on seats.yaml seat C with a null session.

Handed off 2026-10-18

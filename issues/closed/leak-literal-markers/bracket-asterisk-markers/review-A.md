# Review A: bracket-asterisk-markers

- Base: `aa306706b1` — reviewed head: `5420669fcb` (commits e017b03154 test, 5420669fcb product)
- Date: 2026-11-21. Blind initial review; peer review not read.

## What was checked

- Diff vs plan D1–D6: `blankLiteralMarkers` in `collectPatternFindings`, matched pairs only, equal-length spaces, `bold-leak`/`italic-leak` only; positions and snippets read unblanked decoded text (D2 holds — `lineColumn(original, offset+index)`, `snippet(decoded, index)` unchanged, mask is length-preserving).
- Brief done-criteria 1–4 vs tests/proofs: all nine criterion-1 inputs asserted; criterion-2's six retained-behavior cases asserted including exact `italic-leak` at line 1 col 8 with unblanked snippet; criterion 3 by both existing gate self-tests; criterion 4 by the contract-doc case.
- Design exclusions respected: no comment-handling, no `hasDataConsentReject`, no kit files, no delivered-prose edits, no `verification-gates.json` changes.
- `Test-Change` trailer duty: the only test-path file is new, so no trailer required (B judges trailer listing anyway).
- Live edge run on the head (read-only `bun -e`, no covered op): `(*)italic(*)` → `[]`; `a(*)b(*)` → `[]`; `*x* (*) *y*` → two `italic-leak` at cols 4,12; `[(*) a (*)]` → `[]`; `(**)x(**)` → `[]`; `(*italic*)` → `italic-leak` (real emphasis inside parens still reports); `[*] literal [*] and *real*` → `italic-leak` at 24; `(*) (*)` → `[]`. All consistent with pick 1a: an asterisk run alone in a pair is a marker; text or emphasis inside mixed pairs is unaffected.
- Evidence chain: plan's recorded reds (`planned-red-main`, `break-mismatched-pairs`, `break-mask-all-rules`) match the planned condition checks; implement kept outputs cited (`criterion-1-2-walker`, `criterion-3-astro-gate`, `criterion-3-pitch-gate` all exit 0); `akrogon verify` receipt green on `5420669fcb`.
- Count audit: no grants, no paid or live operations; nothing to count.
- AREA.md files: none touched, none made stale; documented-behavior check — `markdown-leak-walker.md` is the only behavior page and the new bullet matches the shipped rule and named limits.
- Model-choice audit: no gate, check, test or driver step in the diff decides on model-written text or a count standing in for a choice. The doc-content case asserts literal contract markers (`(*)`, `[*]`, `dostava*, povrat*`, `5*4*3`) — text that runs literally, a function check, not a model-choice proxy.
- Report: changed files, commands, per-criterion proof with commits, limitations all present; no material gaps.

## Findings

None.

Fixes: none. Nits: none. Operator actions: none.

## Verdict

ready — all four done-criteria proven on the reviewed head by the plan's named commands; diff matches locked design and exclusions.

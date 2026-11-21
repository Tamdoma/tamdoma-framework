# Report-Only CSP looks unfixed in the re-crawl (#791)

## Question

This round settles whether the audit learns to see a Report-Only CSP header, or stops recommending a step the crawl cannot confirm.

### 1 · What should change?

Screaming Frog's missing-CSP filter "only checks for existence of the header", the enforcing `Content-Security-Policy` one. A site that follows the plan's advice and ships `Content-Security-Policy-Report-Only` first stays "missing CSP" on every URL. No framework text recommends Report-Only; the triage model wrote that step. Report-Only enforces nothing, so "enforcing header missing" stays true.

Research: better-than-training · Screaming Frog tabs guide, security filters, fetched 2026-11-21 (D); SF v14 release on HTTP header capture (B); `integrations/seo-spider/docs/spider-config.md` profile change rules · capture needs a GUI profile change on the crawl host · made wording the recommendation.

- **1a (recommended)** Change the triage missing-CSP row: the crawl sees only the enforcing header, a Report-Only stage cannot be confirmed by re-crawl and does not clear the finding, and the plan names a direct header check for that stage. The finding clears when the enforcing header ships. Cost: the uncovered part of the seed's wish (the crawl telling the two apart) is recorded Off route; rides the same re-record as #790.
- **1b** Turn on header capture in the crawl profile and read Report-Only from the export. Cost: a person edits the profile in the GUI on the crawl host (a human-only step before the leaf), a new digest invalidates every recording's profile match, header columns land in `internal_all.csv` for every reader, the export name is unconfirmed, and the warning count stays the same anyway (D P5).

Pitfalls avoided: the triage model may still invent a crawl-based check; the reviewing seat reads the re-recorded plan (model's choice, read on the L7 recording).

Reply `1a` or `1b`.

Challenge check: B prefers capture because only it lets the crawl credit rollout (B map F4, rebuttal R5). Standing dissent.

### Carries

Signposts 4a, 7a. Map F4; rebuttals B R5, D P5. Needs row N9.

## Findings

Merged notes: slots/map-merged.md F4. Final-shape check: slots/final-shape-B.md, slots/final-shape-D.md.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-21, not operator words: 1a.

The missing-CSP row in `spider-findings-triage.md` says the crawl sees only the enforcing `Content-Security-Policy` header, that a `Content-Security-Policy-Report-Only` stage is not confirmed by a re-crawl and does not clear the finding, and that the plan names a direct response-header check for that stage; the finding clears when the enforcing header ships. #791 is a partial match (B F4): the leaf does not carry it in `sources`; it stays open on GitHub with its uncovered part (a crawl crediting a Report-Only stage) under Off route. Needs row N9 is no longer consumed.

Reason: signposts 4a and 7a; the false thing on main is the plan step the crawl cannot confirm (D P5); capture needs a person's GUI profile change on the crawl host, a new digest that unmatches every recording, new columns in `internal_all.csv`, and still leaves the warning count unchanged. Rejected: 1b capture; custom extraction (HTML only); suppressing CSP rows (no signal). Standing dissent: B prefers capture, the only option that lets the crawl credit rollout.

Drawing kept: none.

Correction 2026-11-21, A (leaf review B F5, D G7): no keyword grep over the skill folder (committed recordings mention Report-Only and stay as recorded); the row is read by the seat, and the model's wording is recorded on the held re-record's `triage-inventory-rows` case.

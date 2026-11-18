# Combination and seeding, merged (A, B, C, D), 2026-11-15

Sources: slots/combo-{A,B,C,D}.md, slots/combo-measurements.md. No rebuttal round.

## Combination
- SERP lists: blepsis headed browser, Bash loop with fixed eval JS, output redirected to a file, no model (A,C,D). B: person-observed searches instead.
- Competitor marking: smart model once per client over hosts, titles, map pack (A,B,C,D).
- Competitor content: existing DataForSEO `content-parsing`, competitor pages only, headings taken by script from markdown (A,B,C,D). Competitor sites then see DataForSEO, not the operator (D). Empty returns stay missing (C); B: never send a URL that blocked the process to another provider to get around the block.
- Volume: new thin `search-volume` command, $0.09 per office (A,B,C,D). GBP: `business-info` (A,B,C,D).
- Haiku: nothing routine in page selection (A,C,D); C keeps it only as repair if Google's layout breaks the fixed JS; B optional.
- Estimate per client, one office: about $0.10 to DataForSEO plus one smart-model call, 2-3 min (A,C,D; unmeasured as a whole).

## Seeding
- Chrome 136+ ignores remote debugging on the default user-data dir (Chrome blog, Will Harris, 2025-03-17), so seeding must be a copy (A,B,C,D).
- `CDP_PROFILE_DIR` stays the target; add one variable for the source profile folder, set per person (A,C,D).
- New command beside `blepsis migrate`, which already refuses while anything uses the dirs; refuses while the source Chrome runs (C,D).
- Allow-list copy: `Local State`, cookies, `Preferences` only (C,D; A also history, local storage). Never Login Data, Web Data, sync, extensions, sessions (A,C,D).
- Cookies decrypt for the same OS user and browser brand on Linux and macOS (macOS may prompt); Windows app-bound encryption likely breaks it, so sign in by hand there (C,D,B).
- Re-seed manually only, when signed out or a consent page returns (C,D).
- Seed a secondary work profile with no bank or mail sessions, not the main personal one (C,D). The loop loads Google URLs only, since the copy holds live sessions (D).
- B: no copying; a fresh dedicated dir with manual sign-in; a signed-in profile adds account exposure and does not change Google's policy.
- Proof: 3 phrases seeded vs unseeded vs saved run1; if unseeded already passes with no block, do not seed (D). List the seeded folder to confirm only allow-listed files (D).

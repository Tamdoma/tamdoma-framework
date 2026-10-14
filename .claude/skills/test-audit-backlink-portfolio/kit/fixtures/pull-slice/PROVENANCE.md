# pull-slice provenance

- Source path (read-only, never edited): `/home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z/raw/` — target `anchors.csv`, `referring-domains.csv`, `backlinks.csv` plus one competitor folder (`allamerican-nc-com`).
- One-shot writer: `make-slice.py` in this directory (committed, rerunnable for inspection only; its output is checked in).
- Date written: 2026-10-13, leaf `pull-rebuild-scripts`.
- Method: row-count trim (45 anchors chosen by bucket-class quotas, 60 referring domains, 60 backlinks, 30 rows per competitor file), then phrase and domain scrub. Every real domain, brand phrase, location, and handle maps to a consistent fake (`src-NNN.test`, `Fixture Heat`, `fixture-rival.test`, fake towns). Headers, empty cells, and number formats are preserved byte-for-byte; the writer aborts if any forbidden residual or unscrubbed hostname survives.
- `manifest.json` is synthetic and consistent with the scrubbed tokens; it is not the client manifest. `pulls[].cost` is null; no quota data is carried.
- Limits: proves normalize, classify, and cluster on real provider column shapes (real headers, unknown columns, empty cells, number formats, mixed encodings). It does not prove the current Ahrefs request or response profile, quota accounting, or the full-row distributions. Client folders and client analysis outputs are never proof of new writers.

## --run second (pull-slice-second)

- Date written: 2026-10-14, leaf `prior-pack-diff` (unit U3).
- Same writer: `make-slice.py --run second` reads the same source slice, applies the identical scrub, then mutates the post-scrub tables before writing the sibling tree `../pull-slice-second/`. Run-1 output bytes are untouched.
- Mutations (declared in `mutate_second_run`): drop the `Whole Home Generators` anchor row (run-1-only `generator` cluster); rewrite `Lakeside HVAC, AC Repair & House Generators | Fixture Heat` to drop the brand pipe (branded -> exact-match, joins `ac repair`); append `Furnace Repair Springfield FS` (run-2-only `heating repair` cluster); append `spam-src-101.test` to referring-domains and one backlink with anchor `buy backlinks cheap seo links` and `is_spam true` (`first_seen_link` 2026-10-10 lands inside run 2's 90-day toxicity window, so `flagged_hosts` gains the host); bump the competitor `src-074.test` anchor counts.
- Manifest: `run_id`/`pulled_at` advance to `2026-10-14`; `site_slug`, `target_url`, `target_site_tokens`, and `competitors` are identical to run 1.

# pull-slice provenance

- Source path (read-only, never edited): `/home/ivan/Work/mutual/United Comfort Group/Comfort First Heating & Cooling/seo/yourcomfortfirst.com/backlink-pulls/2026-06-08T12-30-20Z/raw/` — target `anchors.csv`, `referring-domains.csv`, `backlinks.csv` plus one competitor folder (`allamerican-nc-com`).
- One-shot writer: `make-slice.py` in this directory (committed, rerunnable for inspection only; its output is checked in).
- Date written: 2026-10-13, leaf `pull-rebuild-scripts`.
- Method: row-count trim (45 anchors chosen by bucket-class quotas, 60 referring domains, 60 backlinks, 30 rows per competitor file), then phrase and domain scrub. Every real domain, brand phrase, location, and handle maps to a consistent fake (`src-NNN.test`, `Fixture Heat`, `fixture-rival.test`, fake towns). Headers, empty cells, and number formats are preserved byte-for-byte; the writer aborts if any forbidden residual or unscrubbed hostname survives.
- `manifest.json` is synthetic and consistent with the scrubbed tokens; it is not the client manifest. `pulls[].cost` is null; no quota data is carried.
- Limits: proves normalize, classify, and cluster on real provider column shapes (real headers, unknown columns, empty cells, number formats, mixed encodings). It does not prove the current Ahrefs request or response profile, quota accounting, or the full-row distributions. Client folders and client analysis outputs are never proof of new writers.

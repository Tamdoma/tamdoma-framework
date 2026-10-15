# pull-slice-second provenance

- Second-pull sibling of `../pull-slice/`: same scrubbed rows plus a deterministic mutation table, modelling a pull taken one day later.
- Written by `../pull-slice/make-slice.py --run second` (same writer, same source, same scrub). Date written: 2026-10-14, leaf `prior-pack-diff` (unit U3).
- Mutations vs run 1 are listed in `../pull-slice/PROVENANCE.md` under `--run second`; they produce a removed cluster signature (`generator`), added signatures (`ac repair` regroup, run-2-only `heating repair`), changed bucket counts, a dropped flagged host (`spam-src-100.test` -> `no_longer_flagged`), a new flagged host (`spam-src-101.test`), and changed competitor anchor counts.
- `manifest.json` is synthetic: `run_id`/`pulled_at` = `2026-10-14`; tokens and competitors match run 1 byte-for-byte.
- Limits: same as run 1. Proves the run-2 diff dimensions (added/removed clusters, bucket deltas, flagged_hosts, benchmark values), not the Ahrefs request or response profile.
- `competitor-brand-names` additions (2026-10-15, unit W1a, hand-maintained outside `../pull-slice/make-slice.py`): second competitor folder `raw/competitors/fixture-rival-two-test/` mirrors run 1 (both competitors persist across runs), `manifest.json` gains the same second competitor record and pull line items, `brand_tokens` deleted from every competitor side `manifest.json`, and `site/target-vocabulary.yaml` carries `competitor_brands` for both hosts — the post-run-1 reuse state where extraction already saved `fixture-rival.test`.

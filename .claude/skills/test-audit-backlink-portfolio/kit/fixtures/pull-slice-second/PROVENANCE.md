# pull-slice-second provenance

- Second-pull sibling of `../pull-slice/`: same scrubbed rows plus a deterministic mutation table, modelling a pull taken one day later.
- Written by `../pull-slice/make-slice.py --run second` (same writer, same source, same scrub). Date written: 2026-10-14, leaf `prior-pack-diff` (unit U3).
- Mutations vs run 1 are listed in `../pull-slice/PROVENANCE.md` under `--run second`; they produce a removed cluster signature (`generator`), added signatures (`ac repair` regroup, run-2-only `heating repair`), changed bucket counts, a dropped flagged host (`spam-src-100.test` -> `no_longer_flagged`), a new flagged host (`spam-src-101.test`), and changed competitor anchor counts.
- `manifest.json` is synthetic: `run_id`/`pulled_at` = `2026-10-14`; tokens and competitors match run 1 byte-for-byte.
- Limits: same as run 1. Proves the run-2 diff dimensions (added/removed clusters, bucket deltas, flagged_hosts, benchmark values), not the Ahrefs request or response profile.

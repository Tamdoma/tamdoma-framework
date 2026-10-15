# Brief 3 — second-run pull slice (plan D5)

Worktree: use the checkout you were spawned in.
Leaf: prior-pack-diff. Wave 1, unit U3.

## 1. Goal

Extend `kit/fixtures/pull-slice/make-slice.py` with a `--run second` mode that writes `kit/fixtures/pull-slice-second/`: the same scrubbed slice with deterministic mutations producing a meaningfully different second audit. The spine's run-2 diff must show added AND removed clusters, changed bucket counts, changed toxic-tail `flagged_hosts` (some host flagged in run 1, absent in run 2), and changed competitor-benchmark values.

## 2. Acceptance criteria

- `python3 kit/fixtures/pull-slice/make-slice.py --run second` writes `kit/fixtures/pull-slice-second/{manifest.json,raw/anchors.csv,raw/referring-domains.csv,raw/backlinks.csv,raw/competitors/fixture-rival-test/*}` and nothing else; default invocation (no flag) still writes `pull-slice/`.
- Second manifest: `run_id` = `2026-10-14T00-00-00Z`, `pulled_at` a later timestamp; `site_slug`, `target_url`, `target_site_tokens`, `competitors` identical to run 1.
- Mutations are stated as data/table edits inside the writer (row swaps, count changes, first_seen shifts), deterministic, and still pass the writer's existing scrub assertions.
- Rebuilt consequences (verify by running the rebuild entry on a seeded temp run): at least one `cluster_signature` appears only in run 2's `cluster.csv` and at least one only in run 1's; bucket counts differ; at least one backlink row's first_seen lands inside the 90-day toxicity window on a host that looks toxic under `build-disavow.ts` rules so `flagged_hosts` differs — simplest reliable lever: mark one run-2-only source host with vendor spam signals (`is_spam` true / high spam score) so the toxicity tiering flags it.
- `pull-slice/PROVENANCE.md` gains a `--run second` section (mutations listed, date, leaf); `pull-slice-second/PROVENANCE.md` points at the same writer.
- The check that proves the consequences is a temp-tree rebuild: `bun scripts/rebuild-analysis-inputs.ts --manifest <tmp>/manifest.json` seeded from both slices, then diff `cluster.csv`/`classification.csv` — assert added/removed signatures exist. Run it, paste output. Do not commit a test for it.

## 3. Read-first

- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/make-slice.py` — the writer (quotas, scrubs, asserts).
- `.../pull-slice/manifest.json` and `raw/` — the base slice.
- `.../pull-slice/PROVENANCE.md`.
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts` — `cluster_signature` derivation, bucket rules (`refdomains`-counted), `build-disavow`/`toxicity` inputs it feeds.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` — what lands a host in `flagged_hosts` (Tier 1-3 in-window).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owned: `make-slice.py`, new `pull-slice-second/` tree, `pull-slice/PROVENANCE.md`, `pull-slice-second/PROVENANCE.md`. Disjoint from U1/U2. Files under `fixtures/` are test-matched: each added/changed path needs a `Test-Change:` trailer naming it (one per file) in the commit's trailer block.

## 5. Do-not

- Do NOT edit `pull-slice/` output bytes (run-1 recording depends on them); manifest/docs edits OK.
- Do NOT touch spine test, recordings, scripts or docs outside this brief.
- Mutations must not weaken scrub assertions or reintroduce real domains/brands.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Add `--run second` plumbing + mutation table to `make-slice.py`.
2. Generate `pull-slice-second/`; eyeball headers/empty cells preserved.
3. Seed two temp runs (`seo/x/backlink-pulls/<run>/raw` + manifest) from both slices; run `rebuild-analysis-inputs.ts` on each; compare `cluster.csv`, `classification.csv`; run `build-disavow.ts` if needed to sanity-check `flagged_hosts` differs. Paste outputs.
4. Write provenance sections; commit with trailers.

Advisory size: ~1 script + generated tree + 2 docs, under 30 turns.

## 7. Commands

- `python3 .claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/make-slice.py --run second`
- `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <tmp run manifest>` on both seeded runs; paste `cluster.csv` diffs.

## 8. Done-when, evidence and report

Second slice committed with provenance; rebuild comparison pasted showing added/removed cluster signatures and changed bucket counts. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

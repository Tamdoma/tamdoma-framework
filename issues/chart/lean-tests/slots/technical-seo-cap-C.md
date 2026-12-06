# Fork notes: technical-seo-cap (slot C)

## Q1: How `technical-seo-spine` moves on

**(1) Pick: (a) Recover to `merge` now + follow-up leaf for the four CSVs (joining `verify-area-collapse` `blocked-by`).** `technical-seo-spine` is clean at `39d03031a1` with B's acceptance on C1/C2/C4/F1/F2, audited `Test-Change` trailers, and a green `cheap` receipt (`verify-runs.jsonl`, 2026-12-06T03:03Z). The four CSVs match `main` byte-for-byte, so landing ships the new spine and ~5.7 MB of trims immediately without editing emitted contracts (dated chart exception until the follow-up lands). **Cost:** One tiny leaf + adding it to `verify-area-collapse` `blocked-by`. **Exact recovery commands:** `akrogon phase technical-seo-spine merge` (slot-less operator recovery from `failed`, legal in `routing.ts`, passes `phase.ts` `moveGuards`), then `akrogon next` if needed.

**(2) Rejected:** **(b) Retire/re-slug** wastes B's completed review across 42 paths and delays the spine for zero technical gain. **(c) Permanent exception (~7.25 MB)** breaches `fixtures 3a` and operator intent when gzip cuts checkout size by 94.6%.

**(3) Evidence:** `technical-seo-spine/` (`brief.md`, `state.yaml`, `review-B.md`, `criterion3-evidence.txt`), worktree `39d03031a1`, `verify-runs.jsonl`, `akrogon/src/phase.ts`, `routing.ts`, `merge-issue/SKILL.md`, `verify-area-collapse/brief.md` (Criterion 5).

**(4) Pitfalls & removals:** `verify-area-collapse` Criterion 5 rejects >512 KiB CSVs -> block `verify-area-collapse` on the new leaf and list it in `Consumes`.

**(5) Missing question:** Should the follow-up leaf wait on `shared-workflow-trim-area` (owns `test-audit-technical-seo/test/`) to avoid conflicts and editing soon-deleted tests?

## Q2: Compact form for the four CSVs

**(1) Pick: (i) Gzip the four CSVs (`*.csv.gz`) in-tree and gunzip only in a shared test/capture staging helper—no production script changes.** All six code readers (`ingest-spider-findings.test.ts`, `seo-findings-ingest.test.ts`, `sitemap-membership.test.ts`, `pack-selection.test.ts`, `validate-handoff-schema.test.ts`, `technical-pack-selection/scripts/capture.ts`) already `cpSync`/`copyDir` the bundle to a temp dir. Gunzipping `*.csv.gz -> *.csv` during staging keeps `ingest-spider-findings.ts`, `map-sitemap-membership.ts`, and `manifest.json` unchanged, preserves byte-identical output (21,888 findings, 384,607 expects, zero paid recapture), and cuts checkout/worktree/release size from **7,249,308 B to 388,051 B** (`gzip -9`: G2B 89 KB + 257 KB; hook crawl 21 KB + 21 KB—all under 512 KiB). **Cost:** One ~20-line `node:zlib` helper + updating six callers and `INDEX.md`/`PROVENANCE.md` (historical `.git` blobs stay regardless, same as (ii)).

**(2) Rejected:** **(ii) Coherent page subset** breaks `technical-pack-selection`'s paid recording match (`fixtures 1a` forbids hand-patching) and alters findings/expectations. **(iii) Other (`zstd`/synthetic)** adds dependencies or breaks crawl/recording fidelity.

**(3) Evidence:** Measured `gzip -9` on `39d03031a1`; reader grep across `.claude/`.

**(4) Pitfalls & removals:** `seo-findings-ingest.test.ts` runs `existsSync(join(G2B, "raw", ...csv))` pre-copy -> accept `.csv` or `.csv.gz` (or check materialized dir). Keep `manifest.json` naming `.csv` for Screaming Frog parity.

**(5) Missing question:** Confirm `ingest-recording.test.ts` and `stop-recordings.test.ts` need no edit (they read recorded outputs, not raw CSVs).

## New leaf done-criteria (`technical-seo-fixture-gzip`)

1. Four link CSVs replaced by `*.csv.gz`; every file under both fixture roots ≤512 KiB (zero `verify-area-collapse` Criterion 5 exceptions).
2. One `node:zlib` helper materializes `*.csv.gz -> *.csv` into temp copies for all tests and `capture.ts`; production scripts and `manifest.json` unchanged.
3. Byte-identical `ingest-spider-findings.ts` output (matching sha256) before/after on both bundles; `test:technical-page-inventory`, `pack-selection.test.ts`, `validate-handoff-schema.test.ts`, and `capture.ts` prelaunch pass with unchanged expect counts.
4. `INDEX.md`/`PROVENANCE.md` record `.csv.gz` storage; `Test-Change` trailers cite this leaf.

# technical-seo-cap, merged notes (B, C, D), 2026-12-06

Sources: technical-seo-cap-B.md, -C.md, -D.md.

## Q1: converged (a) (B, C, D)

- Land the reviewed trims now with slot-less operator recovery `akrogon phase technical-seo-spine merge` (`--check` answers ok, 2026-12-06). The four CSVs equal main byte for byte (B F2, C, D), so the repo grows by nothing. The merge still needs the `Test-Change` guard and a green merge verify (B).
- Criterion 3 is recorded as unmet with a dated, temporary exception for the four paths, not as passed (D, B cost).
- A new leaf compacts the four files. It is blocked by `technical-seo-spine` (D) and joins `verify-area-collapse` `blocked-by` (B, C, D).
- Rejected (b): it repeats plan, implement and review for commits already reviewed (B, C, D). D keeps (b) as the fallback if even a temporary exception is refused.
- Rejected (c): fixtures 3a allows exceptions only for walk-control or N1-waiting readers, and all four files can meet the cap (B, C, D).

## Q2: converged (i) (B, C, D)

- `gzip -n -9` per CSV, unpacked only when tests or capture scripts stage a bundle into a temp folder. Product scripts and `manifest.json` stay unchanged (B F4: `source_file` names `all_inlinks.csv`; C, D).
- Measured sizes: 7,249,308 -> about 386 KB, each file under 512 KB. Round trip reproduces the main blobs exactly (D).
- Rejected (ii): findings change by design and the paid technical-pack-selection recording loses its staged input (B F5, C, D).
- Rejected: splitting files into chunks keeps the checkout weight (D); zstd adds a dependency (C).

## Pitfalls and what removes each

- P1. Gzip shrinks the checkout and release by about 6.9 MB, not git history or clone size (B, D). Removed by saying so in the exception line. No history rewrite.
- P2. `capture.ts` and G2B's `capture-page-inventory-ingest.ts` `stageBundle` stage raw files (C, D). Removed by unpacking at staging, proven by staged hashes before any agent launch, with no paid run.
- P3. Gzip stores a timestamp (B). Removed by `-n`.
- P4. Gzip could hide any oversized fixture from the cap (B). Removed by naming these four files only.
- P5. `seo-findings-ingest.test.ts` checks `existsSync` on the raw `.csv` before copying (C). Removed by checking the staged folder.
- P6. The negative case that deletes a staged `all_inlinks.csv` must still fail. No automatic unpack on read (D).

## Open questions

- M1. "Repo small": checkout or clone (B, D)? Gzip helps only the checkout. A's reading: the operator's goal is the working tree and test data, as fixtures 3a counts tracked files. No history rewrite.
- M2. Does the exception need the operator's explicit word (B)? The operator delegated: "consult with c-framework and keep it moving".
- M3. `shared-workflow-trim-area` judges cases in the same test files (its design line 206). Should the new leaf wait for it (C)?

## Rebuttal corrections (slots/technical-seo-cap-leaf-review-B.md, -C.md, -D.md)

- The `gzip -n -9` total is 387,985 bytes (C, D). B's `-9` without `-n` gives 388,051.
- P2: `capture-page-inventory-ingest.ts` `stageBundle` was D's find, not C's.
- Q1: the recovery requeues the leaf into merge. It does not land it (D).

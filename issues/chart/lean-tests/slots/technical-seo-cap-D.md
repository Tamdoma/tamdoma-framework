**Q1. Pick (a), conditional on an explicit, temporary exception for these four paths.** Record that criterion 3 is unmet, not passed. Hand off a compact-fixture leaf blocked by `technical-seo-spine`, add it to `verify-area-collapse.blocked-by`, then have the operator run from the framework checkout:

    akrogon phase technical-seo-spine merge

No `--slot`, no `merged`: this re-enters the queue, not proof of landing (merge-issue, “Phase calls on a merge leaf”). Cost: two lands and the existing oversized files remain until the second. The failed worktree is clean at `39d03031a1`; its three commits are present, review-B closed F1/F2, and all four originals match main. Reject (b) if the exception is approved: it repeats handoff/review of the repaired spine. Use (b) if even a temporary exception is refused. Reject (c): collapse criterion 5 has no permanent SEO exception, and all four files can meet the cap.

**Q2. Pick (i): deterministic gzip per CSV, inflated only when staging a fixture.** My in-memory round trip on the failed head reproduced all four main blobs exactly: G2B compressed to 88,710 and 255,037 bytes; hook crawl to 20,592 and 21,486. Total: 7,249,308 → 385,825 bytes. This reduces checkout size, not existing Git history. Cost: local decompression and changes to staging callers. Reject (ii): it changes findings and invalidates the recorded capture input. Reject splitting CSVs into chunks: it retains their checkout weight and still needs reassembly.

**Follow-up acceptance:**

1. Replace only these four source CSVs with gzip files below 512 KiB. In a private staging directory restore the original filenames and bytes; compare hashes against the four baseline Git blobs. Keep production ingest, manifest names, expected outputs and recording stamps unchanged.
2. Compare complete real G2B ingest output before/after, not just counts. Run the existing ingest, sitemap, recording, stop and backlink pack-selection checks. Preserve the negative that deletes staged `all_inlinks.csv`; no automatic reinflation on read.
3. Check both capture paths without paying: G2B’s stamped `capture-page-inventory-ingest.ts:stageBundle` copies raw files, and technical-pack-selection’s `capture.ts` copies the hook crawl. Verify staged hashes before agent launch. Run `validate-handoff-schema.test.ts`: it checks every manifest filename exists under staged `raw/`. Update the fixture INDEX’s storage description. Do not edit replay-only readers just because their text names a recording.

**Missing decision:** does “small repo” mean current checkout or historical clone size? Only the former saving is demonstrated. Do not rewrite history or buy a new recording for this fix.

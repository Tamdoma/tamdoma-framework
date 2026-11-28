# Brief: copy-review-record

## What

- A record `<network_root>/00-network/copy-review.json` with a schema. Entries are keyed `<site>/<slug>` and hold the assembled body hash the review read (`pageBodySha256`, the `generation.body_sha256` definition), the review handoff id and the review log path. A newer entry replaces an older one.
- A seal command in `write-review-copy` is the record's only writer. It is run as the last step of the satellite lane's Exit, after `check-review-edit.ts check`. It hashes each page in scope from disk and writes entries for those pages only, edited or not. It refuses and writes nothing in these cases: `check` fails; the review log does not read `DONE` with complete coverage; a page in scope fails `checkPageEvidence`; the before record's scope differs from the handoff's `unit_ids`. With no record file it writes nothing, prints the reader's no-record line and exits 0.
- One exported reader beside `.claude/workspaces/seo/satellite-network/lib/body-binding.ts` takes the same arguments as `staleBodyBindings` and walks each site's current `weave-manifest.json` pages. It returns either "no record" (file absent, one printed line) or the pages whose current body hash has no matching entry.
- `check-review-edit.ts record` accepts satellite `--units <site>/<slug>,...`, resolved against the site's `04-content` files and `weave-manifest.json`, never `_content-manifest.yaml`. It stores the scope and a hash for every body. `check` reports a changed body outside the scope. `write-review-copy/SKILL.md` describes `unit_ids` for the satellite route, and `lanes/satellite.md` Process and Exit pass `--units` when it is set (C).

## Why

Verify repairs rewrote 118 of 249 bodies after the copy review, verify passed, and the build shipped them unreviewed (Tamdoma/tamdoma-framework#868). Nothing records which text a review read, so nothing can say that a page is due again. This leaf delivers the record, its writer and its reader. `verify-reviews-repairs` turns on the refusals that use them.

## Done-criteria

1. With a record present, a satellite review run seals entries at the assembled body hashes for every page in its scope, edited or unedited, and leaves pages outside the scope unchanged. Proof: one deterministic test at the seal's CLI boundary on a synthetic network, using real `check-review-edit.ts` and `assemble-page.ts`.
2. The seal writes nothing and exits non-zero on each of these: a failing `check`, a log that is not `DONE` or not complete coverage, a page failing `checkPageEvidence`, and a scope that differs from the handoff's `unit_ids`. With no record file it writes nothing, prints the no-record line and exits 0. Proof: the same test, each a deliberate break.
3. After a seal, the reader returns exactly a page that was reassembled with a changed body. It does not return a page whose meta description alone changed, or an untouched page. It returns a page with no entry as due, and "no record" when the file is absent. Proof: the same fixture.
4. A satellite `record --units` over two of four pages stores the scope and every body's hash. `check` then reports an edit to an out-of-scope page and passes an edit to an in-scope page. An unknown `<site>/<slug>` fails at `record`. Proof: one deterministic test at the `check-review-edit.ts` CLI boundary (B,C).

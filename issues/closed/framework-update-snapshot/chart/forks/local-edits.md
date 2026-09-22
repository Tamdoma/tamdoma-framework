# Local edits

## Question
Q3 What happens when a consumer has committed edits to framework-owned files?

### Carries
Operator: "there is no upstream writing. Everything is done through the /seed-issue mechanism." tamdomasource push is `no_push://tamdomasource` in every consumer.

## Findings
(B, verified A 2026-09-21) AACC carried six substantive machinery edits committed 2026-07-28 (deploy-core.ts, repo-provision.ts, deploy-core.test.ts, lens-review-worker.mjs, settings.json, content-quality-core.ts), blobs absent from framework history, discarded silently by `-X theirs` on 2026-09-21. /seed-issue (~/.claude/skills/seed-issue) posts unverified intake to akrogon.yaml issues_repo with gh, no code transfer.

## Proposed shape (pending)
The updater records the installed release SHA in one tracked line inside the owned set. Each run diffs HEAD's owned paths against that installed tree. Any committed difference stops with the file list, exit 2, and a message: run /seed-issue with the diff so the framework picks it up, then rerun with `--overwrite`. `--overwrite` prints the list into the commit body. No marker means first adoption: diff against the fetched release, same stop.

## Taken
Q3: "3a" (2026-09-21). Stop-and-list with the seed-issue pointer, `--overwrite` records the list in the commit body, installed-release marker inside the owned set. Foreclosed: silent overwrite.

## Findings, final check (2026-09-21)
(B, accepted by A) The marker is not in the release tree, so `--no-overlay` deletes it and a naive comparison reports it as a local edit. Shape: the marker is the one generated-metadata exception. Read it before checkout, exclude its path from the local-edit comparison and from the release-equality assertion, let checkout delete it, rewrite the installed SHA and stage it in the same update commit. No marker = first adoption.

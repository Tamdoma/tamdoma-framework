# Proposed final shape: ads-google-tag (A, under Full autopilot)

Read with the probe results in /home/ivan/Work/infra/tamdoma/framework/issues/chart/google-ads-tags/forks/ads-google-tag.md `### Charting proofs` (P7-P9).

1. (b) Own it. The native generator step emits one skill-signed tag `Google Ads - Config`, type `dest_aw`, `destinationId` = the record's `AW-<digits>` (prefixed), on the existing `all_pages` pageview trigger. No Init trigger (P7). (A,B,C; C's Init trigger dropped by P7)
2. Create order: the apply posts the `dest_aw` before any awct tag, and the Q4 pre-write check requires exactly one `dest_aw` carrying the record's ID in the import file. Mechanism is the leaf's choice (explicit config-tags-first order in `build`, not name sorting). (A,B,C; P9)
3. Duplicate halt: `configTagId` reads `destinationId` for `dest_aw`; the `DUPLICATE_GOOGLE_TAG` block also halts on a foreign unpaused `dest_aw` or `googtag` whose ID equals the record's `AW-<digits>`. No new halt code. Foreign `dest_aw` for another AW ID is ignored. (A,B,C; P9 shows it is the only guard)
4. `contentDiff`: the existing one-config-tag count stays keyed on the measurement ID; a second count requires exactly one active `dest_aw` for the record's AW ID when `method: native_tags`. (B,C)
5. gclidw stays (lock and signpost 6a name Conversion Linker), despite Google saying a page-wide destination tag makes it unnecessary (B X1).
6. The leaf's own live proof records the created container path before any other write and verifies absence (404) after, since a killed process skips in-process cleanup (interrupted run in the proofs).
7. Declined arm: whether the Tag Manager console adds a `dest_aw` on manual import is unproven; with (b) the import file already holds the owned `dest_aw` first, so the arm does not depend on it (B X2). `outputs.json` lists `dest_aw` among `tags_created` through the existing own-resource listing; no new field (B X3).

Answer with disagreements only, each with evidence, or "no disagreement". Under 25 lines.

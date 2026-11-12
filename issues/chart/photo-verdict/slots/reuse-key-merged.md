# Merged notes, fork reuse-key

A, 2026-11-12, from slots/reuse-key-B.md, reuse-key-C.md, reuse-key-D.md and A's own notes, HEAD 25b9ba5ad3. Slot tags cite only lines that slot wrote.

## Q1 Reuse key

Judge inputs and their record today (A,B,C,D): image bytes via `asset_href` (`/assets/<slug>.<sha256(source)[0:16]>.<ext>`, verify already compares full dist and source bytes); `url_path` on the verdict; `page_kind` on the sitemap row only; `placement` and `target` on the `06-images/photos.json` entry only; page body via `photos.json._content_hashes[page]` (sha256 of the body at placement; the build halts `PHOTO_PLACEMENT_STALE` on a mismatch, so on a built site it equals the current body) (A,C,D); rule via `rule_version`. Provenance has no record anywhere; it reaches the judge only through bytes and page (A,B,C,D). `build_record_hash` changes every rebuild through `built_at` (B,C,D).

Options:
- K1 bytes (`asset_href`) + `url_path` + `page_kind` + `placement` + `target` + page body hash + rule, hashed into one verdict field stamped by the records writer, never by the judge (A,C,D). Cost: a copy edit on a page re-judges that page's photos.
  - rule as `rule_version` (C) or as the rule text itself, which removes "text edited, version not bumped" (D). A: text.
  - separate fields per input rejected: four fields and comparisons for the same result (D).
- K2 as K1 but the full emitted page HTML hash instead of the body hash, plus `decorative` and the full image sha256 (B). Cost: a chrome, design or sibling-photo change on the page re-judges; a renderer change re-judges every page (A,C,D reject on that ground).
- K3 bytes + `url_path` + `rule_version` only (C and D at the map; both moved off it here): misses a move into another section, a `page_kind` change and a claims edit (B,C,D).
- K4 build, dist or capture hash in the key: changes on every rebuild or any site-wide repair, so nothing is kept (A,B,C,D).
- Model id or policy epoch: rejected by all four; a deliberate re-judge is a rule change (A,B,C,D).
- Legacy records without the field: parsed, never carried, judged once more, then stamped; no backfill from today's files (A,B,C,D). C: a backfill assumes the context never changed, the thing the key checks.

Evidence: A, read-only `gh api` on MDConsultingNY/new-beauty-company-aesthetics, 2026-11-12: for all 10 reported flips, the pass commit and the fail commit hold the same `asset_href`, `rule_version`, entry `page`, `file`, `placement`, `target` and `_content_hashes[page]` (script and output in fork Findings). K1 would have kept all 10. K2 unverified on the consumer (built HTML is not committed there; not checked).

Pitfalls: a kept wrong pass stays wrong; deliberate re-judge is a rule change or a re-placed photo (A,B,C,D). A photo visibly broken on the rendered page is a P1 finding, judged every round; reuse covers `photos[]` relevance verdicts only (B,C,D). Matching only within the same site's prior review (B,C). Matching by key, rebound to the current `entry_index` (A,B,C,D).

## Q2 Enforcement

Shared ground (A,B,C,D): the reviewer overwrites `site-review.json`, so prep must snapshot the matching prior verdicts before dispatch; verify recomputes every key and checks each carried verdict equals the snapshot, refusing `PHOTO_VERDICTS_INVALID`; on resume the snapshot from the original prep stands (B,C), since a snapshot rebuilt after a finished unit overwrote its review proves nothing (B).

Options:
- E1 script merge (B,D; A): the records writer adds the snapshot's carried verdicts, replaces any reviewer verdict for a carried entry, stamps the key, and for a carried fail adds the photo finding and sets `result: fail`. Reviewer text says judge only uncarried photos. Stability then holds even if the reviewer ignores the text (D). Cost: writer gains merge logic.
- E2 reviewer copies carried verdicts verbatim, writer stamps the key, verify checks equality (C). Keeps `site-review.json` content authored by the reviewer as today. Cost: the variable judge stays in the carry path; a bad copy costs a spent round (B,D).
- E3 script merge with no text change: reviewer still judges every photo and the writer discards its answer for carried ones. No model-facing change, so no paid proof (A raises it; no slot picked it). Cost: tokens spent on every carried photo, two answers per photo, the Destination's "not asked again" dropped.

Snapshot location: per site `08-review/photo-carry.json` (C), per site under `08-review/capture/` (D), inside network `08-review/request.json` (B, no new file). D rejects the capture manifest (shared with deploy and EmDash lanes, feeds the fingerprint).

Model-facing (A,B,C,D): `test-rendered-satellite-batch/SKILL.md` Turn 1 and `batch.reads`; `rendered-satellite-review.md` Step 3 Photos paragraph, the input description and the "old verdict is never reused" sentence; the snapshot as a new judge input. Needs one fresh paid review unit (one site, one carried and one new photo) under N1. Script half provable with no model call (A,B,C,D), including a replay of the anonymized consumer rounds (N6).

Pitfalls: a site whose photos are all carried still runs its unit for P1 (C). Key function home must avoid import cycles (records needs photos and sitemap fields gathered in dev-render and capture code) (C): open for the plan. A carry entry naming a gone entry refuses, never skipped (C).

## Q3 Halt naming

All four: name every photo finding in the round, one line per photo, when the photo halt fires; keep today's precedence (the first failing site decides page-content versus photo); same code, same condition, so not a change to what blocks (A,B,C,D). D adds `asset_href` per line; B dedupes identical targets. Only tests read the message, by included tokens (C).

## Points where slots differ

- Page context: body hash (A,C,D) vs full page HTML (B).
- Rule in key: text (A,D) vs version (C); B version.
- Who writes carried verdicts: script (A,B,D) vs reviewer copy (C).
- Snapshot location: per-site file (C,D) vs network request.json (B).

## Unasked questions raised

- The rule names "provenance context" no record carries (B,D). D: drop it from the rule, a model-facing rule edit and a separate decision.
- `PAGE_CONTENT_REPAIR_REQUIRED` also names only the first page (C).
- Should the carry change itself bump `rule_version`? No (C).

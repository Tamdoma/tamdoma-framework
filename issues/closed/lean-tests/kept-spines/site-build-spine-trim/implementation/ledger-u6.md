# Ledger U6 — media chain trim (media-intake spine + mockup-video + mockup-bundle)

Written 2026-12-04 by implement worker U6 at creation commit a68771f027cb807fdd90e9891556d4f9f59483f2.

## 1. Test trim ledger (criterion 1): 20 → 18 cases

Normalized junit diff vs `implementation/baseline/media-intake-spine.xml` (unique (classname, name) pairs, bun duplicates per-suite entries deduped) — exact:

DROP R-REC `stage 4: mockup bundle > no Write/Edit in a design-variant-batch transcript targets a binary extension` — transcript hygiene of the capture, not a pipeline outcome (plan §4.4, ledgered per design).
DROP R-REC `stage 5: video group > no Write/Edit in a design-variant-batch transcript targets a binary extension` — same class.

KEEP (no-op, already the collapsed single case each): stage-1 photo intake; stage-2 video intake; stage-3a audit gaps; stage-3a repair identity; stage-3a provenance collapsed tier case; stage-3b real assign incl. UNASSIGNED_PAGE refuse; by_page family; recorded template repair pre-assembly; two-member distinct fills; stage-4 collapsed tier case; stage-4 connected replay; stage-4 red arm; stage-4 walk folders (kept separate per plan §4.4 — distinct outcome class: mount isolation); stage-5 collapsed tier case; stage-5 connected replay; stage-6 map/publish/check/build; stage-6 brand lane; stage-6 red restore. 18 kept cases unchanged.

Count note: plan estimated ~14; the binding keep list in plan §4.4 drops only the two binary-write scans and keeps every other case (the collapsed tier cases were already single cases each; plan §4.4 explicitly keeps red arm and walk folders separate). Ledger rules the trim; after-count is 18.

After-run evidence: `check-u6-trim-green-*.log` (18 pass / 0 fail, junit), `check-u6-final-green-*.log` (same diff confirmed identical). Trim-time junit at run time: `/tmp/u6-trim-green.xml`; final: `/tmp/u6-final.xml` (paths ephemeral; diffs recorded verbatim above).

Also removed with the two cases: the `binaryWriteHits`/`BINARY_WRITE_EXTS` machinery and the now-unused `LENS_MOCKUP_CONTENT_TYPES` import; `binaryScan` field dropped from STAGE4_SESSIONS. No assertion weakened — every surviving case is byte-identical to baseline.

## 2. Deletion run ledger (criteria 2, 4)

Static scan: `git grep` over the tracked tree for folder/file names. Content readers of fixture bytes found: media-intake-spine.test.ts (session.json + transcript.jsonl envelope per stage dir; evidence walk.json; bundle server-logs; delivery trees), playback-probe.test.ts (regressions/*.html, delivery/pages, delivery/assets, evidence walk.json), e2e/mockup-video-playback.spec.mjs (delivery tree + evidence walk.json), recorder-proof-isolation.test.ts + driver-failure-mode.test.ts (fixture dir structure only — linked/real copies, content never read before the stub-claude failure), media-range-live.ts (delivery assets mp4, live-lane). mockup-bundle.test.ts, site-media-publisher.test.ts, context-acceptance-consumer-lock.test.ts, scratch-writer-isolation.test.ts, recording-driver-cleanup.test.ts, browser-owner.test.ts match the folder names only as scratch-prefix strings or comments — zero content reads (verified by grep, and by their green runs below). Record drivers (frozen, never run) delete and regenerate `recordings/`, `evidence/`, `delivery/` wholesale — capture inputs are the composition-spine/declared-surfaces trees, not these folders.

Deleted (nothing reads them):

- `recordings/mockups/` both folders (fit.txt, create.txt, handoffs/*.json ×2 each) — batch-lane evidence, no reader.
- `recordings/mockups-{prep,b1,b2,finalize}/hook-capture/` both folders (3 payloads per stage per folder = 24 files) — capture payload dumps, no reader.
- `recordings/mockups-{prep,b1,b2,finalize}/artifacts/` both folders — handoff.json, manifest.yaml, _batch-assignments.yaml, provenance.json, unit-specs/, video-uses.json, video-map.json, _mockup-notes.md, _photo-treatments.yaml, _variant-notes.md, variant provenance JSONs; no reader names any of them.
- `mockup-bundle/evidence/mockup-bundle/e2e/` both trace.zips + `.last-run.json` (criterion-5 named candidates: playwright traces of past manual runs, no reader) and `mockup-bundle/evidence/mockup-bundle/playwright.log` — same class, no reader.

Kept: all of `delivery/**` (frozen), `recordings/*/session.json` + stripped `transcript.jsonl`, `evidence/*/walk.json`, `mockup-bundle` evidence `server-logs/*.json` (spine walk-folders case reads them), `mockup-video/regressions/*.html` (playback-probe reads), both `README.md`.

Deletion-run evidence (every reader green after deletion, each through run-check):

- `check-u6-reader-spine-*.log` — media-intake-spine.test.ts 18 pass / 0 fail
- `check-u6-reader-mockup-bundle-test-*.log` — 14 pass / 0 fail
- `check-u6-reader-site-media-publisher-*.log` — 51 pass / 0 fail
- `check-u6-reader-driver-failure-mode-*.log` — 5 pass / 0 fail
- `check-u6-reader-recorder-proof-isolation-*.log` — 1 pass / 0 fail
- `check-u6-reader-scratch-writer-isolation-*.log` — 8 pass / 0 fail
- `check-u6-reader-recording-driver-cleanup-*.log` — 12 pass / 0 fail
- `check-u6-reader-context-acceptance-lock-*.log` — 10 pass / 0 fail
- `check-u6-reader-browser-owner-*.log` — 5 pass / 0 fail
- `check-u6-reader-playback-probe-*.log` — playback-probe lane 4 pass / 0 fail
- `check-u6-final-green-*.log` — spine re-run after everything incl. README edits: 18 pass / 0 fail

No restoration was needed: zero deletions went red.

## 3. Transcript strip byte counts (criterion 2, ≥70% target)

Per consumer contract (inventory §transcript consumer contract): kept envelope `type`, `agentId`, `sessionId`, `effort`, `message.model`; dropped `message.content` everywhere (the only content consumer in this spine was the dropped binary-write scan — verified by grep of media-intake-spine and every other reader), dropped all other keys (uuid, parentUuid, timestamp, usage, attachments, rendered, etc.).

| transcript | before | after | reduction |
|---|---|---|---|
| mockup-video/recordings/mockups-b1/transcript.jsonl | 326728 | 4004 | 98.8% |
| mockup-video/recordings/mockups-b2/transcript.jsonl | 346603 | 4004 | 98.8% |
| mockup-video/recordings/mockups-finalize/transcript.jsonl | 467642 | 13679 | 97.1% |
| mockup-video/recordings/mockups-prep/transcript.jsonl | 419325 | 9926 | 97.6% |
| mockup-bundle/recordings/mockups-b1/transcript.jsonl | 317418 | 3907 | 98.8% |
| mockup-bundle/recordings/mockups-b2/transcript.jsonl | 310120 | 3749 | 98.8% |
| mockup-bundle/recordings/mockups-finalize/transcript.jsonl | 462768 | 13701 | 97.0% |
| mockup-bundle/recordings/mockups-prep/transcript.jsonl | 388230 | 9526 | 97.5% |

Contract validation: `check-u6-after-transcript-strip-*.log` — spine green (18/18) immediately after the strip, before any deletion.

## 4. Duplicate scan resolution (criterion 4)

Byte-identical groups resolved per file:

- video mp4/webp/vtt pairs + poster pairs + png logo 3-ways + webp photo groups + logo.svg across the two folders: every copy lives inside a `delivery/` tree → frozen, all stay, ledgered as frozen (includes the design-named `intro-clip-f91f0815.mp4` pair: assets/ vs media/web/ copies both inside delivery/ — the live-lane reader media-range-live.ts names the assets/ copy; both stay regardless).
- handoff.json pairs (recordings/mockups-b*/artifacts vs recordings/mockups/handoffs, both folders): no reader names either copy → both deleted with the artifacts/mockups deletions above.
- `_batch-assignments.yaml` 4-way (prep/finalize artifacts in both folders), manifest.yaml pairs, provenance.json 4-ways (prep artifacts / finalize per-variant artifacts) + the delivery-side `provenance.recorded.json`, video-uses.json + video-map.json pairs (prep artifacts vs delivery): recording-side copies unread → deleted; the delivery-side copies are frozen → stay (groups split across the freeze boundary lose their outside copies).

## 5. Planted red (criterion 6)

Mutation: one byte flipped at offset 100 (entropy-coded region, decodable) of the committed pool photo copy `mockup-bundle/delivery/sources/home/team-at-work.jpg` in place. Run: `check-u6-planted-red-provenance-hash-*.log` — stage-4 connected replay goes RED at verifyRecordedPool: the live map output is no longer reproduced in the recorded provenance (`expect(provEntry, entry.output_path + ' reproduced in recorded provenance').toBeDefined()` — Received: undefined). Exit 1. Restored with `git checkout` immediately after capture; sha256 after restore `de0709c40956b2fc619fb4297bc4aa3c0bf15f0a81d75c84c85c85febd317cf3` = baseline. Never committed.

Attempts that did not yield the exact hash-mismatch red (recorded, not part of the proof): flipping a byte deeper in the JPEG entropy stream makes vips fail the decode ("premature end of data"/"bad Huffman code") — red at pool-count instead (`check-u6-planted-red-pool-byte*.log`, also red proofs of the same chain but not the hash form); corrupting the `delivery/assets/` derivative copies is masked because intake re-derives fresh bytes over them at staging.

Existing negative cases counting as planted-defect proofs by construction (named per criterion 6): stage-6 `check goes red on an unmapped url literal` (ghost url), stage-4 `connected replay goes red: a recorded page rewritten to an unstaged photo ref`, stage-3b UNASSIGNED_PAGE refuse (byte-identity of the refused tree included), recorded-template-repair `IMAGE_PROP_ASSET_MISSING` arm.

## 6. Unwired e2e attempts (criterion 7)

- `npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts` — unrunnable in this harness, exact error in `check-u6-e2e-attempt-bundle-*.log` (exit 1): `MOCKUP_BUNDLE_PROOF_DIR and MOCKUP_BUNDLE_WALK_JSON are required; run via the mockup-bundle capture script` / "No tests found". The spec requires capture-time env pointing at a live staging root; no repair, wiring out of scope.
- `npx playwright test .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts` — RUNNABLE: 12 passed in 27.7s (`check-u6-e2e-attempt-video-*.log`, exit 0). Its spec header's default env contract resolves the committed fixture (walk.json default path). Incidental trace artifacts (`test-results/`) were removed after the run; nothing committed.

## 7. T4 frozen paths (criterion 3)

Re-verified after all edits: 38 mockup-video/delivery files + 13 mockup-bundle/delivery files, sha256 equal to `baseline/t4-frozen-paths.txt`, zero mismatches, zero missing, zero extra files under either delivery tree. (Verification script output recorded in the unit report; re-runnable in seconds.)

## 8. Size sweep (criterion 5)

Files over 512KB remaining in the two folders — all inside the frozen `mockup-video/delivery/` tree, exception list (frozen T4 capture inputs, cannot be removed):

| file | bytes | waiting reader |
|---|---|---|
| delivery/assets/videos/tour/intro-clip-f91f0815.mp4 | 624577 | spine stage-5/6 (staged bytes asserted byte-equal in dist), media-range-live.ts (live lane, pins exact length), e2e playback spec |
| delivery/media/web/videos/tour/intro-clip-f91f0815.mp4 | 624577 | stageMockupBundle stages it as the video-group member; provenance/hash chain |
| delivery/media/videos/tour/intro-clip.mp4 | 548026 | source of the video-map entry; staged chain input (frozen capture input) |

Nothing over 512KB outside delivery/. The `trace.zip` candidates (367KB+280KB) had no reader and are deleted (section 2). Folder totals after trim: mockup-video 3.4M (was 5.1M), mockup-bundle 224K (was 2.4M).

## 9. README updates (section 3 allowance)

Both fixture READMEs: the "mockups dir holds batch-lane evidence … hook-capture payloads, and copied artifacts" description no longer matched the tree; replaced with one sentence stating the stripped transcript + dropped evidence shape and that a re-record restores them. No other doc touched.

## 10. Scope

No file added or edited outside: `.claude/hooks/tests/media-intake-spine.test.ts`, `fixtures/mockup-video/`, `fixtures/mockup-bundle/`. No record/capture script run. No assertion weakened.

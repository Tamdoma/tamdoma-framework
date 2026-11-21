# Worker 2 report — classification and paragraph building (plan U2)

Commit: cccdf6c947e36c952a431407e7313000f6230b4d
Worktree: /home/ivan/.akrogon/worktrees/framework/render-coverage-shapes-u2 (detached, base 223d5281b8)

## Changed files and reasons

- .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts — owned file; applied all U2 criteria:
  - SECONDARY_PROSE_KEYS += home; SECTION_IMAGE_KEYS += width, height
  - LINK_VALUE_PATTERN, TABLE_HEADER_PATH, ACTION_ID_PATTERN constants
  - classifyLeaf(value) param; root content → copy; candidates[]. asset; link-value leaves; bound-entry action/*Action id → structure (before copy default, after vocabulary/link)
  - toTypedParagraph strips ^\d+[.)]\s+ line-wise; withLabelBodyPair on prose paragraphs; buildParagraphs splits typed values on blank lines after comment strip and CRLF→LF
  - Shape matches the Buffalo reference exactly; only additions are ACTION_ID_PATTERN, the action-id rule, and the typed blank-line split (Buffalo lacks all three)

## Tests run

All recorded via akrogon run-check (TMPDIR=/tmp/akr-u2; the ambient TMPDIR does not exist on disk and akrogon cannot mkdtemp into it).

- bun run skills:typecheck — clean (tsc --noEmit -p tsconfig.skills.json, exit 0)
- check u2-fixture-fail-secondary-content-drop: 0 — PASS, expected-fail assertion met
- check u2-fixture-fail-noncopy-removal: 0 — PASS (missing 2, not 6)
- check u2-fixture-fail-action-ids: 0 — PASS (missing 1+1, unclassified 1; unbound action stays unclassified)
- check u2-fixture-pass-typed-blank-split: 0 — PASS (comment-internal blank line does not split)
- check u2-fixture-fail-typed-blank-split: 0 — PASS
- check u2-all-fixtures: 1 — 25/28 fixtures pass. Three reds, none owned by U2:
  - pass-verbatim-status-mirror: halt PAIRING_UNMATCHED_FILE (approved-page claim; brief: needs U1)
  - pass-render-shape-normalization: 1 missing at /privacy/ — writer keeps \* escape, dist renders (*) ; needs the word-stream fallback (design D3 lives in coverage-core.ts = U3)
  - pass-word-stream-match: 2 missing at / (breadcrumb values split across li/a elements; same D3/U3 gap)
- check u2-page-map-data-pairing: 1 — 6 pass, 1 fail: claims resolve verbatim ... [0.39ms] at line 98; the verbatim half still halts pending U1. Zero-unclassified assertion itself passes (no unclassified in failure)
- Base comparison: base worktree of 223d5281b8 ran the same sweep — 8 fails; my diff fixes 5 (fail-action-ids, fail-noncopy-removal, fail-secondary-content-drop, pass-action-ids, pass-nested-shared-final-segment, pass-typed-blank-split lanes) and regresses none

Note: earlier same-named u2-* checks exited 0 but were vacuous (fixtures-root pointed at a fixture dir; fixtureDirectories scans only child dirs, so zero fixtures ran). The u2-fixture-* runs copy each fixture under a parent dir and produce real PASS lines.

## Known limitations

- R1: pass-render-shape-normalization stays red on the \* lane until U3's word-stream fallback lands in coverage-core.ts. Verified writer-side: paragraph text is correct post-extraction; the miss is at match time.
- R2: pass-word-stream-match stays red until U3. Two breadcrumb paragraphs split across inline elements need stream matching.
- R3: pass-verbatim-status-mirror and the verbatim half of page-map-data-pairing stay red until U1's _approved claim resolution in route-pairing.ts.
- R4: verify-fixtures.ts reports temp scratch paths as fixture names on non-halt results (pre-existing cosmetic quirk); fixture identity recovered by result order = sorted source order.

## Unverified criteria

- Criteria 3/4/5 (link-value leaf, width/height/candidates asset, table-header structure): no dedicated fixture lane isolates each, but all are exercised inside fail-noncopy-removal (missing 2 not 6) and pass-noncopy-shapes, both green in the sweep. Criterion-by-criterion isolation unverified.
- All other U2 criteria verified by the fixtures above.

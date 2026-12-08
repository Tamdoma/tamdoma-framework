# Return U6 — media chain trim

Final commit: `4293a3e5bd87e8a139c01c3657baae97e8463215` (single commit on top of creation commit a68771f027cb807fdd90e9891556d4f9f59483f2, squashed per brief; trailer `Test-Change: .claude/hooks/tests/media-intake-spine.test.ts leaf plan D1/§4.4 trim`).

Ledger: `implementation/ledger-u6.md` (full KEEP/DROP lines, byte counts, duplicate resolutions, red-proof and e2e-attempt log paths, exception list).

## Section-8 report

Changed files and reasons:

- `.claude/hooks/tests/media-intake-spine.test.ts` — dropped the two binary-write-scan cases (stage 4 + stage 5, R-REC per plan §4.4) plus their `binaryWriteHits`/`BINARY_WRITE_EXTS` machinery, `binaryScan` field, and the now-unused `LENS_MOCKUP_CONTENT_TYPES` import. 20 → 18 cases; every surviving case byte-identical.
- `.claude/hooks/tests/fixtures/mockup-video/`, `.claude/hooks/tests/fixtures/mockup-bundle/` — transcripts stripped per consumer contract (97–98.8% byte reduction per file, 8 transcripts); deleted unreferenced recording artifacts (`recordings/mockups/` batch-lane evidence, all `hook-capture/` payloads, all `artifacts/` copies) and mockup-bundle e2e leftovers (`trace.zip` ×2, `.last-run.json`, `playwright.log`); both READMEs minimally updated per the section-3 allowance.
- Nothing outside owned paths. `delivery/**` untouched — T4 re-verified after all edits: 38 + 13 files sha256-equal to `baseline/t4-frozen-paths.txt`, zero mismatch/missing/extra.

Tests run (all through `akrogon run-check`, logs in `implementation/`):

1. `bun test --isolate --reporter=junit --reporter-outfile ./.claude/hooks/tests/media-intake-spine.test.ts` — 18 pass / 0 fail (`check-u6-trim-green-*`, re-confirmed after everything incl. README edits in `check-u6-final-green-*`). Normalized junit diff vs baseline = exactly the 2 DROPped binary-scan cases, 0 added — matches ledger §1.
2. Planted red: one byte flipped in place in `delivery/sources/home/team-at-work.jpg` → stage-4 connected replay red at the recorded-provenance reproduction assertion (`check-u6-planted-red-provenance-hash-*`, exit 1); restored with `git checkout`, sha re-matched baseline. Existing in-spine negative proofs named in ledger §5 (ghost url, unstaged-photo red arm, UNASSIGNED_PAGE refuse, IMAGE_PROP_ASSET_MISSING arm).
3. Deletion run — every reader green after deletions: media-intake-spine (18/0), mockup-bundle.test.ts (14/0), site-media-publisher.test.ts (51/0), driver-failure-mode.test.ts (5/0), recorder-proof-isolation.test.ts (1/0), scratch-writer-isolation.test.ts (8/0), recording-driver-cleanup.test.ts (12/0), context-acceptance-consumer-lock.test.ts (10/0), browser-owner.test.ts (5/0), playback-probe lane `bun test ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (4/0). Zero restorations needed.
4. Unwired e2e attempts: mockup-bundle.spec.mjs — unrunnable in this harness, exact error ledgered (`check-u6-e2e-attempt-bundle-*`, exit 1: missing `MOCKUP_BUNDLE_PROOF_DIR`/`MOCKUP_BUNDLE_WALK_JSON` env, "run via the mockup-bundle capture script"); mockup-video-playback.spec.mjs — runnable: 12 passed / 27.7s (`check-u6-e2e-attempt-video-*`, exit 0). No installs, no repairs.
5. Transcript-strip contract validation: spine green immediately after strip (`check-u6-after-transcript-strip-*`).

Known limitations:

- Case count is 18, not the ~14 estimate: plan §4.4's binding keep list drops only the two binary-write scans — the collapsed tier cases already exist as single cases, and §4.4 explicitly keeps red arm and walk folders separate. Ledger rules the trim; the diff matches the ledger exactly.
- The ledger's `>512KB` exception list holds 3 frozen delivery mp4s (intro-clip ×2 copies + source encode); they cannot be trimmed because the freeze covers them.
- junit XML paths (`/tmp/u6-*.xml`) are ephemeral; the normalized diff result is recorded verbatim in ledger §1.

Unverified criteria: none — all 8 criteria verified with run-check citations in ledger-u6.md.

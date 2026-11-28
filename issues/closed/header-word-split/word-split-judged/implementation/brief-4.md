# Brief 4: U4 — re-derive the four rendered-review cases (wave 2)

## 1. Goal

Implement plan decisions D12, D13, D15 with the D12 correction recorded in plan.md `## Implementation notes` (2026-11-26): re-derive all four committed rendered-review cases so every measured phone header capture carries `broken_labels` from a real `captureSite` run, every `"stub": true` capture carries it authored, mirrors and seeding are byte-consistent, and evidence/README markers record the re-derivation. No model call anywhere.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` exits 0 (it is red at base on the byte-identity test — the re-derive absorbs that drift).
2. `bun test --timeout=120000 ./.claude/hooks/tests/satellite-review-spine.test.ts` exits 0.
3. Every capture JSON WITHOUT `"stub": true` in the four cases was produced by a real `captureSite` run in this unit — never typed. Every capture WITH `"stub": true` keeps the flag and gains `broken_labels: 0` inside `header_fit` only on phone-width header captures (360/390; desktop already carries it).
4. Every measured capture reads `broken_labels === 0` in every header capture at all four widths, verified BEFORE copying anything back; a nonzero value stops the unit and is returned as a mismatch, never patched.
5. Each case's `recording/evidence.json` carries `rubric_blob` = the CURRENT blob id of `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (compute with `gitBlobId` from `.claude/workflow/scripts/lib/rendered-review-case.ts` — sha1 of "blob <len>\0"+bytes) and a `re_derived` object `{ at: '2026-11-26', revision: 'c085f6258bf9a8c6eba3e4249bff4c795738af56', reason: <text> }` — the commit hash is the lane's rubric/rules commit, cite it verbatim. `source_revision` never changes. The reason names: the word-split-judged leaf, the zero precondition result, the drift absorbed (the `design` input-hash key, `site_url` trailing-slash normalization, measurement_hash — the byte-identity red at base), the precedent chain 3f6e2e05cd/a904c2db53, and that no model call ran because the new field reads 0 everywhere and cannot reach a recorded judgment. A case whose evidence already carries `re_derived` keeps no history — the new object replaces it, folding the prior argument into the reason where relevant, exactly as the existing entries do.
6. Each `recording/README.md` gains a dated re-derivation note in the existing note format of that README.
7. Every commit touching files under `tests/` or `fixtures/` paths carries `Test-Change: <exact path> <reason>` trailers — ONE SINGLE LINE per touched path, one per path, in the final trailer block. Expect hundreds of lines. Generate them from the diff with a script, exactly as commit a904c2db53 did (inspect it: `git show a904c2db53 | head`). Wrapped reasons silently un-cite the file — never wrap.
8. `build-review-cases.ts` gates: `navWrapGate`'s phone branch (m.width < 1024) gains `broken_labels === 0` alongside its existing expectations; the distinct-15 build path gains a measured pass-state gate it lacks today — after capture, before case copy, assert the same invariants navWrapGate checks (per capture: failed_requests empty, menu-open full pass state, phone header pass incl. broken_labels === 0 and label_lines empty, desktop header inline/unwrapped/broken_labels 0/overflow 0) and fail the build loudly with failure lines. Reuse the navWrapGate shape — extract a shared gate function if that is the smaller diff.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/plan.md` — D12, D13, D15, and the `## Implementation notes` correction (the `"stub": true` flag is the authored/measured boundary).
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts` — the whole file: `buildCase` (distinct-15), `buildNavWrapCase`, `normalizeCaptures`, `navWrapGate`, `copySiteToCase`, `priorReview`.
- `.claude/workflow/scripts/lib/rendered-review-case.ts` — `seedRenderedReviewCase(consumerRoot, kase)`, `loadRenderedReviewCase`, `gitBlobId`. Seeding recomputes build-record input_hashes (incl. `design` key), normalizes site_url trailing slash, rebuilds capture manifest png_sha256, rewrites prior reviews with fresh hashes.
- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` lines 360-395 (POST_RUN exclusions, rubric pin) and 707-740 (the byte-identity test).
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/recording/README.md` — note format.
- `git show a904c2db53 --stat | head -30` and its evidence.json diffs — the precedent mechanics.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `captureSite` signature.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/**` — everything, including `build-review-cases.ts`.

Chunks that must land first: wave 1 landed — the measure (cfdb3cb196), judge (ccab47310a), rubric/rules (c085f6258b) are in your worktree. Commit A created your worktree at: c085f6258bf9a8c6eba3e4249bff4c795738af56.

Key facts:

- Case capture inventory today: `stub` — every capture file carries `"stub": true` (u7-judge 12, u7-peer 12). `nav-wrap` — u7-judge real (no flag), u7-peer 12 stub files. `photo-carry` and `distinct-15` — all real. Phone header captures are `home-360-header.json`/`home-390-header.json`.
- The capture boundary per the corrected D12: files WITH `"stub": true` are authored — edit them in place adding `"broken_labels": 0` inside `header_fit` (phone-width header captures only), preserving key order style (alphabetical within header_fit, matching neighbors) and the trailing-newline JSON style of the file. Files WITHOUT the flag are measured — NEVER edited by hand; they are replaced by real capture output wholesale.
- `captureSite(siteRoot, browser)` reads `<siteRoot>/03-ia/sitemap.json` (pages) and `<siteRoot>/07-build/dist`, writes `<siteRoot>/08-review/capture/`. `normalizeCaptures` strips ephemeral ports from `request_hosts` (copy its 12 lines into your scratch driver — do not export it from the builder for this).
- Builders: `bun .claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts --case nav-wrap` copies `stub/case` first — so the stub-case authored edits MUST be committed in the worktree before running it. `--case distinct-15` runs a full deterministic rebuild (renderSites + capture; expect tens of minutes — run once, foreground, timeout 3600+). Both write directly into the fixture tree.
- photo-carry has no builder branch: scripted re-capture per site — copy the case's `sites/<id>` into a scratch root, run captureSite + normalizeCaptures against it, zero-check, copy `08-review/capture` back. PNG bytes may drift with the raster: copy what capture produces.
- Fixed-point seeding loop per case: `seedRenderedReviewCase(scratchRoot, loadRenderedReviewCase(caseDir))` into a fresh tmp root, compare the seeded `prior-review.json`-equivalent bytes (`site-review.json` in the seeded tree) plus capture manifest + build-record against the case; write the seeded bindings back into the case files (`08-review/prior-review.json`, `capture/manifest.json` — seeding normalizes `measurement_hash`/png hashes — and `07-build/build-record.json` input_hashes + site_url where seeding rewrites them). Iterate seed → compare → write-back until a seed run is byte-stable against the case. The builder cases recompute prior-review from scratch artifacts already; the loop still runs everywhere as the uniformity check. Do this AFTER all captures are final.
- Mirror regeneration per case: in `<case>/../recording/`: delete `files/` content EXCEPT the post-run files (`seo/satellite-network/<net>/08-review/unit-outcomes.json`, `unit-outcomes.json.lock`, the reviewed site's judged `site-review.json`, everything under `.spec/testing/logs/` — keep those byte-exact), re-copy the seeded inputs from a fresh seed of the final case, then regenerate `seeded-files.json` ({path, sha256, bytes} over the final mirror). Verify against the byte-identity test's logic (check-unit-outcome-proof.test.ts line 707): seeded tree minus post-run must equal mirror minus post-run as a SET and byte-wise. NOTE the mirror paths embed the network id (u7-review-net for stub; read each case's network_id).
- Network ids differ per case (stub: u7-review-net, nav-wrap: u7-navwrap-net, photo-carry: u8-photo-carry-net, distinct-15: read its config) — seeding rewrites network config ids; use the case's own files, never assume.

## 5. Do-not, reasons and exceptions

- NEVER hand-write or hand-edit a measured capture value: measured captures come only from captureSite output. The single exception: authored `"stub": true` files gain the field exactly as their other fields are authored — that IS their authoring channel. Reason: LESSONS 2026-11-13, recordings regenerated by real capture.
- Do not run any model session, recording driver, or `run-unit-outcome-proof.ts` — no model call exists in this leaf; the zero precondition is the justification. No exceptions.
- Do not touch files outside the fixture tree. The scratch driver script lives at `/home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged/implementation/rederive-cases.mjs` (the leaf folder, outside the worktree — it never enters a commit) or under `$TMPDIR`; prefer the leaf path so A can inspect it.
- Do not edit any `.test.ts` file. Byte-identity and spine tests pass as a CONSEQUENCE of correct re-derivation. A test red after correct work is a mismatch back to A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: worktrees share one stash. To set work aside: commit it as a WIP commit and before returning `git reset --soft c085f6258bf9a8c6eba3e4249bff4c795738af56` and remake the unit's commits.
- You run commands unattended: no command waits on a human, no poll or sleep loops, slow commands run once in the foreground with the timeout above expected run time. Re-express harness denials inside the same grant and identity; never route around secrets or `.env`. A nonzero capture (broken_labels > 0 or broken pass-state) is a mismatch to A, never a patch.
- No seat stops a process by command-line pattern (`pkill -f`, `killall`): use `akrogon stop-run <run-id>` for akrogon runs; a browser you launched is closed by your own script's closeBrowser in try/finally.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Builder gate edits in build-review-cases.ts (criterion 8) — commit 1 (Test-Change trailer for build-review-cases.ts).
3. Authored stub edits: every `"stub": true` phone header capture in stub/case (both sites) gains `broken_labels: 0`. Verify nav-wrap peer too — actually the nav-wrap rebuild copies stub fresh, so editing stub/case covers it; still check photo-carry/distinct-15 have none (they don't).
4. Re-capture photo-carry scripted; zero-check per capture BEFORE copy-back.
5. Run `--case nav-wrap` (fast, minutes), then `--case distinct-15` (slow — one foreground run, timeout 3600). Both gates must pass.
6. Zero-check sweep over ALL four cases: every non-stub header capture reads broken_labels 0 at all widths; every other measured field in pass state (write this into your driver, print a summary table).
7. Fixed-point seeding loop per case; mirror regeneration per case; seeded-files.json regeneration.
8. evidence.json re_derived + rubric_blob updates; README notes. Compute the current rubric blob and assert all four evidence files carry it.
9. Commit per case (stub, nav-wrap, photo-carry, distinct-15 — order irrelevant once consistent) with generated single-line Test-Change trailers for EVERY touched path under tests/fixtures. Then run the two acceptance test commands through run-check; iterate.
10. Final commit state: working tree clean. Report commit IDs.

Advisory size: ~200 files (mostly captures/mirrors), under 60 turns. The scale is mechanical, not judgment.

## 7. Commands

```
akrogon run-check --name u4-proof --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts
akrogon run-check --name u4-spine --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/header-word-split/word-split-judged -- bun test --timeout=120000 ./.claude/hooks/tests/satellite-review-spine.test.ts
```

Builder runs and intermediate iterations also go through run-check (`--name u4-build-navwrap`, `--name u4-build-d15`, `--name u4-rederive-<case>`). Read cited logs with `akrogon log <path>`; paste only short excerpts.

## 8. Done-when, evidence and report

Done when: both acceptance commands exit 0 cited through their check lines, the zero-check summary table is in the report (per case: captures re-captured, PNG drift count, drift lines absorbed vs the probe's prediction: design input-hash key + site_url slash + measurement_hash), commits hold the complete change with correct trailers, working tree clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

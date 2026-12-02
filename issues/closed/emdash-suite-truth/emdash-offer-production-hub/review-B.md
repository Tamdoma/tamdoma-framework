# Slot B review · 2026-12-01

Base `de118ad04097bd80233680d8288ba3305791d6b5` · Reviewed head `0de07739d4f293433c298d6eb66abcdb37c5de96` · Verdict `fix`.

## Fixes

- **F1 — The token output can overwrite a readable file.** The usage in `scripts/fill-local.ts:5–7` exposes `--token-out` to callers of the conversion CLI. The parser accepts any resolved path, and the write at line 347 applies `mode: 0o600` on creation only. A caller selecting an existing group- or world-readable file leaves the dev-bypass admin token readable at that file's existing mode. The production twin accepts this token against the seeded database, as `check-f3-probe-full-1796117263044-2575338.log` shows. The hub's fresh scratch path is private. The CLI must only write to a destination it can create privately, or the handoff should stay inside the test harness. The Bun 1.4.5 check `check-review-token-output-mode-1796137922255-1580242.log` confirms `existing 644` and `fresh 600` with the exact write options and a non-secret sample.
- **F2 — The fail-before proof predates a change to the fixture under test.** `check-base-offer-flow-red-1796120423286-2723401.log` is red on `01b06a57e2`, as the check timestamp and worktree reflog show. The reviewed base `de118ad040` was adopted later and changes `dev-build-emdash/test/fixture` source and built HTML, which `prepareHub` copies and `buildApprovedDist` compiles. The logs therefore leave the refreshed fixture's fail-before behavior unverified for criterion 1. Run the planned four-file command on the reviewed base and record its SHA and outcome. Also correct the report's statement that sitemap failed in the saved red run. Its named case passed, so the plan calls for citing the intermittent red from `forks/suite-fixes.md` F2 if sitemap passes again.
- **F3 — Startup diagnostic changes reach the excluded shared starter.** `0de07739d4` changes both starters' deadline and child-exit errors in `dev-build-astro/kit/emdash/local-dev.ts:213–220,335–342`. A conversion that hits a dev startup deadline now returns child output in `FILL_LOCAL_FAILED`, and `crawl-compare.ts:324` and `gate-script-execution.ts:172` also inherit the production starter's new error output. `write-profile.ts:412–414` copies the changed starters to each converted site. The design's **Not owned, unchanged** line explicitly assigns a change to either starter to its own leaf. Keep this leaf's diagnostics in the owned test harness or remove the shared change, then refresh criterion proof on the repaired head.
- **F4 — The cache-provider change lacks the owning kit's fail-first proof.** A tagged content write against the real `wrangler dev --local` build uses the generated kit provider and previously returned HTTP 500 after applying the write. `check-probe-entry-trace3-1796121845076-3500038.log` identifies `cache.purge is not a function` in the provider and the matching 500. The final offer-flow runs verify successful writes, but `dev-build-astro/test/emdash-kit/cache-provider.test.ts` supplies a `purge` function in every case and cannot catch removal of the new missing-method branch at `cache-provider.ts:39–42`. Standing design requires an in-branch fix owned by another surface to carry a fail-first test in that surface's own tests. Add that focused red/green proof at the existing kit boundary if the change stays. The report also treats the old crawl-compare proof as unaffected by the cache change even though `write-profile.ts:412–414` copies the provider and crawl-compare builds the converted project with it. Refresh affected proof and cite the kept cache failure log by name.

## Verified evidence

- Read back `check-final3-serial-1-1796136595642-1260094.log`, `check-final3-serial-2-1796136948010-1312560.log`, `check-final3-serial-3-1796137286883-1368251.log` and `check-final3-parallel-1796137470073-1434004.log`. All four have 117 pass and zero fail across the planned four files, after the last head commit. The parallel log shows `4x PARALLEL`, including the positive control for a changed running variant, approved preview parity, end-offer unchanged routes and the published sitemap case. The four-file scope and assertions agree with the plan. No runner configuration or compare implementation changed.
- Read back `check-setup-1796137481445-1478370.log` and `check-cheap-1796137507946-1478370.log`. Leaf verify receipt `bff897bb-5a9e-41bd-a829-928af73f322a` records setup and `cheap` exit zero for the reviewed head. `git diff --check de118ad040..HEAD` passed. No live or paid proof was launched in review.
- Followed the EmDash conversion runbook, runtime guide and kit README/quickref from the changed entry points. The existing conversion command and deployed purge contract remain accurate. `--token-out` is documented in its source and has the mismatch in F1. No `AREA.md` changed.

## Test-Change trailers

All five changed test paths match the `test` path segment in `src/test-files.ts`. These are all seven trailers in `de118ad040..HEAD`.

| Commit | Path under `.claude/skills/dev-build-emdash/` | Trailer source and judgment |
| --- | --- | --- |
| `f244b19240` | `test/add-offer-publish.test.ts` | `brief Tamdoma/tamdoma-framework#941 production-served compares`. Brief criterion 1 and design Q1 support the switch to an explicit rebuild and removal of the dev recapture. #941's mirrored report concerns spine headings. |
| `f244b19240` | `test/add-offer-sitemap.test.ts` | `brief Tamdoma/tamdoma-framework#941 production-served compares`. The brief explicitly names sitemap and the chart's F2 records its intermittence. #941 is the parent intake reference. |
| `f244b19240` | `test/helpers/offer-hub-end.ts` | `brief Tamdoma/tamdoma-framework#942 production-served end harness`. The brief requires the built hub and names removal of the cold-Vite pass. #942's mirrored report concerns labels. |
| `f244b19240` | `test/helpers/offer-hub-publish.ts` | `brief Tamdoma/tamdoma-framework#941 production-served publish harness`. The brief requires production-to-production preview comparison and names the dev-only workarounds. The implementation notes give the observed raw-versus-compiled script mismatch. |
| `f244b19240` | `test/helpers/offer-hub.ts` | `brief Tamdoma/tamdoma-framework#941 production-served hub`. The brief directly requires this helper to serve the production build. |
| `72ef634d53` | `test/helpers/offer-hub-end.ts` | `same mechanism as offer-hub.ts`. The end hub uses the same fill preparation. Plan note D1 and `check-final-parallel-green-1796133351544-394728.log` substantiate the shared second-boot removal. F1 covers the handoff's CLI contract. |
| `72ef634d53` | `test/helpers/offer-hub.ts` | `harness mint replaced by fill-local handout`. The commit explains the deadline, plan note D1 names the failing run and the kept F3 probe shows the same dev-minted token authenticating after rebuilding. F1 covers the new file output. |

## 2026-12-01 · check.repair

Head at entry `0de07739d4f293433c298d6eb66abcdb37c5de96`. Slot A's initial review has no additional Fixes. Its N1 and N3 overlap F2–F4. N2 concerns local logging detail in the existing kit docs.

### Handed to A

- **F1** requires the token output code change and a proof that exercises an existing destination. The offer tests always pass a fresh scratch path and cannot accept a repair to the overwrite case. Keep the existing fresh-path handoff working and add a fail-first test for the existing-path case, then refresh affected proofs on the final head.

### Slot B repairs

- **F2** complete. `check-repair-base-offer-flow-1796138936814-1996338.log` records checkout `de118ad04097bd80233680d8288ba3305791d6b5` and exit 1 for the planned four-file Bun command. `FIRST_OFFER_CHANGED` reproduced on `/src/styles/app.css` in add-offer, publish and sitemap. End-offer's unchanged-route assertions also failed. Bun recorded 88 passes and 6 failures because the publish setup failed before its cases could run. The temporary checkout was removed. The report now distinguishes both base runs and their sitemap outcomes.
- **F3** commit `5ed2cd84e6` reverses the shared diagnostics change from `0de07739d4`. Before repair, both error paths appended `dev.log tail` after the log path. After repair, `git diff --exit-code de118ad040 -- .claude/skills/dev-build-astro/kit/emdash/local-dev.ts` confirms the file is byte-identical to the reviewed base, satisfying the design's **Not owned, unchanged** line.
- **F4** commit `bf560e3e69` adds one case to the existing kit cache-provider test. The observed `wrangler dev --local` error in `check-probe-entry-trace3-1796121845076-3500038.log` supplies the missing-method condition. With the base provider temporarily substituted, the new case alone failed with `TypeError: cache.purge is not a function` (`check-repair-kit-cache-red-1796138560887-2007997.log`, 6 pass, 1 fail). With the reviewed provider restored, all seven cases passed (`check-repair-kit-cache-green-1796138620695-2054544.log`). The provider matches the reviewed head byte for byte.

Criterion 1 after the restoration, on committed head `bf560e3e6916bdb0fe73d1b1a40b91b889aa3942`. All four planned invocations ran 117 cases with zero failures.

| Run | Kept log |
| --- | --- |
| Serial 1 | `check-repair-offer-serial-1-1796139270330-2150234.log` |
| Serial 2 | `check-repair-offer-serial-2-1796139597072-2197250.log` |
| Serial 3 | `check-repair-offer-serial-3-1796139967156-2232338.log` |
| `--parallel=4` | `check-repair-offer-parallel-1796140129265-2321896.log` |

F4's conversion consumer proof also passed on `bf560e3e69`. `bun test --isolate ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` ran 12 cases with zero failures in `check-repair-crawl-compare-1796140563394-2150223.log`. The earlier leaf verify receipt is for `0de07739d4`. The next phase is `check.fix`, with the configured leaf check due on A's final repair head.

## 2026-12-01 · check.review after check.fix

Base `15ff5c808d1f9a94c70761a7dccebdf3c403e31f` · Reviewed head `d4c5c4176b324cf8f68f54dec560b88eeb6c7c28` · Verdict `ready`.

`git range-diff de118ad040..0de07739d4 15ff5c808d..d4c5c4176b` shows the three original commits replayed with identical patches and five repair commits added (`check-review-repair-range-1796146749475-1806534.log`). Using B's repair head `bf560e3e69` as the earlier tip pairs B's two commits with `7ab9f371c8` and `f8cddc7150` unchanged. The three commits after `f8cddc7150` contain A's repair.

- **F1 resolved.** `fe0d5917bc` rejects an existing destination before project setup. The token write uses exclusive creation with mode `0600`, closing the race between the argument check and the write. The added test at `2b21d854fc` failed on that commit because the CLI reached `FILL_SEED_MISSING` with an existing destination (`check-review-token-out-red-1796146449662-1763713.log`). The full fill-local file passed all five cases on `d4c5c4176b` (`check-review-fill-local-final-1796146509954-1757972.log`). The green offer-flow runs also exercise the fresh destination through the hub. The sole new trailer in `2b21d854fc` names `.claude/skills/dev-build-emdash/test/fill-local.test.ts` and cites review-B F1, the existing readable-file case that this test now refuses.
- **F2 stays resolved.** The earlier reviewed-base run reproduced `FIRST_OFFER_CHANGED` against the real dev-served stylesheet and the sitemap case failed. The rebase preserved both the offer fixtures and the code that produces and compares those bytes. The base's direct secret-helper change registers escaped values for redaction and preserves the local token lookup used by the offer CLI.
- **F3 stays resolved.** The shared starters match the new base byte for byte. `d4c5c4176b` adds diagnostics at the fill-local caller. A real Astro config failure exited 1 and preserved the child error in `FILL_LOCAL_FAILED` after scratch cleanup (`check-review-fill-local-boot-diagnostic-1796146523642-1779356.log`). The conversion runbook's command and nonzero-exit contract still apply. No `AREA.md` changed.
- **F4 stays resolved.** The kit provider and its fail-first case replayed unchanged. Crawl-compare passed all 12 cases on the current head (`check-review-crawl-compare-final-1796146751983-1757938.log`).

Criterion 1 passed on `d4c5c4176b` in three serial runs and one `--parallel=4` run, each at 117 pass and zero fail. Read back `check-checkfix2-serial-1-1796144139317-269410.log`, `check-checkfix2-serial-2-1796145136775-811185.log`, `check-checkfix2-serial-3-1796145529915-1086582.log` and `check-checkfix2-parallel-1796145898644-1205211.log`. The earlier parallel startup deadline reproduced a known intermittent boot failure and its retry passed (`check-checkfix-parallel-1796142873417-3921030.log` and `check-checkfix-parallel-2-1796143381468-4076153.log`). Leaf verify receipt `77d6522d-f038-4559-abc3-a71abd31b9c3` records setup and `cheap` exit zero on the reviewed head (`check-setup-1796146306844-1565384.log` and `check-cheap-1796146334978-1565384.log`). `git diff --check 15ff5c808d..HEAD` passed. No new blocking findings.

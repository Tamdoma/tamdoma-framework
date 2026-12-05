# Review A: site-build-test-audit (check.review)

- Base: 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4
- Reviewed head: 01dd8e641c15e924c09feb240a2f379ee0137e09
- Verdict: **nits**

## What I checked

- **Non-test diff:** `package.json`, `verify-on-demand.txt` and `verify-sitemap.js`, read in full.
  - Script lines match plan D12/D13. Five delete-verdict runner lines left the verify lanes but keep their definitions, which the verify-aliases on-demand rule requires (cheap is green).
  - The runner segments of `test:variant-plan` and `test:canonical-section-coherence` are cut, and the deleted file token is gone from `test:nav-closure`.
  - `test:script-execution-gate` is untouched.
- **og-image (brief, D12a):** generation runs only on the `--self-test` path. The production gate path is unchanged (`verification-gates.json` callers pass a real dist).
  - Kept log `implementation/check-f1-sitemap-after2-1796455748479-636246.log`: `social-oversize` still yields only `SOCIAL_IMAGE_LARGE` at 12,098,733 bytes, 4 pass 0 fail, the same as `check-f1-sitemap-before-...`.
  - The fixture HTML still points at `og-image.jpg` (`git grep`).
  - No other tracked reader of `social-oversize` or `SITEMAP_FIXTURE_ROOT` exists. `gate-route-binding-replay.test.ts:138` names the script path only, not its content.
- **hero.jpg (brief):** 183,852 bytes, 1600x900 jpeg (sharp metadata read on head). `test:remote-image` logs before and after are in `implementation/check-f1-remote-image-*`.
- **Deleted files and fixtures:** `git grep` for each deleted test basename and each fixture folder name finds no reader outside the leaf. Two hits are recorded transcripts and dist HTML naming a generic `og-image.jpg`, not readers of the deleted file.
- **Verdict records:**
  - All 92 plant or check logs cited in `verdicts/U*.md` exist.
  - Parser: `check proof-a1-a2-a3: 0 implementation/check-proof-a1-a2-a3-1796455967027-753744.log`.
  - A3, A4, A6 and A8 proofs: `check proof-a3-a8-rebased: 0 implementation/check-proof-a3-a8-rebased-1796455989366-758411.log`. 64 test-classified paths match 64 trailers.
- **Spot-read deletes:**
  - consent-ad-signals: 6 `*-pass` DUP rows with plants, 1 TEXT.
  - schema-and-data: 3 TEXT value pins. O4's tolerance-const plant shows behavioral cases still catch a const change: `check-obj-O4-tolerance-const-red-1796454776029-320346.log`.
  - The surviving pass fixtures `adsoff-pass` and `accept-pass` still run in the update-queue cases.
- **akrogon verify on head:** green (setup 0, cheap 0).
- **Docs:** no documented behavior changed. `git grep` over `*.md` finds no doc naming a cut script segment, a deleted runner invocation or `social-oversize`. The three kit READMEs name runner commands that still exist.

## Fixes

None.

## Nits

- **N1.** `consent-ad-signals.test.ts` "fixtures reference no Google host" was deleted as TEXT with no risk mark and no plant.
  - My reading: the case keeps a fixture from loading live Google hosts in real Chrome, which brief A2 lists as an outside-service area needing a plant. O3 raised the same objection and the answer kept the non-risk reading: the case only reads local files, and no fixture references a Google host today.
  - Deferred because the risk-area call is the auditor's recorded model choice, mine is a different reading, and no fixture loads a live host today.
  - What would promote it to a Fix: a fixture edit adding a Google host, or a consent run showing a live network request.
- **N2.** `verify-sitemap.js` `oversizeSocialFixture` creates its temp dir before the `try/finally`. A throw from `cpSync`, sharp or the size check leaves a 12 MB dir under the OS temp.
  - Deferred because the throw path needs a sharp failure or an encode under 8 MB. Neither happened in any recorded run, and random noise at q100 lands near 12 MB.
  - What would promote it to a Fix: a run that leaves a `sitemap-social-oversize-*` dir behind.
- **N3.** `motion-probe-visibility.test.ts` is red 3/3 on head and on base 4445b4bcc4 with the same ECONNREFUSED on the CDP port (`check-retry-motion-visibility-...`, `check-base-motion-visibility-...`).
  - It is not in the leaf diff, not in `checks`, and no criterion uses it. Recorded in `report.md`.
  - What would promote it to a Fix: a cause traced into the leaf diff.

No lesson line written: none of the Nits shows a reusable mechanism beyond this leaf.

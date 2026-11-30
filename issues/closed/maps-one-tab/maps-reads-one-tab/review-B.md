# Slot B review

- Date: 2026-11-29
- Base: `39324d9017e5ce5a30095fbf1f84085257421823` (`origin/main`)
- Head: `cbce054920f4dc7b0dfdad637aba5a3401b80055`
- Verdict: `fix`

## F1 · Fix · Run owned-browser cleanup on tab lookup failure

`.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md:18` introduces an immediate halt after a successful launch. It says the read cannot start and tells the worker to halt there. The cleanup at line 27 is reached after the read and only names the last provider or a read failure. The lookup branch needs to explicitly run the existing owned-browser cleanup before it halts.

In the reported headed `network-research` flow, step 5 opens the browser on the operator's active workspace and step 6 can make several WebSearch calls before line 18. If the operator navigates the focused blank tab during those searches, the same browser is still running but its launch target is no longer listed as `about:blank`. At blepsis `75f1c16`, `scripts/cdp-core.mjs:1142` and `:3321` show that the list uses each current target URL. The new guard therefore tells the worker to halt with the browser still open. A rerun then hits the occupied-profile refusal at line 13 and needs manual intervention. This breaks criterion 1's browser cleanup and the design's requirement to quit the browser this invocation launched on failure. Keep the lookup halt and explicitly route it through `blepsis quit` for that browser before returning. Preserve the no-quit behavior when launch itself is refused.

## Verification

- Read the full diff against charting proof p1 in `issues/chart/framework-small-fixes/forks/maps-one-tab.md`. p1 followed the same launch target through two headless navigations. In the revised success path, the direct listing and encoded search each navigate that target once per provider. Both former `open_tab` calls are gone. The final successful read runs one `stop` before `quit`. Name-and-city confirmation, accepted URL forms, and the existing page-result and launch-failure instructions still match the base. The new pre-read failure branch is F1.
- Read the provider skill, quick reference, shared browser connector and browser policy. The existing provider routes and connector contracts match the successful path. No `AREA.md` or index changed. Charting recorded one blank launch tab and an extension page with its own URL. It did not exercise multiple blank targets, headed window behavior under Hyprland, or a live Maps batch.
- Read back the recorded `akrogon verify` setup and cheap logs for this exact head. `verify setup: 0` in `implementation/check-setup-1795913913993-523706.log` and `verify cheap: 0` in `implementation/check-cheap-1795913936056-523706.log`, both corroborated by the lifecycle timing rows. `git diff --check` passed. The plan uses the review read against p1 for criterion 1. No proof command was corrected, no test or runner changed, and no live or paid operation was used in review.
- `Test-Change:` trailers in `origin/main..HEAD`: none. The only changed path is the provider procedure Markdown, which does not match the installed `src/test-files.ts` rule.

## 2026-11-29 · check.repair

F1 repaired in `172b427cfc60d3cdf73656bd5ea62b18539078a1`. Slot A recorded no other Fixes. The plan's implementation note cites criterion 1 and the binding browser-cleanup decision.

- Before, the lookup branch went straight to “halt `PROVIDER_MAPS_READ_FAILED`.” After, it requires “run `blepsis quit` for the browser this invocation launched, then halt `PROVIDER_MAPS_READ_FAILED`.”
- Repeated criterion 1's planned read of the diff against charting proof p1. A lookup error and a list with no blank target both reach `quit` before the halt, after successful launch. An occupied profile still halts at step 5 before lookup or cleanup. A successful batch still uses the launch target and ends with one `stop` and `quit`. The proof is the existing procedure review. The chart proof is headless, and the repair added no browser run, wording test or test-file change.
- `akrogon verify` passed on the repair commit. `verify setup: 0` in `implementation/check-setup-1795914116286-619024.log` and `verify cheap: 0` in `implementation/check-cheap-1795914138982-619024.log`. Read back both logs. `git diff --check` passed and the worktree was clean.

## 2026-11-29 · check.repair after the merge gate refusal

- Exit: `gate`. Top: `1dc531ca553b8fab14975be5c32db52edac0c4e8`. Akrogon refused to move the leaf over two abandoned verify capture pairs.
- Read both pairs and verified local resource absence for each. The readiness record declares no grants or retained resources and the plan declares no live fixtures. See [clearance for eed59fa9](implementation/cleared-eed59fa9-7cf2-4923-805a-3f75047f7ecb.md) and [clearance for 4c2a68ef](implementation/cleared-4c2a68ef-d076-4f80-998e-9bc1556261a9.md).
- The rebased leaf diff still contains the reviewed tab reuse and F1 browser cleanup. `git diff --check origin/main...HEAD` passed. The gate repair required no branch commit.
- `akrogon verify` passed on the rebased top. Read back `verify setup: 0` in `implementation/check-setup-1795939819406-906302.log` and `verify cheap: 0` in `implementation/check-cheap-1795939846763-906302.log`. The merge transition preflight returned `ok`.

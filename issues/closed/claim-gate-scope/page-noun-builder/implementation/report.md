# Implementation report: page-noun-builder (slot A, implement)

## Base and head

- Base at implement start: `5f400c0e` (`AKROGON_BASE`); rebase refreshed the branch onto `155e9a11` (origin/main) mid-pass; conflict-free, all 7 commits replayed.
- Committed head: `8728ea4c` on `page-noun-builder`.
- Criterion-test commit: `5780dd5f0` (pre-implementation, red evidence in `check-*-red-*.log`).

## Changed files and reasons

| Commit | Files | Why |
|---|---|---|
| `42c2a3d0` U1 | `content-weaver-contract.ts`, `link-allocator.ts`, `_shared/scripts/site-draws.ts`, `satellite-ledger.ts`, `lib/pool-paths.ts` | D1/D3: `unknownProperNoun(text, allowlist, opts?: {skipHeadings?:boolean})` moved to the contract (default skip headings); `buildPageProperNounAllowlist` gained `named` arg (dilutor title runs, citation publishers on page-dilutor URLs only, regions). D4: `FrozenCitation.publisher?`, `readPlanCitations` carry-through. D5: `service_area?` on config types, `siteRegionNames`. |
| `db1b8454` U2 | `prepare-briefs.ts` | D6/D8: `siteInputs` gains `config`, loads `00-network/citations.json` (existsSync-guarded), computes `regions`; `briefJson` passes the named arg. |
| `3d75c1b0` U3 | `assemble-page.ts` | D1/D6/D7: local `unknownProperNoun`/`escapeRegExp`/`stripLinks` and the heading-downcase hack deleted; allowlist unions baked list with rebuilt names (stale briefs pass on rerun); records read relative to the site ancestor, all absent-is-nothing. |
| `d84fceba` U4 | `verify-network.ts` | D6/D8: `SiteCtx` gains `dilutorsBySlug`/`citations`/`regions` loaded in `loadSite` (existsSync-guarded); `checkPage` passes the named arg; `repairBrief` unconditionally overwrites `proper_noun_allowlist` with builder output on copied-prep and synthesized briefs. |
| `ea479803` U5 | `home-display.ts`, `SKILL.md`, `kit/quickref.md`, `subroutines/targeted/display-copy.md`, `repair-display.md` | D2/D6/D9/D10: display scan as prose (`skipHeadings:false`); `loadDisplayCheckCtx` reads the same records; `DISPLAY_COPY_RULE` extended verbatim in code + both docs; doc enumerations updated. |
| `5b5ed919` | `test/assemble-page.test.ts`, `test/verify-network.test.ts` | Two test corrections under the implement exceptions (details below). |

## Test corrections (A's exception)

1. `assemble-page.test.ts` `assemble()` helper now binds `specRoot` — the bunfig preload leaves `TAMDOMA_TEST_SPEC_ROOT` pointing at a sandbox dir, so `networkConfigPath` never reached the fixture. Shown red as `check u3-assemble: 1` (`Gulf Breeze` flagged), green after: `check fix-assemble: 0`.
2. `verify-network.test.ts` `supplied_facts {}` test expected the stale allowlist `['Client Co','Tucson']`; design 8a's unconditional overwrite now adds `Albuquerque`/`AZ`. Updated literal, green: `check fix-verify: 0`. Both changes committed with `Test-Change:` trailers on `5b5ed919`.

## Commands run and results

- `check u1-contract: 0`, `check u1-poolpaths: 0`, `check u1-landed: 0` (75 tests).
- `check u2-prepare: 0` (48), `check u2-liveplan: 0` (2, wall ~1.7s — far under the ~4min advisory).
- `check u3-assemble: 1` then `check fix-assemble: 0` (108).
- `check u4-verify: 1` (stale expectation) then `check fix-verify: 0` (131).
- `check u5-display: 0` (16).
- Criterion proofs on head `8728ea4c`: `check c1: 0` (239), `check c2: 0` (262), `check c3: 0` (287) + `check c3-liveplan: 0` (2), `check c4: 0` (323).
- `akrogon verify` on `8728ea4c`: **green** (cheap checkset on fresh checkout).
- All log paths under `implementation/check-*` in this folder.

## Worker waves

- Wave 1: U1 (`sa-1`, commit `0a795487` → landed `42c2a3d0`).
- Wave 2: U2 (`sa-2` `3e951d03` → `db1b8454`), U3 (`sa-3` `73d28381` → `3d75c1b0`), U4 (`sa-4` `e210e71b` → `d84fceba`) — three parallel worktrees, returned two test mismatches repaired by A above.
- Wave 3: U5 (`sa-5` `954358e0` → `ea479803`).

## Criterion coverage

1. Dilutor publisher names per page: verify `page-noun-builder` tests (KFF Health News passes page-01, fails page-02; Acme Consortium still fails), assemble describe `allowlist inputs` — green in c1.
2. Region/service-area names: verify `Albuquerque Journal`/`AZ` pass, `Grand Junction Ledger` still fails; `siteRegionNames` cases — green in c2. Open limitation stands: pools-only places stay rejected (pinned by the Grand Junction negative).
3. One allowlist, written briefs pass on rerun: prep bakes per-page names (sibling isolation), assemble unions baked + rebuilt, `repairBrief` overwrite asserted on written spec file, D6c recomputation equality — green in c3 + liveplan.
4. One scan, no heading judgment, display as prose: contract `unknownProperNoun` cases, assemble/verify heading cases, home-display heading-shaped field still flagged — green in c4.

## check.fix pass (F2, 2026-11-05)

B repaired F1 (`9bcf5ba0` heading-span fix, rebased `5d325fca`) and handed F2 (missing display-side cases for criteria 2/3) to A. This pass added the cases and reran affected proofs after a clean rebase onto `78ee9bb6`.

- Commit `760a8560` test(page-noun-builder): display check admits the shared record inputs — `Test-Change:` trailers cite F2. `home-display.test.ts` gate cases: home dilutor title run + matching citation publisher + region/service-area pass; non-home-dilutor publisher rejected. `verify-network.test.ts` display case: pass leg, rejection leg, and the written display repair brief carries `Cleveland Clinic`/`KFF Health News`/`Albuquerque`/`AZ` and not `Sibling Publisher House` — the cross-reader equality leg.
- Deliberate breaks shown red then reverted: `check f2-break: 1` (dropped citations+regions fails the positive case), `check f2-break2: 1` (widened URL join admits the sibling publisher). Green: `check f2-home: 0` (18), `check f2-verify: 0` (132).
- Reruns on head `760a8560` (inputs changed: both test files): `check c2r: 0` (265), `check c3r: 0` (288), `check c4r: 0` (327); c1's files unchanged since its green run (`check c1: 0` on `9bcf5ba0` records B's rerun); live-plan unchanged since `check c3-liveplan: 0`.
- `akrogon verify` on `760a8560`: green.

## check.fix pass 2 (merge red F3/F4, 2026-11-05)

Red merge on head `7fda591f` (attempt dd223352, receipt 5644f705 verify=1) handed A: F3 stale recorded Summit briefs, F4 playback-probe flake to investigate. B's mechanical repair `7fda591f` (replay schema staging) already sits on this branch. Rejected run: command `bun run framework:verify`, base `78ee9bb6`, head `7fda591f`; failing output logged in review-B.md.

- **F3** reproducing command (narrow): `bun test --isolate ./.claude/hooks/tests/client-voice-spine.test.ts --test-name-pattern 'real prepare-briefs on the seed reproduces the recorded briefs'` — red on rejected head `7fda591f` (`check merge-b-recorded-brief-red: 1`, B's log); green after the fixture refresh on `3d1cd8942` (`check f3-green: 0`). Fix: recorded `proper_noun_allowlist` in the four Summit briefs regenerated from a real prepare-briefs run on the seed (regions `NJ` on all four, dilutor title run `National Institute` on `about`); commit `3d1cd8942` with per-file `Test-Change:` trailers.
- **F4** reproducing command: `bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts --test-name-pattern 'autoplay rejection records the reason instead of passing the toggle proof'` — retried on `3d1cd8942`: `check f4-retry: 0` (green). Recorded **inconsistent**: the suite failure was a shared-browser contention (`browser_already_running`) with no cause in this leaf's diff (leaf touches no browser code); a green retry keeps the pass per the retry rule.
- `akrogon verify` on `3d1cd8942`: green. Criterion proofs c1-c4 unaffected (Summit fixture is not an input to them; leaf code unchanged this pass).

## check.fix pass 3 (merge red F5, 2026-11-05)

Second red merge: attempt `5049aed5`, rejected head `ab272231` (rebased onto `e429308a`), receipt `ecf00859` verify=1 — only failing test `client-voice-spine-adaptations.test.ts` transform replay. Reproducing command: `bun test --isolate ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`, red on rejected head (`check merge2-b-adaptations-red: 1`, B's log).

- Fix: the four `recording/briefs` TRANSFORMS entries switched `json_add` → `text_replaces` declaring the F3 allowlist additions verbatim (about gains `National Institute`, all four gain `NJ`); `original/` captures untouched; unrelated-drift checks preserved. Commit `00c937dca`.
- Green after: `check f5-green: 0` (4 pass); `check f3-recheck: 0` reruns the live recorded-brief comparison so provenance and producer stay in agreement.
- `akrogon verify` on `00c937dca`: green.

## Known limitations

- Pools-only place names (neighborhoods, qa-geo-scopes) remain rejected — the design's accepted cost, pinned by a negative case.
- `loadDisplayCheckCtx` guards `'geography' in config` because the gate fixture omits the key; required-by-type but absent at that boundary.

## Unverified criteria

None.

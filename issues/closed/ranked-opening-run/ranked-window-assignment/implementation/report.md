# Implementation report — ranked-window-assignment

## Base and head

- Prior base: `78ee9bb65c` (origin/main at pass start); refreshed mid-pass to `e6b9a72ed7` (final rebase).
- Committed head: `5b092d5a79` on `ranked-window-assignment`.
- Base `a2b1003dc7`: committed red criterion tests (planning pass).

## Changed files and reasons (worker returns folded in)

| Commit | Files | Why |
|---|---|---|
| `fd89002f40` | `_shared/libraries/ranked-window.ts` (new), `data/page-brief.schema.json` | U1: pure library + optional brief field (D1, D2, D4) |
| `212e29b849` | `ranked-window.ts` | A's lib fix: candidate enumeration end-desc/start-asc — the verify test's `{4,5}`/`{5,4}` literals required tail-first spread; all U1/U2 pins stayed green (see plan.md notes) |
| `f0695c02d2` | `prepare-briefs.ts` | U2: network-wide inventory, `windowsBySlug`, `ranked_window` on topn briefs, `link-rank-windows.json` artifact (D3, D4) |
| `dbe1127560` | `assemble-page.ts` | U4: `assemble()` delegates the ranked block to `checkRankedList`, window from `brief.ranked_window ?? null`, emission `code: detail` at paragraph-0 under `links` (D7) |
| `c0962ccb09` | `verify-network.ts` | U3: `rankedInventory` + assignment, `checkRankedList` per topn manifest page outside the stale-generation gate, `ITEM_KIND += ranked_list_window_mismatch: 'links'`, `repairBrief` carries `ranked_window` + client context on synthesized bases and drops stale `client_link` on non-planned copies (D3, D5, D9) |
| `59aec04b2f` | `link-payload-core.ts` | U5: excluded-window prose acceptance in `evaluateClientLinkPlan` — outside `ol`/`footer` holds; in-ol/footer fails (D8) |
| `d65f4a1769` | `page-kind-topn_list.md`, `repair-links.md`, `check-link-payload.md`, audit `SKILL.md` | U6: window contract + excluded-window prose rule + `link-rank-windows.json` input on instruction surfaces (D10, D11) |
| `5b092d5a79` | `one-client-link-e2e-runner.ts`, −`body-topn.md`, −`body-topn-client.md` | U7: topn bodies generated from `brief.ranked_window`; fixtures deleted with `Test-Change:` trailers (D12) |

## Commands and results

| Command | Commit | Result |
|---|---|---|
| `bun test .claude/skills/_shared/libraries/ranked-window.test.ts` | fd89002f40 | 12/12 (u1 log) |
| `bun test prepare-briefs.test.ts` | f0695c02d2 | 50/50 (u2 log) |
| `bun test verify-network.test.ts` | c0962ccb09 | 130/130 (u3 log) |
| `bun test assemble-page.test.ts` | dbe1127560 | 111/111 (u4 log) |
| `bun test link-payload-core.test.ts` | 59aec04b2f | 3/3 (u5 log) |
| `bun run-fixtures.ts --only client-link` | 59aec04b2f | 30/30 incl. `rank-excludes-prose`, `rank-excludes-footer` (u5 log) |
| `bun test cross-site-copy-rule.test.ts` | d65f4a1769 | 15/15 (u6 log) |
| `bun test one-client-link-e2e.test.ts` | 5b092d5a79 | 1 pass/23 expects (u7 log); pre-change baseline red on `ranked_list_window_mismatch` |
| cheap check (declared `checks` command) | 5b092d5a79 | `check cheap: 0 check-cheap-1793876538680-915669.log` (~4 min) |
| `akrogon verify` | 5b092d5a79 | `verify leaf 5b092d5a79…: green` (~4 min) |

Criterion→proof map: C1 assignment+schema → ranked-window.test.ts + prepare-briefs describe (green); C2 print/verify → verify-network describes + legacy window describe (green); C3 excluded-window audit → link-payload-core tests + run-fixtures scenarios (green); C4 instruction surfaces → cross-site-copy-rule describe (green); C5 chain → one-client-link-e2e (green).

## Known limitations

- Broad suite (`bun test` over the three touched skill test dirs) shows 24 fails identical on `origin/main` (parseSiteReview/reviewFreshness/readable-outbound-links) — pre-existing base red, no leaf cause; not filed as the cheap check is the declared gate and is green.
- `link-rank-windows.json` rewrites `generated_at` every prep run (U2 note).
- Excluded-window prose path unexercised in the e2e chain (fixture client is rank 1; unit+fixture tests cover it — U7 note).

## Unverified criteria

None. All five criterion proofs green on the committed head; `akrogon verify` green.

## check.fix after red merge (2026-11-05)

- Recorded command: `akrogon verify --attempt 80e3f178-6d6a-4daf-9160-30e4ab7551b3` → `verify merge 1294bb7363…: red` (exit 1). Failing output: `readable-outbound-links e2e > AC5.1/AC5.3 …` expected `repairs.repairs` `[]`, received one repair `site-1/best-tucson-hvac — ranked_list_window_mismatch: expected start 1 length 5, printed start 1 length 3`.
- Rejected run: base `ec6c52decca51f21768a9e46daa637249cace5ba`, head `1294bb736309ea7a5738a638bf373c89d7a888ea` (B then committed the wiring fix `ea401c56ba`).
- Reproducing command (narrowest, per protocol): `bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts --test-name-pattern 'AC5.1/AC5.3'`.
- Red on rejected head: `check fix-repro: 0 implementation/check-fix-repro-1793878346076-1855812.log` (run-check wraps; test exit 1, sole repair = the window mismatch B recorded).
- Cause: the checked-in fixture brief predates `ranked_window`, so verify's network-wide assignment gave the rank-planned page `{1,5}` while its unchanged seeded body prints `{1,3}` — the new gate working as designed; the stale fixture expectation, not a product bug.
- Repair (test-expectation correction, A's exception): `6f4a47a215` pins `ranked_window {start:1,length:3}` in the fixture brief — the window its seeded body prints (plan D12: pin the window, never rewrite the body). `Test-Change:` trailer on the commit.
- Green rerun, same command, head `6f4a47a215`, base `ec6c52decca…`: `check fix-repro: 0 implementation/check-fix-repro-1793878376924-1856512.log` (1 pass/36 expects); full file green `check fix-suite: 0 implementation/check-fix-suite-1793878382182-1856709.log` (10/10).
- `akrogon verify` on repaired head `6f4a47a215`: `verify leaf 6f4a47a215…: green`.
- Branch refresh: rebase onto `origin/main` after the fix — already up to date (`ec6c52decca` is current main tip; prior base `e6b9a72ed7` → current base `ec6c52decca`, prior head `740ae07ff2` → handed-off `ea401c56ba` → repaired `6f4a47a215`).

## check.fix round 2 — F9 merge-flake handoff (2026-11-05)

- Recorded command: `akrogon verify --attempt 29ebd950-1b38-4bdc-8ca5-aeeb5995e082` → `verify merge 6f4a47a215…: red` (exit 1); B's retry identical; `--known-red` judged fail (base `ec6c52decca` holds a whole-green run, never covers a red head). Failing unit on the retry: `dev-cf-workers-deploy/deploy-core.test.ts > capture waits for a fetch chained off a delayed response at both widths` — `Expected: 9983b8c1… Received: undefined` (response hash missing; the fetch at +2099ms raced viewport navigation at +2100ms). Rejected run base `ec6c52decca…`, rejected/retried head `6f4a47a215…`.
- Reproducing command (narrowest, B's recorded flags): `bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --test-name-pattern 'capture waits for a fetch chained off a delayed response at both widths'`.
- Rerun on this head (`6f4a47a215`, base `ec6c52decca`): green twice — `check fix9-repro: 0 implementation/check-fix9-repro-1793879366440-2285842.log` and `check-fix9-repro-1793879379734-2286192.log` (1 pass/4 expects each). The merge-run failure is a timing flake in an unrelated browser-capture test; no touched file or plausible cause in the leaf diff, so no repair is needed and no product or test change was made.
- `akrogon verify` on the unchanged head: green receipt reused (run `5bffd4cd-…`, tree `ff78ec3576…`, command `bun run framework:verify:cheap` exit 0).
- Refresh: `git fetch` + rebase — already up to date; head `6f4a47a215`, base `ec6c52decca` unchanged.

# Brief U2: update-replay E2E spec + package scripts + runbook

## 1. Goal

Own the Playwright spec, both package-script lines, and the runbook update-loop section (plan D8, D11, checklist steps 13-14). No other files.

## 2. Numbered acceptance criteria

- C1: `.claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs` reads `SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR` and `SATELLITE_UPDATE_REPLAY_PAGE_JSON` (`{live_url, expected_text}`), loads the URL in headless Chromium, asserts 200 plus body containing `expected_text`, writes its trace under the evidence dir via the package script's `--output`, records no video, and fails with a clear message when env is missing.
- C2: `test:e2e:satellite-update-replay` package script mirrors live-replay's line exactly in shape: `playwright test .claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs --trace=on --output="${SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR:?SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR is required}/e2e"`.
- C3: `replay:satellite-update` package script runs `bun .claude/workflow/scripts/run-satellite-update-replay.ts` (flags pass through; the script itself lands in U3-U5).
- C4: Runbook `Fixture Replay`-adjacent update-loop section names the run command, evidence location `.temp/satellite-update-replay/<revision>/`, live-step inputs (`--hosting-config`, `--hosting-label`, `--hostname`), and the credential note (values live in the consumer's gitignored `.env` under the names from the chosen `cf_hosting_pool[]` entry; hostname is not a secret).
- C5: The spec is proven against a local `serveStatic` fixture page: pass case (200 + text found), fail case (wrong text fails), trace file written to the `--output` dir. Loopback only; no real URL is ever fetched.

## 3. Read-first list

- Pattern to copy: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay/.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs` (env contract, `watch(page)`, `serveStatic` use) — read-only, mirror the shape, do not copy war-story comments
- Its package line: `test:e2e:satellite-live-replay=playwright test ... --trace=on --output=...` in that worktree's `package.json` — same shape for C2
- `.claude/hooks/infrastructure/browser-policy.ts` (`playwright-package-script` allowance: invoked via `npm run`)
- `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic(root, null)`)
- `.claude/workspaces/seo/satellite-network/runbook.md` (style + placement)
- This skill folder's `ponytail.md`
- Index only on a gap in this list.

## 4. Change list and needed interfaces

- New: `.claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs` -> C1 C5
- Edit: `package.json` `scripts` (add the two lines; touch nothing else) -> C2 C3
- Edit: `.claude/workspaces/seo/satellite-network/runbook.md` (one section) -> C4
- Chunks that must land first: none. Paths owned: the spec file, two `package.json` lines, the runbook section. Shared resource: none.
- Binding facts: `@playwright/test` 1.63.0 is already a dev dependency; browser binary installs with `npx playwright install chromium` (policy-allowed); the run script (U5) invokes the spec via `npm run test:e2e:satellite-update-replay` with the two env vars set; `--trace=on --output=<dir>` produces the trace artifact.

## 5. Do-not, reasons and exceptions

- Do not touch live-replay's spec, any other package script, or any other runbook section: sibling-owned or out of scope. Exception: none.
- Do not add video, screenshots, or extra assertions (console-error watch is fine, page scope only): the brief wants one text assertion plus trace. Exception: none.
- Do not fetch any non-loopback URL in verification: no live hostname exists yet and real calls are forbidden. Exception: none.
- Do not write the run script: U3-U5 own it. Exception: none.
- Restated: sibling files and extra package/runbook edits are out; spec stays minimal (one page, one text, trace); verification is loopback-only; the run script belongs to later units.

## 6. Ordered steps

1. Read the live-replay spec + package line; write the spec per C1 (C1). Advisory size: ~3 files, under 16 turns; beyond that return a mismatch with evidence.
2. Add the two package lines (C2 C3). Run `bun install` in the worktree first.
3. Write the runbook section (C4).
4. Prove C5: temp fixture dir with a page containing a marker string, `serveStatic` on loopback, run the spec file directly with env set (pass case), rerun with wrong `expected_text` (fail case), confirm trace output under the `--output` dir. Install chromium first if missing (`npx playwright install chromium`).
5. Run the section-7 command.

## 7. Commands

```bash
export AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when C1-C5 hold with pasted pass/fail spec runs, trace path evidence, the section-7 result, and the exact added package lines + runbook section quoted. `npm run` wiring of the spec is verified by B after U5 lands (script-owned invocation); record that as the one unverified criterion if this unit cannot trigger it.

Changed files and reasons:
- .claude/browser-core/tests/e2e/satellite-update-replay.spec.mjs (new) - C1/C5: reads SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR + SATELLITE_UPDATE_REPLAY_PAGE_JSON ({live_url, expected_text}), asserts 200 + body text, console/pageerror watch (favicon tolerated), throws when env missing.
- package.json (2 lines) - C2 test:e2e:satellite-update-replay mirroring live-replay's shape; C3 replay:satellite-update -> bun .claude/workflow/scripts/run-satellite-update-replay.ts.
- .claude/workspaces/seo/satellite-network/runbook.md (12 lines) - C4: "Update-Loop Replay" section after "Fixture Replay" naming run command, evidence dir .temp/satellite-update-replay/<revision>/, live-step inputs, credential note.
Tests run:
- bun install (clean)
- Pass case: serveStatic(.temp fixture page "U2-REPLAY-MARKER refreshed copy") on 127.0.0.1:36683 + playwright test with both env vars -> 1 passed; trace at .temp/u2-e2e-check/evidence/e2e/.claude-browser-core-tests-667fb--page-serves-refreshed-text/trace.zip; no video files.
- Fail case: expected_text "TEXT-THAT-DOES-NOT-EXIST" -> spec exited non-zero, toContain assertion failure at spec line 45.
- Section 7: bun run hooks:parity -> 17 pass 0 fail; bun run contracts:verify -> "contracts: ok" (pre-existing warnings in test-audit-backlink-portfolio).
Known limitations: verification was loopback-only per brief; the live_url was a local serveStatic origin, never a real hostname.
Unverified criteria: C1's npm-run invocation path (npm run test:e2e:satellite-update-replay with both env vars set) is exercised by B only after U5 lands; verified here via direct playwright invocation with identical flags.

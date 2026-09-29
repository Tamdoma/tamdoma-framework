# Brief-4: E2E spec + package script + runbook + README

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-4.md`.

## 1. Goal

Implement plan D8/D9 (C7, C9): the Playwright spec, the `test:e2e:satellite-live-replay` package script, the runbook's live-replay lines, and the e2e-lane README paragraph.

## 2. Numbered acceptance criteria

- AC1: `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs` (new) serves each site dist + STATUS.html via `serveStatic(root, null)`; per site opens home, one depth-2 page, a missing path (asserts status codes, the site's 404 page, followed internal links, no console error, no Astro marker); opens STATUS.html (asserts one review row per site with a resolving evidence link). Site list comes from the section-4 env contract.
- AC2: the spec runs green headless against a scratch fixture (two tiny sites + STATUS.html in tmp): `npx playwright test <spec> --trace=on --output=<tmp>/e2e` exits 0 with traces retained; a scratch negative (missing 404 page) exits non-zero. If the Chromium binary cannot be installed in this environment, stop and return a mismatch with the install evidence (B runs the real E2E during the live run).
- AC3: root `package.json` gains `test:e2e:satellite-live-replay` invoking exactly the verified CLI form (trace on, output under `$SATELLITE_REPLAY_EVIDENCE_DIR/e2e`); `@playwright/test` stays pinned at 1.63.0; no other dependency change. Browser policy holds: engine code under `.claude/browser-core/`, invoked only via the `test:e2e*` script.
- AC4: `.claude/workspaces/seo/satellite-network/runbook.md` "Satellite Network v2 Route" section gains the run command, the evidence location `.temp/satellite-live-replay/<revision>/`, and the E2E package script name (append after the existing final-STATUS sentence; keep the diff to added lines).
- AC5: `.claude/browser-core/tests/README.md` gains one e2e-lane paragraph (grep the file for every lane-count claim and update each). No other doc changes.
- AC6: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic` contract) and its `.test.ts` (usage pattern).
- `.claude/browser-core/tests/README.md` + one existing spec-shaped test for style.
- `.claude/hooks/infrastructure/browser-policy.ts` lines ~84-85 and ~716-719 (the two rules to satisfy).
- Brief-2's landed `run-satellite-live-replay.ts` E2E-invoke block (writer side of the env contract).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs` (new dir + file). Reader side of the binding env contract: `SATELLITE_REPLAY_EVIDENCE_DIR` (abs evidence dir) and `SATELLITE_REPLAY_SITES_JSON` (abs path to `{sites: [{site_id, dist_dir, depth2_path}], status_html}`). Import `serveStatic` via the verified relative path to `.claude/skills/_shared/libraries/static-http.mjs` (verify by resolution from the spec file, not by counting `../` from memory). `@playwright/test` 1.63.0 is the runner (`package.json:136`). Verify the exact CLI flags (`--trace`, `--output`) against the installed `npx playwright test --help` and record them in the report. If the landed run script's writer side differs from this contract, stop and return a mismatch with the diff (do not paper over it).
2. `package.json`: add the `test:e2e:satellite-live-replay` script only.
3. `.claude/workspaces/seo/satellite-network/runbook.md`: added lines only, anchored after "Final STATUS is written by `network-deploy`."
4. `.claude/browser-core/tests/README.md`: e2e paragraph (+ lane-count claim updates in the same file).

## 5. Do-not, reasons and exceptions

- Do not put browser-engine code outside `.claude/browser-core/` (browser-policy blocks it). Exception: none.
- Do not add or upgrade dependencies (`@playwright/test` 1.63.0 is already pinned). Exception: none.
- Do not change the env contract unilaterally (brief-2 owns the writer side). A landed difference is a mismatch with the diff, not a local fix. Exception: a revised brief from B.
- Do not rewrite the runbook section or README beyond the scoped additions (minimal diff). Exception: lane-count claims in README that would otherwise go stale.
- Do not run the live replay (N1). Scratch fixtures only. No exception.
- Restated: engine code stays in browser-core; deps stay pinned; contract differences are mismatches with evidence; doc edits stay additive. Only a revised brief from B authorizes a change.

## 6. Ordered steps

1. Verify installed Playwright CLI flags + `serveStatic` import resolution; install Chromium (`npx playwright install chromium`) or return mismatch with evidence. (AC2 precondition)
2. Write the spec; build the scratch fixture (two tiny sites with home + depth-2 + 404, STATUS.html with two rows + evidence links). (AC1)
3. Run green on the scratch fixture; break the 404 page and run red; restore. Paste both. (AC2)
4. Add the package script; run it against the scratch fixture via env vars to prove the script form. (AC3)
5. Runbook lines + README paragraph with lane-claim grep. (AC4, AC5)
6. Section-7 command; paste results.

Advisory size: 4 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted Playwright invocations from section 6 for red/green evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold with pasted green + negative-red Playwright output, the verified CLI-flag record, the package-script proof run, doc diffs, and a passing section-7 run. No end-to-end artifact is owed by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

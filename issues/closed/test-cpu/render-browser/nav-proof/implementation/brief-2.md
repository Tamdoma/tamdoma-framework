# Sub-brief 2: nav-proof U2 — chrome-copy bounded rerender

Worktree: `/home/ivan/.akrogon/worktrees/framework/nav-proof-u2` (detached at the leaf HEAD `3008d9008`).

## 1. Goal

Bound the rerun determinism block in `chrome-copy-e2e-run.ts` so the network's five sites render once and only one site rerenders, per leaf plan D5 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/render-browser/nav-proof/plan.md`).

## 2. Acceptance criteria

1. `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` is green in your worktree.
2. The runner still calls `renderSites(NETWORK_ID, SITES, renderOpts)` once for the initial render; every other check (`verify.pass`, `repair.*`, `neg.*`, `nav.label`/`nav.footer`, `nf.*`, `chrome.only`, `stale.*`) is unchanged.
3. The second `renderSites` call becomes `renderSites(NETWORK_ID, ["site-1"], renderOpts)` with:
   - `rerender.targets` asserting `summary2.sites` is exactly `["site-1"]`,
   - `rerender.hash:site-1` asserting `distHash("site-1")` equals its first-render hash,
   - `peer.readonly` asserting `distHash("site-5")` equals `firstHashes["site-5"]` and the site-5 ledger phase-log slice is unchanged (existing assertion shape).
4. No `renderSites(NETWORK_ID, undefined, ...)` call remains.
5. `chrome-copy-e2e.test.ts` expected-id table matches: `rerender.hash:site-1` only (drop site-2/3/4 ids).

## 3. Read-first

- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts` (657 lines — the rerun determinism block sits after the dist assertions, before `stale-after-chrome-edit`)
- `.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:453-471` — explicit `siteIds` array is honored verbatim
- This skill's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`chrome-copy-e2e-run.ts`, in the section `// ---------- rerun determinism + peer read-only ----------`:

- Replace `const summary2 = await render.renderSites(NETWORK_ID, undefined, renderOpts);` with `await render.renderSites(NETWORK_ID, ["site-1"], renderOpts)`.
- `rerender.targets` check: `summary2.sites.map((s) => s.siteId).join(",") === "site-1"`.
- Keep the peer/ledger comparison code; the loop `for (const siteId of SITES.slice(0, 4))` becomes just the site-1 check (`rerender.hash:site-1`).
- Nothing else changes: verify gate, repair lane, negatives all stay.

`chrome-copy-e2e.test.ts`: update the `for` loop that asserts `rerender.hash:<id>` for sites 1–4 to assert only `rerender.hash:site-1` (keep `peer.readonly`, `rerender.targets` entries in the expected list — they already exist? confirm `rerender.targets` is asserted; if not in the expected list add it).

## 5. Do-not

- Do not touch any other file or delete any other check; the byte-stability assertion scope narrows from 4 sites to 1 by design (criterion 3 still holds: target selection, peer bytes, rerender bytes all still proven).
- Do not add a render; do not reorder stages.
- Do not run `akrogon verify` or other test files; no pattern-based process kills.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Apply the §4 edits.
3. Run the targeted test green (§7); a full run takes ~4–9 minutes wall — run it backgrounded and poll.
4. Commit the two files with the `Test-Change` trailers (§8).

Advisory size: 2 files, under ~30 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted test: `bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts` from the worktree root (background + poll).

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold, commit on the detached HEAD. Report back: commit id, pass output tail, changed files and reasons.

Commit message must end with:

```
Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts nav-proof rewrite: bounded single-site rerender (brief criteria 3-4)
Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts nav-proof rewrite: expected check-id table updated for bounded rerender
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

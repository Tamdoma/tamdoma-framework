# Sub-brief 3: nav-proof U3 — contact-page bounded rerender

Worktree: `/home/ivan/.akrogon/worktrees/framework/nav-proof-u3` (detached at the leaf HEAD `3008d9008`).

## 1. Goal

Bound the render-rerun block in `contact-page-e2e.test.ts` so the four affected sites render once and only one site rerenders, per leaf plan D6 (`/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/render-browser/nav-proof/plan.md`).

## 2. Acceptance criteria

1. `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` is green in your worktree.
2. The first `renderSites(NETWORK_ID, [...AFFECTED], opts)` call and all its assertions stay.
3. The second render call (currently `renderSites(NETWORK_ID, [...AFFECTED], opts)` again asserting `second.sites[*].distHash === firstDist`) becomes `renderSites(NETWORK_ID, ["site-1"], opts)` asserting `summary.sites` is exactly `site-1` and `site-1`'s returned `distHash` equals its first-render `firstDist` hash; the per-site loop over `second.sites` is removed.
4. Add an assertion in that same block that site-5's dist tree hash is unchanged: `await treeHash(join(net.artifactRoot, "site-5", "07-build", "dist"), [])` equals the value recorded right after the first render — record a `firstDist` entry for `"site-5"` too (its dist exists because the first render runs `runPlan`... verify: the first render call is `[...AFFECTED]` only; if site-5 has no dist after the first render, capture site-5's siteRoot tree bytes with the existing `treeBytes` before and after the bounded rerender instead and assert byte-identical).
5. Everything else unchanged: pool-halt negatives, update-cycle byte-identical planner checks, page-level dist assertions, footer-link walk.

## 3. Read-first

- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` (417 lines — the block to change starts around line 275, `// Render rerun: same inputs, identical dist trees.`)
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts` — `treeBytes`, `assertByteIdentical`, `distFile`, `AFFECTED`, `PEER` (site-5)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts:453-471` — explicit `siteIds` honored verbatim
- This skill's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`contact-page-e2e.test.ts`, first test only:

- Where `firstDist` is populated (`for (const siteId of AFFECTED) firstDist.set(siteId, await treeHash(...))`), also record site-5's dist hash if `07-build/dist` exists, else record site-5's whole site tree via `treeBytes`.
- Replace the second `render.renderSites(NETWORK_ID, [...AFFECTED], {...})` call with `render.renderSites(NETWORK_ID, ["site-1"], {...})`.
- Assert `second.sites.map((s) => s.siteId)` deep-equals `["site-1"]`, and `second.sites[0].distHash === firstDist.get("site-1")`.
- Assert site-5 untouched per criterion 4.
- `treeHash` is already imported in the test file; `treeBytes`/`assertByteIdentical` are exported by the fixtures module.

`contact-page-e2e.fixtures.ts`: no changes expected; edit only if an export is genuinely missing.

## 5. Do-not

- Do not touch planner/update-cycle/pool negative tests; they already prove plan determinism without re-rendering.
- Do not add extra renders or assertions beyond §4.
- Do not run `akrogon verify` or other test files; no pattern-based process kills.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Apply the §4 edits.
3. Run the targeted test green (§7); the suite takes ~4–9 minutes wall — run it backgrounded and poll.
4. Commit with the `Test-Change` trailer (§8).

Advisory size: 1 file, under ~25 turns.

## 7. Commands

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- Targeted test: `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` from the worktree root (background + poll).

## 8. Done-when, evidence and report

Done when: criteria 1–5 hold, commit on the detached HEAD. Report back: commit id, pass output tail, changed files and reasons.

Commit message must end with:

```
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts nav-proof rewrite: bounded single-site rerender + peer untouched assertion (brief criteria 3-4)
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

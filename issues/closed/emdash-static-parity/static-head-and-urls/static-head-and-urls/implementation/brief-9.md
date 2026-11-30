# Brief W2U9 — repair F8+F4-remainder: precise emdash-output marker, canonical-free noindex retained pages

## 1. Goal

Repair review-B round-2 findings F8 and the F4 remainder. F8: write-profile must stage approved static output even when the site legitimately owns `public/server/` assets, while still never staging the emdash SSR build. F4 remainder: a noindex retained storefront page must omit its canonical, matching the valid canonical-free static noindex form. Reproduction tests are committed and red; your code turns them green. Plan decisions refined in the leaf plan.md `## Implementation notes — check.fix round 2`.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — "a write-profile rerun with a public server asset in the static dist still stages the approved tree" passes. Currently red: nothing stages because `dist/server/` exists. The round-1 test "a write-profile rerun with the emdash build in dist preserves the approved static tree" must ALSO still pass: `dist/server/wrangler.json` still suppresses staging.
2. `.claude/skills/dev-build-emdash/test/static-parity.test.ts` — "a noindex retained storefront page keeps robots parity and leaves the sitemap" passes. Currently red: crawl exits 1 because the converted page emits canonical where the canonical-free static page has none. The test now also asserts the crawled product page contains robots noindex and no canonical.
3. All other tests in both files unchanged in outcome.
4. You write and edit no test file. A test red after your correct code is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — the staging block (the `distIsStaticOutput` check) and the `fileNoindexRoutes`/`rewriteStaticRoute` call sites.
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — `rewriteStaticRoute`'s seo block emission: the round-1 `robotsExpr` and the canonical line.
- The reproduction tests in the two test files — read only, never edit.
- Leaf plan.md `## Implementation notes — check.fix round 2` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md`.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Paths you own:

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`

Chunks that must land first: none. Creation commit: 66fb4385a4c982b3e2d73644d1da84387d22299a

Required changes:

1. **F8 — write-profile.ts staging marker.** The emdash-output test is the existence of `dist/server/wrangler.json` (the cloudflare adapter's emitted worker config — `startProductionEmDash` runs `wrangler dev -c dist/server/wrangler.json`). Static output is: `dist/.build-origin.json` exists AND `dist/server/wrangler.json` does not exist. A site-owned `public/server/` asset directory never contains `wrangler.json`. Update the `distIsStaticOutput` check and its comment. Verify against the two rerun tests: the emdash-build repro writes `dist/server/wrangler.json` (suppressed, correct) and the new public-asset repro writes only `dist/server/readme.txt` (stages, correct).
2. **F4 remainder — route-families.ts canonical omission.** In `rewriteStaticRoute`, when the route is noindexed (the same runtime pathname-set membership the round-1 `robotsExpr` computes), the canonical must be null. The canonical expression is currently unconditional `new URL(Astro.url.pathname, '<origin>').href`. Make the membership check once in the generated frontmatter (a const) and use it for BOTH the robots and the canonical fields: noindexed → `robots: 'noindex'`, `canonical: null`; otherwise unchanged behavior. When the caller passes no noindexed routes, the generated code must be byte-identical to round 1's (the never-slash parity invariant depends on it). Check how the layout consumes `seo.canonical`: `null` must mean "no canonical link tag" — verify in `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` (read only) before writing; if the layout renders a canonical for null, that is a mismatch returned to A, not a fix you make in files you do not own.

Do NOT change: `verify-sitemap.js`, `crawl-compare.ts`, build-seed (the `{routes, noindex}` write is already correct), the sitemap route filters, kitSeoMeta, any test file.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — planned tests are locked; a red or wrong test is a mismatch returned to A with evidence. Exception: a revised brief from A authorizing the change.
- Do NOT change behavior for routes that are not noindexed — the never-slash byte-identity invariant and the existing canonical parity depend on it. Exception: none.
- Do NOT widen the marker beyond `dist/server/wrangler.json` — a broader heuristic reintroduces F8; a narrower one reintroduces F1. Exception: evidence that the adapter emits a different filename; then return a mismatch with the evidence.
- Standing: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once. Exception: none.
- Standing: run commands unattended — no command that waits on a human; no poll or sleep loops; run a slow command once in the foreground with the tool timeout set above its expected run time; re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers your commands and you read only this brief, so the rule reaches you only here; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. Stop a run with `akrogon stop-run <run-id>` and return a run you cannot stop that way as stuck in your report.

Reasons restated: tests are locked because A owns the proof surface; byte-identity for the unaffected path is the leaf's core regression invariant; the narrow marker is the precise contract of the SSR build; the stash ban protects sibling work; the unattended rule exists because no human is present.

## 6. Ordered steps

Advisory size: 2 files, under 16 turns.

1. Read the plan notes round 2 and both repro tests.
2. write-profile.ts marker. Run both rerun tests by pattern (`preserves the approved static tree` and `still stages the approved tree`): both green. Run the full write-profile lane.
3. route-families.ts canonical omission. Run the F4 test by pattern (minutes-sized — production build inside; 900s tool timeout): expect green.
4. Full lanes in section 7. Commit exactly one commit.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>`, citing the printed `check <label>:` lines:

```
akrogon run-check --name u9-write-profile-lane -- bash -c 'cd <worktree> && timeout 600 bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts'
akrogon run-check --name u9-f4-test -- bash -c 'cd <worktree> && timeout 900 bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts --test-name-pattern "noindex retained storefront"'
akrogon run-check --name u9-route-families-lane -- bash -c 'cd <worktree> && timeout 300 bun test ./.claude/skills/dev-build-emdash/test/route-families.test.ts'
```

Skip the third lane only if the file does not exist; say so in the report. Do NOT run `static-parity.test.ts` whole — A runs it as the criterion proof.

## 8. Done-when, evidence and report

All commands green, both repro tests passing, pre-existing tests unchanged. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

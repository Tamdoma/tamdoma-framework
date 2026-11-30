# Sub-brief 3 — W1U3 staticDistDir precedence + build-seed noindex (static-head-and-urls)

## 1. Goal

Implement plan decision D9 of the static-head-and-urls leaf: `staticDistDir` tries `dist-static` first, build-seed calls it instead of its own loop, and build-seed sets `seo.noIndex` when the route's page in dist-static carries a robots meta containing `noindex` — read from the HTML, never the data file. Plan decision IDs: D9. Leaf plan: `issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. `staticDistDir` in `scripts/lib/convert-shared.ts` iterates `["dist-static", "dist"]` (dist-static first).
2. `build-seed.ts` replaces its own `["dist-static", "dist"]` or `["dist", "dist-static"]` loop at ~:160 (lang detection) with a call to `staticDistDir` — one home for the pick.
3. build-seed sets `seo.noIndex: true` on a seeded entry when the HTML page for its route in the static dist carries `<meta name="robots" content="...noindex...">` (case-insensitive substring is fine, matching what verify-sitemap does). The HTML is the source; a robots marker in a data file or elsewhere never triggers it. Thread the noindex into the seed's seo fold wherever build-seed writes per-entry seo (check `scripts/lib/offer-content.ts` `seoFor` too — if the seed's seo shape flows through it, extend it there, not in a second place).
4. `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the `staticDistDir prefers dist-static over dist` unit passes; the `write-profile reads the build profile from dist-static when both trees exist` behavioral test needs U1's static-build.json write as well — if it still fails only on the ENOENT for static-build.json, note it; if staticDistDir picks dist-static correctly your part is done. The pre-existing tests in this file must stay green.
5. `bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts` — all green (pre-existing suite; your change must not regress it). Check for and keep green any `convert-fit.test.ts` since convert-fit reads through staticDistDir.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` — `staticDistDir`
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` — :160 loop, seo write path, how routes map to dist HTML pages
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` — `seoFor` shape
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the two new tests (search `staticDistDir`)
- `.claude/skills/dev-build-emdash/test/build-seed.test.ts` — existing contract
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts`
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts` (only if the seo fold flows through it)

Chunks that must land first: none (wave 1). Shared test resource: none.

Interface note: the integration proof of the noindex seed lives in static-parity test 1 (the noindex /about converts to robots noindex with no canonical). That test stays red at your stage for many other reasons; your targeted evidence is the unit-level behavior. Verify your noindex seed logic with a scratch conversion if cheap: copy the fixture, inject a robots noindex meta into one dist HTML page, run write-profile+build-seed, inspect `.emdash/seed.json` for `noIndex: true` on that entry. If write-profile blocks the scratch conversion for unrelated missing pieces, the inspection is optional — report what you did.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch `write-profile.ts`, `convert-fit.ts`, `route-families.ts`, `export.ts`, `compare.ts`, `verify-sitemap.js` or anything under `dev-build-astro/` — other workers own those. `convert-fit.ts` also reads `staticDistDir` — your flip fixes it automatically; do not edit the file.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

## 6. Ordered steps

1. Flip the array order in `staticDistDir`.
2. Replace build-seed's own loop with `staticDistDir`.
3. Implement the robots-noindex read from dist HTML and the seo.noIndex seed write.
4. Run the targeted tests; iterate.
5. Optional scratch verification of the seed output (section 4 note).

Advisory size: 2-3 files, under 40 turns. build-seed/write-profile suites take minutes — batch iterations.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/build-seed.test.ts
bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. Use a 1200-second tool timeout per write-profile run.

## 8. Done-when, evidence and report

Your share of the targeted tests green, U1-dependent residuals noted. Commit exactly one commit containing all unit work, message naming the unit. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

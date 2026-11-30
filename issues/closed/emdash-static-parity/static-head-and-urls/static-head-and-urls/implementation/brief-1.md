# Sub-brief 1 — W1U1 converter write side (static-head-and-urls)

## 1. Goal

Implement plan decisions D1 and D2 of the static-head-and-urls leaf: write-profile writes `src/emdash/static-build.json` recording the static build's slash policy and title form, mixed title forms are a convert-fit finding, and `rewriteStaticRoute` rewrites titles according to the detected form. Plan decision IDs: D1, D2. Leaf plan: `issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. `write-profile.ts` writes `src/emdash/static-build.json` with shape `{"version":1,"trailing_slash":<value>,"title_form":<value>}` where `trailing_slash` comes from the static dist's `.build-origin.json` (`trailing_slash` key) and `title_form` is the detected form. The file lands through the same `put`/written-paths mechanism the other `src/emdash/*.json` files use, so `computeWrittenPaths` in `export.ts` reports it (verify; if `computeWrittenPaths` enumerates rather than globs, add the path).
2. Title detection: for every page of the static build, compare its rendered `<title>` in the dist HTML against `meta.title + " | " + <site title>` (form `suffixed`) and against `meta.title` alone (form `bare`). The fixture's data meta titles already end with the site suffix, so suffix presence alone is NOT detection — the comparison must use the meta.title-derived forms. All pages one form: that form. Mixed: conversion stops at convert-fit naming every page whose form differs from the majority, with its form. Detection runs inside the convert-fit/write-profile path (test 3 expects write-profile exit non-zero with output containing `TITLE_FORM` and the page routes).
3. `rewriteStaticRoute` in `scripts/lib/route-families.ts` (currently hard-codes `pageTitle + ' | ' + siteName` at ~:227): under `suffixed` it keeps exactly today's behavior; under `bare` it writes `metaTitle` with no suffix. write-profile passes the detected form down (rewriteStaticRoute runs inside write-profile, no file read needed).
4. The never-slash fixture conversion is byte-identical to today in behavior: `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the pre-existing 61 tests stay green; the three new reds (static-build assertions in happy path, staticDistDir order unit, both-trees behavioral test) need U3's staticDistDir flip to fully pass — you implement only your share: the static-build.json assertions in `happy path converts the fixture` and `write-profile reads the build profile from dist-static when both trees exist` (the behavioral test also requires staticDistDir preferring dist-static, which is U3's — if that test stays red solely because staticDistDir still returns dist first, that is expected at your stage; note it in your report).
5. `bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts -t "mixing title forms"` — the mixed-title test passes: write-profile exits non-zero, output contains `TITLE_FORM` and `/about`.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (:294 fit findings gate, :405-470 write section, :551/:563 rewriteStaticRoute calls)
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` (`staticBuildFindings` :232, FitFinding shape :69)
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` (:227 title rewrite, its exported rewrite functions)
- `.claude/skills/dev-build-emdash/scripts/export.ts` (`computeWrittenPaths` :113)
- `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` (`readBuildOrigin`, `staticDistDir`)
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` (how meta titles and site title are read from src/data — reuse, don't reinvent; the site title source)
- `.claude/skills/dev-build-emdash/test/static-parity.test.ts` — the contract (read the mixed test and the static-build assertions)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` — the two new tests near the end plus the happy-path additions
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`
- `.claude/skills/dev-build-emdash/scripts/export.ts` (only if the written-paths enumeration needs the new file)

Chunks that must land first: none (wave 1). Shared test resource: none. Worker worktree creation commit: see the prompt tail (leaf HEAD at wave 1).

Interface contract other units depend on (do not deviate):
- File: `src/emdash/static-build.json`, exact shape `{"version":1,"trailing_slash":"always"|"never","title_form":"suffixed"|"bare"}` — written with a trailing newline, 2-space indent like the other written JSON.
- Consumers in later units static-import this file at module scope; nothing here needs to exist for your tests beyond what write-profile writes.

Title detection data source: the per-page `meta.title` lives in `src/data/<collection>/<slug>.json`; the site title comes from the same source build-seed reads (follow build-seed). The mapping from data files to routes/dist html pages exists in build-seed — mirror its enumeration rather than inventing a second one. Pages without a data meta title (e.g. 404) are excluded from detection. If the enumeration proves unworkable, return a mismatch with evidence.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked after planning; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch `convert-shared.ts`, `build-seed.ts`, `compare.ts`, `crawl-compare.ts`, `verify-sitemap.js` or anything under `dev-build-astro/` — other workers own those; overlapping edits collide at cherry-pick. Exception: none.
- Do not change the rewrite behavior for `suffixed` — byte-identity for never-slash suffixed sites is a locked invariant.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity (simpler single command, configured runner, read/edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a seat's command and you read only your brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` for a run you started.

## 6. Ordered steps

1. Read the read-first files. Trace how build-seed enumerates pages with their meta titles and the site title.
2. Implement title detection and the `TITLE_FORM_MIXED` (name the code yourself; output must contain `TITLE_FORM` and the mixed page routes) convert-fit finding.
3. Implement the static-build.json write in write-profile.
4. Pass the detected form into rewriteStaticRoute and implement the bare branch.
5. Check `computeWrittenPaths` covers the new file; amend if it enumerates.
6. Run the targeted tests (section 7). Iterate until your share is green.
7. Also run `bun test ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts` if it exists and keep it green.

Advisory size: about 4 files, under 60 turns. write-profile tests take minutes per run — batch your iterations.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts
bun test --test-name-pattern "mixing title forms" ./.claude/skills/dev-build-emdash/test/static-parity.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. The write-profile suite takes several minutes — use a 1200-second tool timeout per run.

## 8. Done-when, evidence and report

Your share of the targeted tests green, with the U3-dependent residual noted if present. Commit exactly one commit containing all unit work, message naming the unit. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief 6 — W3U6 crawl-compare record, layout, 404 fallback (static-head-and-urls)

## 1. Goal

Implement plan decision D6 of the static-head-and-urls leaf: crawl-compare writes its output tree in the carried layout (`<route>/index.html` with `format: "directory"` when the build policy is `always`, `<route>.html` with `file` when `never`), its `.build-origin.json` record carries the real policy instead of hard-coded values, and the plain-text 404 fallback is deleted. Plan decision IDs: D6. Leaf plan: `issues/open/emdash-static-parity/static-head-and-urls/static-head-and-urls/plan.md` in the registered checkout (read-only context).

## 2. Numbered acceptance criteria

1. `crawl-compare.ts` reads the carried slash policy. Source of truth: the converted project's `src/emdash/static-build.json` (`trailing_slash`). The compare runs against converted projects, which since W1U1 always carry the file — read it once at crawl start; a missing or malformed file is a hard error naming the file (the design's missing-file-fails rule applied at the crawl boundary). Alternatively read `dist-static/.build-origin.json` if the policy proves more correct there — but prefer the static-build.json home since the record is the converter's contract; if you deviate, say why in the report.
2. `fileForRoute` (~:183) and the write path: when policy is `always`, each page's HTML is written to `<route>/index.html` (root stays `index.html`); when `never`, `<route>.html` as today. The `.build-origin.json` record writes `format: "directory"` / `trailing_slash: "always"` or `format: "file"` / `trailing_slash: "never"` respectively — replacing the hard-coded values at ~:366-369.
3. The plain-text 404 fallback is deleted: `404.html` written into dist-emdash is always the bytes the serve answered for the unknown-path probe (serveApproved already serves `/404` with status 404 — the fallback path that synthesizes or substitutes plain text goes; inspect the current logic and remove the dead/substituting branch). The fetched real 404 HTML must be the bytes written — verify against the existing test expectations in crawl-compare.test.ts (`Page not found`, robots noindex, `<header`).
4. `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — all green (9 tests, ~3 minutes). This suite runs full conversion chains; W1/W2 commits have landed, so the chain is complete.
5. `bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts` — the three integration tests are the leaf's end-to-end proof. Run it. If failures trace to crawl-compare's own surface, fix them; failures rooted in another unit's surface (kit runtime, seed, write-profile) are NOT yours — report them verbatim as unverified/mismatch evidence and still return your commit.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — whole file: `serveApproved`, `fileForRoute` (:183), the record write (:366-369), the 404 fetch/fallback, UNKNOWN_ROUTE
- `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` — the pinned-crawl assertions
- `.claude/skills/dev-build-emdash/test/static-parity.test.ts` — test 1's crawl-layout assertions (`about/index.html` exists, `about.html` absent, record format/trailing_slash)
- `_shared/libraries/file-route/index.js` — `fileUrl`/`fileRoute` semantics for directory vs file (why the layout matters)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`

Chunks that must land first: W1U1 (static-build.json writer), W1U2 (compare/verify-sitemap — compare.ts is theirs, do not touch), W1U3 (seed), W2U4/U5 (kit runtime). They are merged on the leaf branch you branch from.

Interface: the integration test reads `dist-emdash/.build-origin.json` expecting exactly `format` and `trailing_slash` string values, plus `<route>/index.html` layout. `verify-sitemap.js`'s emdash branch (W1U2) reads the same record through `readUrlPolicy` — consistency is the integration proof.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch `compare.ts`, `verify-sitemap.js`, `write-profile.ts`, `build-seed.ts` or anything under `dev-build-astro/` — those landed in earlier waves and belong to other units.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand; to set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>` for a run you started.

## 6. Ordered steps

1. Read crawl-compare.ts end-to-end; implement the policy read, layout and record.
2. Delete the plain-text 404 fallback.
3. Run the crawl-compare suite; iterate to green.
4. Run static-parity; triage per acceptance criterion 5.

Advisory size: 1 file, under 40 turns plus suite time. The integration suite takes 10+ minutes green — one run at the end, not per iteration.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts
bun test ./.claude/skills/dev-build-emdash/test/static-parity.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. Use a 1200-second tool timeout for crawl-compare and 1800 for static-parity.

## 8. Done-when, evidence and report

crawl-compare green; static-parity result reported verbatim. Commit exactly one commit containing all unit work, message naming the unit. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief 2 — U2 compare machinery (production-compare)

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D5 and D11 of the production-compare leaf: crawl-compare serves the production build instead of astro dev, the CSS aspect check and module-chunk content keying land in compare, and dev-node normalization is deleted. Leaf plan: `issues/open/emdash-static-parity/production-compare/production-compare/plan.md` in the registered checkout (read-only context; its Decisions section is the contract).

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts` passes fully (currently red: 2 css cases + 2 d11 cases fail).
2. `bun test ./.claude/skills/dev-build-emdash/test/unit/capture.test.ts` passes fully (currently red: 2 css capture cases fail).
3. `bun test ./.claude/skills/dev-build-emdash/test/unit/normalize.test.ts` passes fully after the stripDevNodes test deletions.
4. `startProductionEmDash` is exported from `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` and crawl-compare uses it without `--base-url`.

You write and edit no test, with one planned exception: deleting the `stripDevNodes`-specific tests in `test/unit/normalize.test.ts` is part of plan decision D5 (the function and its tests are removed together). Any other test edit is forbidden; a red or wrong planned test is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` — `startLocalEmDash` is the pattern to copy for the production start
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts` — the serve switch, `serveApproved`, `contentType`
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` — capturePage, scriptSources, comparePages
- `.claude/skills/dev-build-emdash/scripts/lib/normalize.ts` and `test/unit/normalize.test.ts`
- `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` and `capture.test.ts` — the red tests to satisfy (read them carefully: they pin the interfaces)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`
- `.claude/skills/dev-build-emdash/scripts/crawl-compare.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/normalize.ts`
- `.claude/skills/dev-build-emdash/test/unit/normalize.test.ts` (stripDevNodes test deletions only)

Chunks that must land first: none (wave 1). Shared test resource: none. Worker worktree creation commit: `2d1cebab17bcfd71a32de2c8063e827325d9caee` (leaf HEAD at wave 1).

D1 production serve (probe-verified shape):
- `startProductionEmDash(input: { projectPath, port, localId, host?, deadlineMs? }): Promise<{ origin, stop }>` beside `startLocalEmDash`, sharing `renderLocalWranglerConfig`.
- Flow: write `<project>/.emdash/wrangler.local.jsonc` for the origin → run `bunx astro build` (spawnSync or awaited spawn) with cwd the project and env `SITE=<origin>`, `EMDASH_LOCAL_WRANGLER_CONFIG=<config path>` → spawn `bunx wrangler dev -c dist/server/wrangler.json --local --ip 127.0.0.1 --port <port> --persist-to <project>/.wrangler/state --inspector-port 0` detached in its own process group, output to `.emdash/wrangler-dev.log` → resolve when `http://127.0.0.1:<port>/` answers any HTTP status within the deadline (reuse `accepts` and the same deadline default) → `stop()` kills the process group (same stopChild shape) and removes the config file. Failure (build non-zero or deadline) throws naming command, project, origin, exit code or deadline, and the log path. Reuse the existing helpers; do not duplicate them.
- D2: in crawl-compare.ts, replace the `startLocalEmDash` call with `startProductionEmDash` (same `localId: "emdash-src"`). `--base-url` mode unchanged. `serveApproved`'s `contentType` gains `.css` → `text/css; charset=utf-8`. Nothing else in crawl-compare changes.

D3 + D11 script comparison:
- `scriptSources` strips the exact adapter banner prefix `globalThis.process??={},globalThis.process.env??={};` from inline script bodies before keying (both module and classic inline scripts).
- The motion-marker skip heuristic (the `data-motion-armed`/`motion-visible`/`prefers-reduced-motion` markers >= 2 continue) is deleted entirely.
- Module src scripts (`type="module"` with `src`): capturePage fetches each one's body (same resolution rules as images: `new URL(src, href)`), strips the same banner prefix, and keys the script by SHA-256 of the stripped body, e.g. `chunk:<hash>`. Non-module src scripts keep the raw `src:` key. An unfetchable module script falls back to its raw `src:` key. The mechanism shape is your choice (a chunk map on CapturedPage or re-fetch in compare); the test contract is what compare.test.ts's d11 cases assert — read them. The CapturedPage type may gain fields; keep them optional or populate them in capturePage so existing unit constructions keep compiling.

D4 CSS check:
- capturePage collects CSS: fetch every `<link rel="stylesheet" href>` resolved against the page URL, plus inline `<style>` bodies, into `css: { text: string; failed: string[] }` on CapturedPage. A failed fetch lands in `failed` and contributes no text.
- comparePages gains aspect `css`: for each class used in the static (second argument, `approved`) page's HTML `class` attributes that the static page's CSS defines, the class must be defined in the EmDash page's CSS; otherwise one `COMPARE_MISMATCH` per missing class, detail naming the class, route from the page. Classes the static CSS never defines are skipped. One-directional: static → EmDash only. Class extraction: split `class` attribute values on whitespace. "Defined in CSS" means a class selector match in CSS text at any nesting depth (covers `@layer` wrappers); unescape CSS escapes before comparing (`.max-w-\[1200px\]` matches class `max-w-[1200px]`). A regex scan over CSS text is the planned mechanism; keep it simple. Read the three criterion2 tests in compare.test.ts for the exact contract.

D5 normalize deletions:
- `stripDevNodes` is deleted whole from normalize.ts, along with its call in `normalizeHtml` and every test in normalize.test.ts whose only subject is the deleted rules. Tests of surviving behavior (swapOrigins, media/asset maps, JSON-LD sorting, whitespace collapse) stay untouched.

## 5. Do-not, reasons and exceptions

- Do not edit any test file except the stripDevNodes deletions in normalize.test.ts — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: the D5 deletions only.
- Do not touch `write-profile.ts` (U3 owns it), kit config or baseline files (U1 owns them), or any fixture — overlapping edits collide at cherry-pick. Exception: none.
- Do not weaken existing compare behavior beyond the planned deletions: origins/media/asset normalization, JSON-LD sorting, whitespace collapse all stay byte-identical.
- `fill-local.ts`, `export.ts`, `spine.ts` and other startLocalEmDash consumers must keep using astro dev — do not switch them.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a seat's command and you read only your brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` for a run you started.

These exclusions exist because tests are the leaf's contract, parallel workers share the lane, and unattended runs must not hang; the exceptions are exactly those stated and no others.

## 6. Ordered steps

1. Read the read-first files and the red tests. The tests pin the interfaces; read them before writing any code.
2. normalize.ts + normalize.test.ts deletions (smallest, lands the test file edit first). Run normalize tests.
3. compare.ts capture (css + module chunks) and compare (css aspect, banner strip, motion-skip deletion, chunk keys). Run compare + capture unit tests until green.
4. local-dev.ts `startProductionEmDash` + crawl-compare.ts switch. Typecheck: `bun run hooks:typecheck` is NOT the lane for this — validate by the unit tests; a tsc pass is not required.
5. Commit exactly one commit containing all unit work, message naming the unit, with the `Test-Change:` trailer for `test/unit/normalize.test.ts` citing plan decision D5 as the source and reason (deletions planned there).

Advisory size: about 5 files, under 40 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts
bun test ./.claude/skills/dev-build-emdash/test/unit/capture.test.ts
bun test ./.claude/skills/dev-build-emdash/test/unit/normalize.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. Never run akrogon verify or the integration suites — those are A's.

## 8. Done-when, evidence and report

All three targeted test commands pass. The normalize.test.ts commit carries the Test-Change trailer. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief 1: first-paint pair pool + registry budget (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/first-paint-parallel-pairs-u1` (detached at `f09366d1c2`, the commit A created it at). Install deps there first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

## 1. Goal

Port the parallel pair pool from Buffalo Exterminators commit `f772a0b07` into `.claude/skills/dev-build-astro/scripts/verify-first-paint.js`, and set the first-paint `timeout_ms` to 600000 with a sourced description in `.claude/skills/dev-build-astro/verification-gates.json`. Plan decisions D1–D3.

## 2. Acceptance criteria

1. Route × viewport pairs run `PARALLEL_PAIRS = 4` at a time in the one launched browser, each pair in its own isolated contexts, via a `checkPair(route, vp)` function and a `worker` claiming `pairs[nextPair]` under `while (sentinelFailure === null && nextPair < pairs.length)`, run by `await Promise.all(Array.from({ length: Math.min(PARALLEL_PAIRS, pairs.length) }, worker))`.
2. A pass-A or pass-B sentinel failure in `checkPair` sets `sentinelFailure` and returns; no new pairs are claimed after it is set.
3. Same findings set and exit code as the serial form; the ok line stays `first-paint: ok (<n> routes x 2 viewports)`.
4. `verification-gates.json` first-paint `timeout_ms` is `600000` and its description names the source (the agent Bash tool's foreground maximum, 600000 ms) and the measured rate (about 1.3 s per route at 4 pairs), not "2,000 routes".
5. Planned tests pass: `bun run test:sb-hero-first-paint`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — the serial per-route×viewport body lives in `main()` after `launchTestBrowser` (~lines 430–500).
- Reference diff: `cd "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" && git show f772a0b07:.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — read `PARALLEL_PAIRS` (~line 207), `checkPair` and the `worker`/`Promise.all` pool (~lines 437–507).
- `.claude/skills/dev-build-astro/verification-gates.json` — first-paint entry (`timeout_ms: 110000`).
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — expected findings; never edit.
- `.claude/skills/implement-issue/ponytail.md` — style rules.

## 4. Change list and needed interfaces

- `scripts/verify-first-paint.js`: add `const PARALLEL_PAIRS = 4;` with the top-level constants; hoist the existing per-pair block (contexts A and B, tracing, sentinel checks, `reportMissing`, hidden-finding compare) into `const checkPair = async (route, vp) => {...}` verbatim, replacing each `break` with `return`; build `const pairs = routes.flatMap((route) => VIEWPORTS.map((vp) => ({ route, vp })))`; add the `worker` and `await Promise.all(Array.from(...), worker)` pool inside the existing `try { ... } finally { browser.close; server.close; }`. Shared `findings`, `reportedMissing`, `blocked` stay as-is (single JS thread). Keep main's `motion-observer.js` re-copy hint after `findings.length > 0` — Buffalo's copy predates it.
- `verification-gates.json`: `timeout_ms` 110000 → 600000; append to the description a sentence naming the Bash foreground maximum as the source and ~1.3 s per route at 4 pairs as the measured rate (do not write "2,000 routes").
- NOT ported (D2): `openRouteVerdicts`, `toRun`, `relFor`, `failedRoutes`, `verdicts.pass/save`, `summary`, the `route-verdicts` mirror — that is another leaf (`first-paint-reuse`). NOT ported: the font-hold lines — already on this head.

## 5. Do-not, reasons and exceptions

- Do not edit `test/hero-first-paint/run.js`, `scale-run.mjs`, or any file under `.claude/hooks/` — tests are locked; a red planned test returns a mismatch to A.
- Do not add `openRouteVerdicts`/verdict reuse — another leaf owns it.
- Do not sort or buffer findings — findings print live by design (D5); set order may differ under the pool.
- Do not run `git stash` — one shared stash across worktrees; to set work aside, make a WIP commit and `git reset --soft f09366d1c2` before your final commit.
- Do not kill processes by name/pattern; use `akrogon stop-run <run-id>` if a run must stop.
- Do not change any interface, sentinel code, finding format, viewport list, or tracing behavior; return a mismatch with evidence instead.
- A worker commits only its chunk; return the commit ID.

## 6. Ordered steps

1. Install deps (command above).
2. Edit `verify-first-paint.js` per section 4 (criteria 1–3).
3. Edit `verification-gates.json` per section 4 (criterion 4).
4. Run `bun run test:sb-hero-first-paint` through `akrogon run-check --name u1-suite -- ...` in your worktree (suite ≈ 2–3 min; use a 600 s timeout).

Advisory: 2 files, under 10 turns.

## 7. Commands

- `akrogon run-check --name u1-suite -- bun run test:sb-hero-first-paint`

## 8. Done-when, evidence and report

Both edits committed in one commit on your detached HEAD; suite exit 0 cited via its `check u1-suite:` line. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

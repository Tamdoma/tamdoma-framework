# Sub-brief U2: url-smoke retry rounds

## 1. Goal

`checkUrlSmoke` retries transient answers (a 500-599 status or a thrown request) in bounded rounds instead of halting on first sight (the #920 defect), while permanent failures (redirect, other non-200, foreign canonical) still stop the run at once. Plan decisions D1 (import), D3 (rounds), D4 (payload unchanged) and D5 (docs) of `plan.md`.

## 2. Numbered acceptance criteria

The tests are already committed on the leaf branch, red-first, in `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts`. You write and edit no test. After your change, running the file must show every test passing, in particular these five, verbatim assertions copied here:

1. `the smoke retries transient 5xx and thrown requests in a later round`: two self-canonical pages fail transiently in round 1 (one 500, one thrown) and pass in round 2 — the run passes; both target URLs are requested exactly twice; every other emitted URL exactly once; the injected sleep saw exactly `[7000]` with `liveness_check_backoff_seconds: 7` and `liveness_check_attempts: 3` in the config.
2. `a url answering 500 in every round halts after exactly the configured rounds`: exactly 3 requests for that URL (one per round, attempts cap 3), waits exactly `[7000, 7000]` (no wait after the final round), `DeployHalt` `code === "URL_SMOKE_FAILED"` whose `context.failures` split on `"; "` holds exactly one entry containing the URL's path and the text `500`.
3. `a 404 halts the smoke after round 1 with no retry`: halt, every emitted URL requested exactly once (no URL is re-requested), zero waits.
4. Same shape for `a redirect halts the smoke after round 1 with no retry` (307) and `a foreign canonical halts the smoke after round 1 with no retry`.
5. `a round holding both a permanent failure and a transient answer runs no second round`: one URL 404s, another 500s in round 1 — halt after round 1, every URL requested exactly once, zero waits, `context.failures` holds exactly 2 entries, one containing the 404 path with `404` and one the 500 path with `500`.

Every pre-existing test in the same file must stay green unchanged — including the redirect and canonical halt tests, the serving emulation, the pinned-addresses and settle-once tests. If a planned test stays red once your implementation is correct per these criteria, return a mismatch instead of editing it.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — the file you change. Read the whole sweep and the request funnel first.
- `.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts` — the committed red-first tests; note the per-call override form `serveDist` gained.
- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` — import `isTransientStatus` from here (it landed in wave 1; verify the export exists before writing the import).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

1. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts`:
   - Import `isTransientStatus` from `../liveness` (same module the existing `resolveLivenessAddresses` import uses — extend that import statement).
   - Run rounds instead of one sweep. Round 1 sweeps every emitted URL sorted, as today, through the existing `request` funnel and the existing concurrency worker shape. Per URL per round:
     - a thrown request, or a response whose status is transient per `isTransientStatus` → the URL joins the next round's set, remembering its last status or error text;
     - a redirect or any other non-200 → permanent failure, recorded at once in the same entry format as today (`${url} answered ${status}`);
     - a 200 failing the self-canonical rule → permanent failure, same entry format as today (`${url} answered 200 with canonical ${canonical ?? "none"}`);
     - a passing 200 → the URL is done.
   - After each round decide once: run another round only if there is no permanent failure, the retry set is non-empty, and fewer than `liveness_check_attempts` (default 60, read from `input.config.infrastructure.liveness_check_attempts`) rounds have run. Before that next round, `await sleep(backoffSeconds * 1000)` where `sleep` comes from `deps.sleep` falling back to `Bun.sleep` (deps already carries `sleep` through `DohDeps`; `liveness/index.ts` has a `defaultSleep` you may mirror locally — do not export a new shared helper) and `backoffSeconds` reads `liveness_check_backoff_seconds` (default 30). Never sleep before round 1 or after the final round.
   - When the run stops: build the failure list as the permanent entries (in the order they were recorded) plus one entry per remaining retry URL — `${url} answered ${status}` for a status or `${url} request failed ${message}` for a throw — one entry per URL, and fire the existing `URL_SMOKE_FAILED` halt unchanged. If nothing failed, return the unchanged result shape (`urls_checked` counts distinct emitted URLs, as today).
   - The comment block above `checkUrlSmoke` gains the rounds rule: transient 5xx answers and thrown requests retry in rounds separated by the backoff wait, everything else is permanent and stops the run, unretried transient URLs are listed with their last status or error.
   - Do not change `emittedPageUrls`, the canonical/redirect detection, the request funnel, `UrlSmokeInput`/`UrlSmokeDeps` types, the halt entry string formats, or the `URL_SMOKE_EMPTY` path.
2. `.claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke.md`: prose after the frontmatter states the rounds rule — a transient 500-599 answer or a thrown request retries in rounds bounded by `liveness_check_attempts`, separated by `liveness_check_backoff_seconds` waits; a redirect, any other non-200, or a foreign canonical is permanent and stops the run at once; an early stop on a permanent failure lists 5xx replies that were not retried, and remaining retried entries are listed with their last status or error. Frontmatter byte-identical.

Prerequisite already landed: U1's `isTransientStatus` export in `liveness/index.ts` (verify it exists). No other unit's output is consumed. Worker worktree created at commit `9ee135722e` (the leaf lane HEAD at wave creation).

## 5. Do-not, reasons and exceptions

- Do not edit any test file: planned tests belong to the planner; a red planned test is a mismatch return, not a repair. Exception: none.
- Do not change the emitted-URL collection, the canonical rule, the redirect detection or any halt entry string: `deploy-log.schema.json` consumers and the base behavior tests depend on them byte-identically (plan D4). Exception: a revised brief from A authorizing it.
- Do not retry permanent failures: criteria 3-5 fail if you do — they exist because #593 showed 307/404 are real defects. Exception: none.
- Do not add a config key or a dependency: the rounds reuse `liveness_check_attempts`/`liveness_check_backoff_seconds` by design. Exception: none.
- Do not touch `liveness/index.ts`: it is U1's, already landed. Exception: none.
- Do not run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft 9ee135722e` and make the unit's one returned commit. Exception: none.
- Do not write commands that wait on a human; no poll or sleep loops — run a slow command once in the foreground with the timeout above its expected run time and wait on its exit. Re-express a harness-denied command inside the same identity; if no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. There is no exception: no human answers your commands.
- Do not stop processes by command-line pattern: the pattern matches other leaves' runs on this host. There is no exception.

Restated: the reasons above are why each exclusion exists, and the only exceptions are the ones stated inline.

## 6. Ordered steps

1. Read the files in section 3; verify `isTransientStatus` exists in `liveness/index.ts` (criterion context).
2. Edit `url-smoke/index.ts` per section 4 (criteria 1-5).
3. Run the targeted test command in section 7. Iterate until green.
4. Edit `url-smoke.md` prose per section 4.
5. Lint check: `bunx biome lint .claude/skills/dev-cf-pages-deploy/subroutines/validation/url-smoke/index.ts` — no new errors.
6. Commit your chunk as ONE commit on the detached HEAD, conventional style `fix(dev-cf-pages-deploy): ...`. Your changed files are not test files, so no `Test-Change:` trailer applies.

Advisory size: 2 files, under 20 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Install deps first (the worktree is fresh):

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

Targeted test command (run from the worktree root):

```
akrogon run-check --name u2-smoke -- bun test --isolate ./.claude/skills/dev-cf-pages-deploy/test/url-smoke.test.ts
```

Cite the printed `check u2-smoke: <exit> <path>` line in your report. Run nothing else: no `akrogon verify`, no wider suites — those belong to A.

## 8. Done-when, evidence and report

Done when the targeted command exits 0 with all tests in the file passing, both owned files carry the section-4 changes, and one commit on the detached HEAD holds the whole chunk. Return the commit ID plus the report below, citing the kept check line, with at most a short excerpt of output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

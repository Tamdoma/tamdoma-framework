# Sub-brief 2: capture-sw-settle repair unit — the insecure dist capture option

## 1. Goal

Repair review-B F5 in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (the only file you edit): dist captures default to the secure `https://capture.invalid` (already in place — do not touch it), but there is no way to run a real insecure `distDir` capture, which criterion 4's protected scenario needs. Add the opt-in and thread it through.

Plan correction recorded by A on 2026-11-29 in `plan.md` implementation notes, second round.

## 2. Numbered acceptance criteria

The test exists in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` at your worktree's HEAD and is red on it. Your repair turns it green. You write and edit no test: a test that stays red once your code is correct returns a mismatch to A, never a test fix.

1. `capture records a load-handler fetch on a dist capture with no service worker API` — green: with the insecure origin in use, the page naturally has no `navigator.serviceWorker` (the test proves it behaviorally through the `/sw-absent.txt` fetch), and the load-handler `/late.txt` fetch is recorded at both widths.
2. `capture refuses a dist capture whose built page registers a service worker` — stays green: the secure default is unchanged, and the default path exercises no new code when the option is absent.
3. Every capture test green before this repair stays green.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — `LOCAL_ORIGIN` (around line 564), the `CaptureSource` type (around line 100), the disk-serving branch in `handle` (`requestUrl.origin === LOCAL_ORIGIN`, around line 660), and the dist-mode setup in `captureSite` (`baseUrl = LOCAL_ORIGIN`, around line 1183).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The acceptance test in the test file — read it, never edit it. Search for `insecureDistOrigin`.

## 4. Change list and needed interfaces

One owned path: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`. Worktree creation commit: `a6066892fc` (detached). No chunks must land first.

Concrete changes, exactly:

1. Keep `LOCAL_ORIGIN = "https://capture.invalid"` as the default and add a second constant beside it: `const INSECURE_DIST_ORIGIN = "http://192.0.2.1";` with a one-line comment saying it exists for the opt-in insecure dist capture — unroutable TEST-NET-1, never a secure context, so `navigator.serviceWorker` does not exist there.
2. Extend `CaptureSource` with one optional member: `insecureDistOrigin?: boolean;` documented in one comment line: captures a `distDir` at the insecure origin instead of the secure default (meaningful only with `distDir`).
3. Thread the choice through `captureSite`: where dist mode sets `baseUrl`, use `source.insecureDistOrigin === true ? INSECURE_DIST_ORIGIN : LOCAL_ORIGIN`.
4. The disk-serving branch in `handle` compares `requestUrl.origin === LOCAL_ORIGIN`; it must compare against the origin actually in use. The origin reaches `captureRoute` already: `baseUrl` is passed to it. Read how `captureRoute` receives `baseUrl`/`url` and derive the disk-serving origin comparison from the capture's actual base URL origin (`new URL(baseUrl).origin` or the equivalent value already in scope) rather than the constant — do not add a parameter if the value is already threaded. When `distDir` is undefined the branch never matters (it is guarded by `diskRoot !== undefined`), so deriving from `baseUrl` is safe for `baseUrl` captures too.
5. Update the wrapper comment's absence line if it now misleads: the insecure dist option is the concrete absence case alongside plain-http `baseUrl` captures. One line, no more.

## 5. Do-not, reasons and exceptions

- Do not edit any file other than `unchanged-output.ts`. Exception: none; a test you believe wrong returns as a mismatch with evidence.
- Do not change the secure default, the refusal contract, message shapes, timeouts, or the merge/abort logic from the previous repair. Reason: those repairs are proven green and the tests pin them.
- Do not add validation, fallbacks, or defensive checks beyond what is named. Reason: repository invariant rules.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- You never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to set work aside: commit it as a WIP commit and, before returning, `git reset --soft a6066892fc` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- You run commands unattended: no command that waits on a human, no poll or sleep loop, a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. No human answers your commands and you read only this brief; there is no exception.

## 6. Ordered steps

1. Read the named areas and the acceptance test.
2. Apply the changes in one editing pass.
3. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first (fresh worktree, needed once).
4. Run both targeted commands from section 7; iterate on your own code until green. A test that stays red once your code is correct returns as a mismatch.
5. Typecheck: `bun x tsc --noEmit -p tsconfig.skills.json` must exit 0.
6. Commit once with message `fix(capture-sw-settle): add the opt-in insecure dist capture origin` and a short body. Do not amend or rewrite anything already committed.

Advisory size: 1 file, under 15 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

```
akrogon run-check --name u2-t4-insecure -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --timeout=30000 -t "dist capture with no service worker API|refuses a dist capture whose built page registers"
```

```
akrogon run-check --name u2-capture-cluster -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --timeout=30000 -t "capture"
```

Both must be green. If runtime budget forces a choice, prioritize the first and report the second as unrun — never skip it silently.

## 8. Done-when, evidence and report

Done when: the acceptance tests pass, the capture cluster is green, the typecheck exits 0, and exactly one commit exists on top of `a6066892fc`. Report with pasted command results and the `check <label>: <exit> <path>` lines, the commit ID, changed files and reasons, known limitations, and unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

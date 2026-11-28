# Brief 1: runner signature and script call sites (U1)

## 1. Goal

`createFleetRunner` takes the site context pick `Pick<SiteContext, "account" | "appRoot">` instead of an account plus a free root string, and every fleet script that resolves its own site hands the factory the context `siteContext`/`resolveSite` already built, never `process.cwd()` or `repoRoot`. run-setup's `--repo` flag is deleted; the repo is its cwd. Plan decisions D1, D2, D9 (setup parts).

## 2. Numbered acceptance criteria

1. `createFleetRunner(site: Pick<SiteContext, "account" | "appRoot">, dryRun: boolean): WranglerRunner` in `admin-emdash-fleet/scripts/libraries/fleet-runner.ts`; internally `projectRoot = site.appRoot` is passed to `createWranglerRunner` and to `assertWranglerVersion(pin, projectRoot)`. The memoized per-runner pin-check behavior is unchanged.
2. These scripts pass the full ctx/site object where the factory is called, dropping the third argument: `backup-site.ts` (two call sites), `run-register.ts`, `run-restore-drill.ts` (main runner), `write-heartbeat.ts`, `write-health-heartbeat.ts`, `run-watch-install.ts`, `run-alert-test.ts`.
3. `run-restore-drill.ts`'s drill deploy runner passes `{ account: ctx.account, appRoot: worktree }` — the `worktree` parameter there is already the worktree app directory.
4. `run-setup.ts`: `parseArgs` no longer declares `repo`; `const repoRoot = process.cwd();`; the factory call passes `ctx`. `--workspace` stays required.
5. `health-site.ts` is NOT yours — U4 owns it and adapts its call site.
6. `subroutines/phases/setup.md`: the `repo_root` input entry is deleted from frontmatter; the command line becomes `bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --workspace <workspace>`; add one sentence where the run instructions are that the client repo is the working directory.
7. `admin-emdash-fleet/SKILL.md`: the `setup` row command becomes `bun .claude/skills/admin-emdash-fleet/scripts/run-setup.ts --workspace <workspace>`.
8. Planned-test expectations for the staged wave: `bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` — the four factory `pin` cases, both `wiring`/`deliberate break` cases and the five non-health-site script-boundary cases (write-heartbeat, write-health-heartbeat, run-setup, run-watch-install, run-alert-test) PASS; the `health-site` script-boundary case and both criterion-2 `token` cases are RED at this stage because health-site is U4's file (U4 lands after you). These staged reds are the expected planned state, not a mismatch.

## 3. Read-first list

- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts` — the factory; copy its existing comment style.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts` — `siteContext`/`resolveSite` build `appRoot`; read how `ctx` is shaped.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/contracts.ts` — `SiteContext`.
- `.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` — the planned tests you run but never edit.
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` — check the actual meaning of the `worktree` parameter before writing criterion 3.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (edit nothing else):

- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts`
- `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts`
- `.claude/skills/admin-emdash-fleet/scripts/run-register.ts`
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts`
- `.claude/skills/admin-emdash-fleet/scripts/run-setup.ts`
- `.claude/skills/admin-emdash-fleet/scripts/run-watch-install.ts`
- `.claude/skills/admin-emdash-fleet/scripts/run-alert-test.ts`
- `.claude/skills/admin-emdash-fleet/scripts/write-heartbeat.ts`
- `.claude/skills/admin-emdash-fleet/scripts/write-health-heartbeat.ts`
- `.claude/skills/admin-emdash-fleet/subroutines/phases/setup.md`
- `.claude/skills/admin-emdash-fleet/SKILL.md`

New factory shape (keep the existing structure and comment, updating the comment to say the project root is the site context's appRoot):

```ts
export const createFleetRunner = (site: Pick<SiteContext, "account" | "appRoot">, dryRun: boolean): WranglerRunner => {
  const projectRoot = site.appRoot;
  const inner = createWranglerRunner(site.account, dryRun, projectRoot);
  // ... memoized check() unchanged except pin check uses projectRoot
```

`SiteContext` carries `account`, `appRoot`, `bucket`, `workerName` and more; passing the full ctx satisfies the pick structurally. Current main call shapes to replace (examples):

- `createFleetRunner(ctx.account, false, repoRoot)` → `createFleetRunner(ctx, false)`
- `createFleetRunner(site.account, false, site.appRoot)` → `createFleetRunner(site, false)`
- `createFleetRunner(ctx.account, false, worktree)` (restore-drill deploy runner) → `createFleetRunner({ account: ctx.account, appRoot: worktree }, false)`

No chunk must land before you. Worker worktree creation commit: `3932c39de5` (filled by A).

## 5. Do-not, reasons and exceptions

- Do not edit `health-site.ts`, `launch-core.ts`, `secret-env/index.ts`, any file under `test/`, or any file outside your owned list. health-site belongs to a later unit whose brief adapts its call site; editing it here breaks that unit's ownership. Exception: none — if you believe ownership is wrong, return a mismatch.
- Do not add a `--repo` fallback or keep parsing it. The flag is deleted because a relative `--repo` doubled `website/website` on subfolder sites; any fallback reintroduces the ambiguity. Exception: none.
- Do not write or edit tests. A planned test that is wrong or red beyond the staged expectations in criterion 8 is a mismatch returned to A, never fixed by you. Reason: the leaf's tests are locked; the exception is a revised brief from A authorizing the change.
- Do not change `createWranglerRunner` or `assertWranglerVersion` — they are shared with other skills. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 3932c39de5` and make the unit's one returned commit. To check behavior on the base use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. A harness denial of a command is a formulation problem: re-express it (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception to this rule.
- Return a mismatch with evidence (conflicting requirement, actual code/interface, smallest brief correction) instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

Reasons restated: ownership keeps parallel workers disjoint; the flag deletion kills the subfolder doubling bug; locked tests are the leaf's proof surface; shared libraries are outside the leaf; the stash is shared across every worktree; no human answers your commands.

## 6. Ordered steps

1. Read every owned script file and `fleet.ts`/`contracts.ts`. Verify the `worktree` parameter meaning in `run-restore-drill.ts` before editing (criterion 3).
2. Edit `fleet-runner.ts` (criterion 1).
3. Edit the eight scripts (criteria 2, 3, 4).
4. Edit `setup.md` and `SKILL.md` (criteria 6, 7).
5. Run the targeted test command (section 7) and record the staged expectation (criterion 8).
6. Commit everything as ONE commit on the detached head, message starting `feat(fleet-app-root): runner takes the site context pick and scripts hand it over` (or similar). No test files are yours, so no `Test-Change:` trailer is needed.

Advisory size: about 11 files and under 50 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

First, once: install dependencies with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then your only targeted test command:

```
akrogon run-check --name u1-wrangler-pin -- bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts
```

Run it from your worktree root. Expect exit 1 with exactly the staged red/green split of criterion 8. A different split — including an unexpected green or a red outside the three staged cases — is a mismatch return, not a repair task.

You never run `akrogon verify` or any `checks` command.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold, the targeted run shows exactly the staged split, and your one commit carries all the work. Report back with `hc send` to your parent terminal: the commit id, the `check u1-wrangler-pin:` citation line, and the four lines below. If your run-check printed no `check <label>:` line, note it in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

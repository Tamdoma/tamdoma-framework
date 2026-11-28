# Brief 4: secret-env reader move and health-site token read (U4)

## 1. Goal

Launch-core's `.env` reader moves into `_shared/libraries/secret-env` and registers returned non-empty values for redaction; health-site reads `EMDASH_TOKEN` only from `<appRoot>/.env` and its `createFleetRunner` call takes the new pick signature. Plan decisions D3, D4, and the health-site part of D1.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/libraries/secret-env/index.ts` gains one exported function, placed before `readSecret`, with the file's existing style:

```ts
export const readEnvFileValue = (envPath: string, key: string): string | null => {
  if (!existsSync(envPath)) return null;
  const content: string = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed: string = line.trim();
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    let rest: string = trimmed;
    if (rest.startsWith("export ")) rest = rest.slice("export ".length).trimStart();
    const eq: number = rest.indexOf("=");
    if (eq <= 0) continue;
    const found: string = rest.slice(0, eq).trim();
    if (found !== key) continue;
    let value: string = rest.slice(eq + 1).trim();
    if (value.length >= 2 && ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'")))) {
      value = value.slice(1, -1);
    }
    if (value.length > 0) registerSecret(value);
    return value;
  }
  return null;
};
```

This is the launch-core copy verbatim plus exactly two behavior additions: the `if (value.length > 0) registerSecret(value);` line before the return, and the `node:fs` import of `existsSync`/`readFileSync` at the top of the file if not already present. Add the one comment line above it explaining that a found non-empty value registers for redaction because callers pass these tokens to systems whose errors can be logged or stored.

2. `.claude/skills/dev-build-emdash/scripts/launch-core.ts`:
   - The local `readEnvFileValue` function (around line 451-470) is deleted.
   - The import line `import { readSecret } from "../../_shared/libraries/secret-env";` becomes `import { readEnvFileValue, readSecret } from "../../_shared/libraries/secret-env";` (verify the exact existing import first; keep other names on it if present).
   - In the claim-reconcile block, the `registerSecret(claimToken);` statement that sits directly after `claimSkipped = true;` (the file-read path) is deleted — redundant now.
   - In `runEmailReady`, the `registerSecret(token);` statement after the null/empty check is deleted — redundant now.
   - The OTHER `registerSecret(claimToken)` — the fresh-claim path where the token came from the live claim response, not a file read — stays. Verify which is which by reading the surrounding code before deleting.
   - `existsSync`/`readFileSync` imports in launch-core: leave them alone if other code uses them; remove them from the import only if they became unused.

3. `.claude/skills/admin-emdash-fleet/scripts/health-site.ts`:
   - The import of `resolveSecret` from secret-env becomes `import { readEnvFileValue, SecretHalt } from "../../_shared/libraries/secret-env";` — check whether anything else in the file uses `resolveSecret` first (it does not, verify).
   - In `main`, replace `emdashToken: resolveSecret("EMDASH_TOKEN"),` with an IIFE or small block that: computes `envPath = path.join(site.appRoot, ".env")`, reads `readEnvFileValue(envPath, "EMDASH_TOKEN")`, and on null or empty string throws `new SecretHalt("MISSING_ENV", "EMDASH_TOKEN", envPath)` — naming the variable and the absolute file path. Verify `path` is already imported in the file (it is used elsewhere; check).
   - The factory call `createFleetRunner(site.account, false, repoRoot)` becomes `createFleetRunner(site, false)` — the new signature lands in wave 1 before you start.
   - Nothing else in the file changes. `repoRoot` may become unused in `main` after this — if so, remove the variable only if truly unused; check whether `siteContext({ repo_root: repoRoot, workspace })` still needs it (it does — it is the resolve input).

4. Planned-test expectations: `bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts` — ALL 16 cases pass, including the health-site script-boundary case and both criterion-2 `token` cases. And `bun test ./.claude/skills/admin-emdash-fleet/test/register.test.ts` — all pass (regression anchor; register harness is untouched). Also run `bun run validators:verify-secret-env` and `bun run validators:verify-secret-env-index` — both exit 0.

## 3. Read-first list

- `.claude/skills/_shared/libraries/secret-env/index.ts` — whole file; copy its style.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — lines 440-500 (local reader), 740-800 (claim reconcile), 1150-1200 (runEmailReady).
- `.claude/skills/admin-emdash-fleet/scripts/health-site.ts` — whole file.
- `.claude/skills/admin-emdash-fleet/scripts/libraries/fleet-runner.ts` — the new signature you are coding against (wave-1 output, already on the lane when you start).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Paths you own (edit nothing else):

- `.claude/skills/_shared/libraries/secret-env/index.ts`
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`
- `.claude/skills/admin-emdash-fleet/scripts/health-site.ts`

The new fleet-runner signature (already landed): `createFleetRunner(site: Pick<SiteContext, "account" | "appRoot">, dryRun: boolean)`.

`SecretHalt`'s message form is `MISSING_ENV: <envVar> must be present in <remediation>` — passing the absolute file path as remediation produces the required halt text.

Chunks that must land first: wave 1 (the factory signature and the health.md doc text). Worker worktree creation commit: `9d419edcb5` (filled by A at wave-2 start).

## 5. Do-not, reasons and exceptions

- Do not add a `process.env` fallback for the token. The locked design says the token comes from one file; a fallback reintroduces the exact ambiguity that hid #906. Exception: none.
- Do not change `readSecret`/`resolveSecret`/`redact` behavior, and do not register empty strings — an empty value is not a secret and registering it would corrupt `redact`'s split/join. Exception: none.
- Do not delete the fresh-claim `registerSecret` in launch-core — that token never passes through `readEnvFileValue`. Deleting it would leak the fresh claim token into logs. Exception: none.
- Do not write or edit tests. A planned test that is wrong or red is a mismatch returned to A, never fixed by you. Reason: the leaf's tests are locked; the exception is a revised brief from A authorizing the change.
- Do not edit `validators:verify-secret-env*` scripts. They must pass unchanged. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 9d419edcb5` and make the unit's one returned commit. To check behavior on the base use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. A harness denial of a command is a formulation problem: re-express it (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception to this rule.
- Return a mismatch with evidence (conflicting requirement, actual code/interface, smallest brief correction) instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

Reasons restated: the no-fallback file read is the locked design; redaction integrity depends on registering exactly the non-empty file-read values and keeping the fresh-claim registration; locked tests are the leaf's proof surface; the stash is shared across every worktree; no human answers your commands.

## 6. Ordered steps

1. Read all files in the read-first list; verify the exact current text of the launch-core import line, both `registerSecret(claimToken)` occurrences' contexts, and the health-site import usage.
2. Edit `secret-env/index.ts` (criterion 1).
3. Edit `launch-core.ts` (criterion 2).
4. Edit `health-site.ts` (criterion 3).
5. Run the targeted test commands (section 7); all must pass green.
6. Commit everything as ONE commit on the detached head, message starting `feat(fleet-app-root): env-file reader moves to secret-env and health-site reads the app root token` (or similar). No test files are yours, so no `Test-Change:` trailer is needed.

Advisory size: 3 files and under 25 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

First, once: install dependencies with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then your only targeted test commands, from your worktree root:

```
akrogon run-check --name u4-wrangler-pin -- bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts
akrogon run-check --name u4-register -- bun test ./.claude/skills/admin-emdash-fleet/test/register.test.ts
akrogon run-check --name u4-secret-env -- bun run validators:verify-secret-env
akrogon run-check --name u4-secret-env-index -- bun run validators:verify-secret-env-index
```

All four must exit 0. Any red is either a repair inside your owned files or a mismatch return — never a test edit.

You never run `akrogon verify` or any `checks` command.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold, all four targeted runs exit 0, and your one commit carries all the work. Report back with `hc send` to your parent terminal: the commit id, the four `check u4-*:` citation lines, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

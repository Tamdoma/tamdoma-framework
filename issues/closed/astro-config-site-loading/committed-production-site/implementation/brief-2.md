# Brief 2 — site-url-check .env.production rule + self-test cases (criterion 4)

## 1. Goal

The architecture site-URL check rejects a project whose committed
`.env.production` holds anything but the SITE key. Plan decision D1,
criterion 4.

## 2. Numbered acceptance criteria

- C4: `checkSiteUrl(<project>)` returns `ok: false` when the project's
  `.env.production` holds any key other than SITE or a malformed line, and
  `ok: true` when it holds only `SITE=<value>` (or is absent). On env-rule
  failures the message is `SITE_ENV_FOREIGN_KEY: .env.production may hold
  only the SITE key`, unless pair findings are also present — then
  `SITE_URL_PAIR_STALE` stays the message.
- Planned tests (already committed, red today): `site-url-env.test.mjs`
  expects `ok` false for fixtures `env-foreign-key` and `env-bare-line`,
  true for `env-site-only`, and that failing messages never contain
  `kit contract`. The `--self-test-site-url` harness must cover all three.
  A planned test that stays red or is wrong is a mismatch — return it,
  never edit the test.

## 3. Read-first list

- `scripts/lib/architecture/site-url-check.js` — the check you extend
- `scripts/verify-astro-architecture.js` `runSiteUrlSelfTest` (~line 205)
- `test/site-url-fixtures/env-site-only/`, `env-foreign-key/`,
  `env-bare-line/` (each: `astro.config.mjs` + `.env.production`)
- `test/site-url-env.test.mjs` (the assertions; read-only)
- `.claude/skills/dev-build-astro/kit/pattern-site-url.cjs` (context; frozen)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (under `.claude/skills/dev-build-astro/`):

1. `scripts/lib/architecture/site-url-check.js`: inside `checkSiteUrl`,
   when `<projectPath>/.env.production` exists, parse its lines. A line
   that is empty or starts with `#` is allowed. Any other line must assign
   the key `SITE`: match `^SITE\s*=` or `^export\s+SITE\s*=` (any value,
   empty included). Everything else — a `KEY=value` line with KEY≠SITE,
   or a line assigning nothing (e.g. `not-a-key`) — appends
   `{file: '.env.production', line: 1, detail: '<key or text> — .env.production
   may hold only SITE (committed URL-only file)'}` to `files`. Env findings
   append to the existing pair findings. Result mapping: `ok: false` when
   `files` is non-empty (unchanged rule); `message` is
   `SITE_ENV_FOREIGN_KEY: .env.production may hold only the SITE key` when
   env findings exist, except when pair findings are also present, where
   `SITE_URL_PAIR_STALE: ...` (the existing message) wins. An absent file
   adds nothing (process SITE stays a valid source).
   Interface: `checkSiteUrl(projectPath)` signature and `{ok, files,
   message}` shape unchanged; `finding(file, detail)` helper reused.
2. `scripts/verify-astro-architecture.js`: `runSiteUrlSelfTest` `cases`
   gains `['env-site-only', true, true]`, `['env-foreign-key', true, false]`,
   `['env-bare-line', true, false]` (copyHelper flag true — the fixtures'
   `astro.config.mjs` binds the helper, so copy it).

Key-parse edge rules: trim surrounding whitespace on each line before
classifying; a `KEY=` line extracts the key by splitting at the first `=`.

## 5. Do-not, reasons and exceptions

- Do not edit tests or fixtures — frozen by the leaf's test-lock; a wrong
  or red planned test is a returned mismatch.
- Do not change pair-check behavior, finding text for the pair, the
  function signature, or the helper byte comparison — other checks and
  messages are consumed elsewhere.
- Do not enforce value shape (URL validity is the migrator's job); the rule
  is keys only, plus malformed lines.
- Do not touch `migrate-to-baseline.js` or docs — other units own them.
- Return a mismatch with evidence instead of widening scope; the exception
  is a revised brief from A authorizing the change.

Restated: one new rule inside `checkSiteUrl`, three self-test cases;
everything else returns a mismatch.

## 6. Ordered steps

1. Add the env-file rule to `checkSiteUrl` (C4).
2. Add the three cases to `runSiteUrlSelfTest`.
3. Run section-7 commands; commit only your chunk (one commit).

Advisory size: 2 files, under ~15 turns.

## 7. Commands

- `bun test ./.claude/skills/dev-build-astro/test/site-url-env.test.mjs`
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-site-url`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite
the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when both commands exit 0 on your commit. No `Test-Change:` trailer
needed (your files are not test paths under akrogon's rule).

Report these fill-in lines (equivalent wording fine):

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief 1: named sender in the generated config (unit U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/cms-sender-name-u1` (detached HEAD `d603a93b5`, the leaf's committed HEAD; the planned tests are already committed there).

## 1. Goal

Generated `astro.config.mjs` passes `cloudflareEmail({ from: { email, name } })` with `name` equal to `admin.siteName`. Plan decisions D1 and D2; brief done-criteria 1 and 2.

## 2. Numbered acceptance criteria

1. `pattern-emdash-astro-config.mjs` plugins line is exactly `plugins: [cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })],` — `[EMAIL_FROM]` occurs once, `[SITE_NAME]` now occurs twice in the file.
2. `write-profile.ts` fills every `[SITE_NAME]` occurrence and emits `from: { email: 'cms@<sender domain>', name: '<site title>' }` literally, including a title containing `$&`.
3. `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "sender name"` exits 0 in the worker worktree; `bun test ... -t "happy path converts the fixture"` also exits 0. Both are planned tests — run them, never edit them.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` (line 69 is the target line)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (fill chain at lines 343-348; rerun title regex at line 312 — do not touch it, verified safe)
- `.claude/skills/dev-build-emdash/scripts/lib/offer-routes.ts` (`escapeJsString`, already imported in write-profile.ts)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts` (the two tests named above; read-only)

## 4. Change list and needed interfaces

Owns exactly two paths; nothing lands first; no shared test resource (the write-profile test uses `dev-build-emdash/test/fixture` scratch copies, not U2's fixture).

- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` — replace `plugins: [cloudflareEmail({ from: '[EMAIL_FROM]' })],` with `plugins: [cloudflareEmail({ from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' } })],`
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` lines 343-348 — the `astroConfig` chain becomes the function-replacer form for all five placeholders:

```ts
const astroConfig = kit("pattern-emdash-astro-config.mjs")
  .replaceAll("[EMAIL_FROM]", () => escapeJsString(emailFrom))
  .replaceAll("[SITE_NAME]", () => escapeJsString(siteTitle))
  .replaceAll("[LOGO_PATH]", () => escapeJsString(logoSrc))
  .replaceAll("[FAVICON_PATH]", () => escapeJsString(faviconSrc))
  .replaceAll("[FOOTER_LABEL]", () => escapeJsString(footerLabel));
```

The function replacer is load-bearing for `name`/placeholders whose values can contain `$&`/`$'` (D2: one mechanism for all five; `FOOTER_LABEL` is env-sourced). `replaceAll` is load-bearing because `[SITE_NAME]` now appears twice in the pattern.

Interface: `escapeJsString(value: string): string` escapes `\` and `'`; already imported.

## 5. Do-not, reasons and exceptions

- Do not edit `write-profile.test.ts` or any test/fixture — planned tests return a mismatch if red or wrong, never a fix. Exception: none; a red test means your code is wrong or the brief is wrong — return a mismatch with the failing output.
- Do not touch the rerun regex at `write-profile.ts:312` — `name:` inside `from` cannot match `siteName\s*:`; verified. Exception: none.
- Do not edit `run-upgrade.ts`, `spine.ts`, `convert-fit.ts` or the kit docs/fixture — U2's paths and verified no-ops. Exception: a revised brief from A.
- Any change outside the two owned paths returns a mismatch with evidence. Exception: a revised brief from A authorizing it.

Repeat: mismatches go back to A with evidence; only a revised brief re-scopes.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/cms-sender-name-u1` — install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit `pattern-emdash-astro-config.mjs` line 69 → criterion 1.
3. Edit the `astroConfig` chain in `write-profile.ts` → criterion 2.
4. Run the two targeted tests in section 7; both must exit 0.
5. Commit only the two files, message describing the change; return the commit ID.

Advisory size: 2 files, under 10 turns.

## 7. Commands

Keep output only through `akrogon run-check` and cite its `check <label>: <exit> <path>` line:

- `akrogon run-check --name u1-sender-test -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "sender name"`
- `akrogon run-check --name u1-happy -- bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts -t "happy path converts the fixture"`

Each test can take minutes (fixture copy + bun install inside write-profile); set a tool timeout above 120 s.

## 8. Done-when, evidence and report

Both commands exit 0; one commit on the detached HEAD changing exactly the two files.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

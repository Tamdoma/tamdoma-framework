# Sub-brief 2: emdash-kit fixture config and kit docs (unit U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/cms-sender-name-u2` (detached HEAD `d603a93b5`, the leaf's committed HEAD).

## 1. Goal

The dev-build-astro kit fixture and docs state the object `from` and that `[SITE_NAME]` fills both the sender name and the admin site name. Plan decisions D3 and D4; brief done-criterion 3.

## 2. Numbered acceptance criteria

1. `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs` line 74 reads exactly `plugins: [cloudflareEmail({ from: { email: 'fixture@example.com', name: 'Fixture Site' } })],` — the email is unchanged, `name` equals that file's `siteName: 'Fixture Site'`.
2. `.claude/skills/dev-build-astro/kit/README.md` line 351's usage line ends with the sentence `[SITE_NAME] fills both the sender name (cloudflareEmail from.name) and the admin siteName.` appended.
3. `.claude/skills/dev-build-astro/kit/quickref.md` line 60 gains `; [SITE_NAME] fills both the sender name and the admin siteName.` appended to its fill clause.
4. The grep command in section 7 exits 0.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs` (line 74; `siteName` at line 76)
- `.claude/skills/dev-build-astro/kit/README.md` line 351
- `.claude/skills/dev-build-astro/kit/quickref.md` line 60

## 4. Change list and needed interfaces

Owns exactly three paths; nothing lands first; no shared test resource; no interfaces — text edits only.

- `test/emdash-kit/site/astro.config.mjs`: `from: 'fixture@example.com'` → `from: { email: 'fixture@example.com', name: 'Fixture Site' }`
- `kit/README.md`: append to the usage line so it ends `…add one `routeRules` entry per routable collection URL pattern. `[SITE_NAME]` fills both the sender name (cloudflareEmail from.name) and the admin siteName.`
- `kit/quickref.md`: append `; [SITE_NAME] fills both the sender name and the admin siteName.` after `+ per-collection route rules` on line 60 — keep it as one clause of the same line, e.g. `…fill `[EMAIL_FROM]`/`[SITE_NAME]`/`[LOGO_PATH]`/`[FAVICON_PATH]`/`[FOOTER_LABEL]` + per-collection route rules; `[SITE_NAME]` fills both the sender name and the admin siteName`

Commit trailer: the fixture path is under `test/`, so the commit message's final trailer block carries `Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs brief criterion 3 — fixture config updated to the object from form the criterion requires`. README/quickref are not test-matched; one trailer line total.

## 5. Do-not, reasons and exceptions

- Do not edit `pattern-emdash-astro-config.mjs` or `write-profile.ts` — U1's paths; the pattern still shows `[SITE_NAME]` once after your change and that is correct in your worktree until U1 lands. Exception: a revised brief from A.
- Do not paraphrase the D4 sentences — the exact wording is the criterion-3 proof the plan greps for. Exception: a revised brief from A.
- Do not change the fixture's `siteName`, email value, or any other line. Exception: none.
- Any other change returns a mismatch with evidence. Exception: a revised brief from A authorizing it.

Repeat: mismatches go back to A with evidence; only a revised brief re-scopes.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/cms-sender-name-u2`.
2. Edit the fixture line → criterion 1.
3. Edit the two doc lines → criteria 2 and 3.
4. Run the section-7 grep; it must exit 0.
5. Commit the three files with the `Test-Change:` trailer from section 4; return the commit ID.

Advisory size: 3 files, under 8 turns. No dependency install needed — the check is a grep.

## 7. Commands

Keep output only through `akrogon run-check` and cite its `check <label>: <exit> <path>` line:

- `akrogon run-check --name u2-kit-docs -- sh -c "grep -nF \"from: { email: 'fixture@example.com', name: 'Fixture Site' }\" ./.claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs && grep -nF '[SITE_NAME] fills both the sender name' ./.claude/skills/dev-build-astro/kit/README.md ./.claude/skills/dev-build-astro/kit/quickref.md"`

## 8. Done-when, evidence and report

The grep exits 0; one commit on the detached HEAD changing exactly the three files with the trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

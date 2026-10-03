# Brief-2: env template plus package.json scripts

## 1. Goal

Ship the operator env template and widen the test plus typecheck scripts. Plan D14 small slice.

## 2. Numbered acceptance criteria

1. `data/emdash-env.template` holds a commented `EmDash (per registry account label)` section with `<LABEL>_EMAIL_SENDER_DOMAIN`, `<LABEL>_EMDASH_ADMIN_EMAIL`, `<LABEL>_EMDASH_FOOTER_LABEL`, `<LABEL>_EMDASH_BACKUP_BUCKET`, one `TAMDOMA_` example block, and per-site `EMDASH_OAUTH_GITHUB_CLIENT_ID`, `EMDASH_OAUTH_GITHUB_CLIENT_SECRET`, `EMDASH_TOKEN`.
2. `package.json` `test:cf-workers-deploy` is exactly `bun test ./.claude/skills/dev-cf-workers-deploy/test/` with the `./` prefix.
3. `package.json` `skills:typecheck` ends with the two appended paths `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` and `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`, no other entry reordered.

## 3. Read-first list

- Plan D14 in the leaf plan.md
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml`
- `package.json` scripts block
- This skill folder's `ponytail.md`
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `data/emdash-env.template` (new) and `package.json` (two script lines only). No prerequisites, independent of brief-1.

- Template wording: one comment line per variable explaining who reads it (deploy preflight for sender domain, L8 plus L13 for admin email, L6 plus L8 for footer label, L11 to L13 for backup bucket, bring_up secretPut for the OAuth pair, import script for EMDASH_TOKEN). Sender example value `sendemail.mdconsultingny.com` in comments only, TAMDOMA block shows names with placeholder values, never real secrets.
- No interface changes. No code changes.

## 5. Do-not, reasons and exceptions

- Do not touch any other package.json line. One-line diffs in shared manifests cherry-pick cleanly. Exception: none.
- Do not run `skills:typecheck` as a gate. It stays red until brief-6 lands the named files, which is expected. Exception: none, record it as a known limitation.
- Do not read or write `.env` or `.env.example`. Agents are denied those paths and the operator appends the template after merge. Exception: none.
- Restated: edits stay minimal because shared files collide across units, typecheck redness is expected until the named files land, env files stay untouched because the operator owns them, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Write the template (AC1) and grep it for each of the eight names.
2. Edit the test script line (AC2) and run it to prove the existing suite still passes through the directory form.
3. Append the two typecheck paths (AC3) and diff the line to prove nothing else moved.
4. Run changed tests, commit only this chunk.

Advisory size: about 2 files and under 8 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

This is the only suite. A runs the full suite separately.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold, changed tests pass, and exactly the two owned files are committed. Paste command results including the directory-form test run. Record the expected typecheck redness as a known limitation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

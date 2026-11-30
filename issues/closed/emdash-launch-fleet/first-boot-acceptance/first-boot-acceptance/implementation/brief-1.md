# Worker brief 1 — decode entities once in the served-page proof

## 1. Goal

`proveServedPage` in `.claude/skills/dev-build-emdash/scripts/content-update.ts` decodes HTML entities in exactly one pass before comparing `present`/`absent` needles, so needles containing `&`, `'`, `"`, `<`, `>` match their entity-encoded form in the served page and double-encoded text decodes only once. Locked design decision #909/4a. Three planned tests are red on the current product; your job is the smallest diff that turns them green.

## 2. Numbered acceptance criteria

1. A `present` needle containing `&`, `'`, or `"` matches a page serving it as named or numeric entities (`&amp;`, `&#39;`, `&quot;` etc.).
2. An `absent` needle served only in entity-encoded form is reported in `foundAbsent`.
3. Decoding happens exactly once: a page serving `&amp;amp;` matches a present needle of `&amp;` (not `&`); a page serving `&amp;lt;` matches `&lt;` as present, while the needle `<tag>` stays absent.
4. Every pre-existing test in the file stays green unchanged.

The planned tests already exist in `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` and are red. You write and edit no test: if a planned test is wrong or stays red once your code is correct, return a mismatch with evidence instead.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/content-update.ts` — find `proveServedPage` (around line 480); note the raw `html.includes(...)` comparisons.
- `.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` — the red tests.
- `.claude/shared/html-entities.ts` — the existing shared helper exporting `decodeHtml(html: string): string`. Already imported by `.claude/skills/dev-audit-emdash/scripts/audit-emdash.ts` and others; copy that import pattern. Do NOT duplicate the entity table or regex.
- `.claude/skills/dev-audit-emdash/scripts/audit-emdash.ts` — one existing pattern to copy for the import path depth.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/dev-build-emdash/scripts/content-update.ts`.

1. Import `decodeHtml` from the shared html-entities module. Resolve the correct relative path from the script's own location (the file lives at `.claude/skills/dev-build-emdash/scripts/`, the helper at `.claude/shared/html-entities.ts` — inspect how sibling scripts under the same depth import it).
2. In `proveServedPage`, decode once into a local constant and run both the `present` and `absent` `includes` comparisons against the decoded string. The needle strings, `fetchText`, all callers, and the returned `missing`/`foundAbsent` arrays stay byte-identical in shape.

Nothing else changes. No other file is in scope. The commit A created your worktree at is recorded in section 4's tail: creation commit `68fae64fc2` (the leaf lane HEAD at wave-1 creation; verify with `git log --oneline -1`).

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are A's; a wrong or persistently red test is a mismatch returned to A, never a test fix. Reason: tests are locked after planning. Exception: none.
- Do not copy or reimplement the entity table/regex from `shared/html-entities.ts` — duplication defeats the shared-helper rule; import it. Exception: none.
- Do not change `fetchText`, callers of `proveServedPage`, or needle definitions — out of scope; the criterion is comparison behavior only. Exception: none.
- Do not run `git stash` in any form — every worktree shares one stash and a pop can lift a sibling worker's edit. To check base behavior use a second worktree. To set work aside: commit it as a WIP commit and before returning `git reset --soft 68fae64fc2` then make the unit's single returned commit. Exception: none.
- Run every command unattended: no prompts, no poll or sleep loops, slow commands once in the foreground with the timeout above expected runtime. A harness denial is re-expressed inside the same grant (simpler command, configured runner, read/edit tools); if no permitted formulation answers, return a mismatch with the denial text verbatim. Never name an env file path on a command line. Exception: none.
- Never stop a process by command-line pattern (`pkill -f`, `killall`) — the pattern matches other workers' runs. Exception: none.

These exclusions exist because tests are locked, helpers must not be duplicated, worktrees share state, and no human answers a seat's command; the only exception ever is a revised brief from A authorizing a change.

## 6. Ordered steps

1. Read `content-update.ts` around `proveServedPage` and the import block; read `shared/html-entities.ts` to confirm the export signature. (criterion 1)
2. Add the import; decode once inside `proveServedPage`; switch both comparisons to the decoded string. (criteria 1–3)
3. Run the targeted test command from section 7. Expect 6 pass / 0 fail. If any failure remains and your code is correct, that is a mismatch — do not touch the test. (criteria 1–4)
4. Commit the single-file change with a conventional message (`fix(dev-build-emdash): decode entities once in the served-page proof` or similar). The test file is unchanged by you, so no `Test-Change:` trailer is needed — the planning-era commits already carry them.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```
bun test --isolate ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts
```

Run it through `akrogon run-check` as section 8 states. No other test command is yours.

## 8. Done-when, evidence and report

Done when the targeted command prints 6 pass / 0 fail and the diff touches only `content-update.ts`. Keep command output through `akrogon run-check --name u1-green -- <cmd>` and cite the printed `check u1-green: <exit> <path>` line; read back with `akrogon log <path>`; paste at most a short excerpt.

Fill in before returning:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Sub-brief U2: effective-policy collector — botpoison fetch + _redirect/_error form requests

## 1. Goal

Implement plan.md decision D3 (+D4, which needs no code) in
`.claude/skills/_shared/libraries/csp/effective-policy.ts`. One file. No
tests written or edited by you.

## 2. Acceptance criteria

1. `effective-policy.ts` imports the exported constant:
   `import { BOTPOISON_API_ORIGIN } from './scripts/write-policy';`
   (it was exported by unit U1, already landed on this lane's HEAD).
2. Inside `collectHtmlRequests`'s existing `form` loop, besides pushing
   `action`:
   - when the form element has a `data-botpoison-public-key` attribute
     (presence check via `getAttribute`), push `kind: 'fetch'` with raw
     `BOTPOISON_API_ORIGIN` through the existing `push` callback.
   - push `kind: 'form'` for the `value` attribute of each
     `input[name="_redirect"]` and `input[name="_error"]` inside that
     form (e.g. `element.querySelector('input[name="_redirect"]')`),
     also through `push` (absent or empty values push nothing —
     `resolveRequestUrl` already drops empty).
3. Both committed red cases turn green:
   `bun test --timeout=30000 ./.claude/hooks/tests/csp-effective-policy.test.ts`
   passes fully (40 tests).
4. `bun run skills:typecheck` stays clean (file is in the typecheck set
   transitively via `write-policy.ts`? — verify with the command; the
   import must not break it).
5. `bun test --timeout=30000 ./.claude/hooks/tests/csp-spine.test.ts`
   stays green (its stage-7 fixture page exercises this collector).

## 3. Read-first list

- `.claude/skills/_shared/libraries/csp/effective-policy.ts` —
  `collectHtmlRequests`, the `form` loop (~line 340), `push`/`PushRequest`
  and `documentBase` resolution.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` —
  `BOTPOISON_API_ORIGIN` export; `import.meta.main` guard means importing
  runs no CLI work.
- `.claude/hooks/tests/csp-effective-policy.test.ts` — the two failing
  cases are your green target (read them first).
- Skill dir `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Only `effective-policy.ts`. Two edits:

- Add the import at the top with the other relative imports.
- In the `form` loop body, after the existing `pushEach('form',
  [element.getAttribute('action')])`, add the three pushes from
  criterion 2. `_redirect`/`_error` are `input` children of the same
  `form` element; `node-html-parser` elements support `querySelector`.

Prerequisite: U1 landed (its commit is in this lane's HEAD — the import
resolves).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file or `check-effective-policy.ts` — the CLI and
  findings machinery need no change; the collector feeds them already.
- Do NOT duplicate the URL resolution logic; reuse `push`/`pushEach`.
- Do NOT gate the `_redirect`/`_error` collection on
  `data-botpoison-public-key`: criterion 2 covers forms without it.
- Do NOT gate on `spam_protection` — the collector reads HTML, not
  forms.yaml.
- Do NOT add try/catch, new error types, or restructure the function.
- An interface mismatch (e.g. the export missing) → return a mismatch
  with evidence; do not hand-copy the literal.

## 6. Ordered steps

Advisory: 1 file, under 10 turns.

1. `cd /home/ivan/.akrogon/worktrees/framework/botpoison-csp-origins-u3
   && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c
   'bun install --frozen-lockfile --backend=copyfile'`
2. Read `collectHtmlRequests`'s form loop and the two committed failing
   cases in `csp-effective-policy.test.ts`.
3. Add the import and the three pushes.
4. Run the section-7 commands; all green.

## 7. Commands

- `bun test --timeout=30000 ./.claude/hooks/tests/csp-effective-policy.test.ts`
  — 40 pass, 0 fail expected.
- `bun test --timeout=30000 ./.claude/hooks/tests/csp-spine.test.ts` —
  20 pass, 0 fail expected.
- `bun run skills:typecheck` — exit 0 expected.

## 8. Done-when, evidence and report

- Commit on this lane with the collector change, message naming the unit.
- Paste all three command outputs.
- Report includes the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

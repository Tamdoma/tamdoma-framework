# Sub-brief U3 — CSP writer

## 1. Goal

`write-policy.ts` accepts `file_upload_field` on `forms-config-v1` entries
and contributes `connect-src 'self'` to the generated policy when present.
Plan decision D5 (code half).

## 2. Acceptance criteria

1. `FORM_FIELDS` in
   `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` contains
   `file_upload_field`; an entry carrying it no longer fails rule 5.
2. An entry carrying `file_upload_field` contributes exactly one
   `{directive: 'connect-src', source: "'self'", request_kind: 'fetch'}`
   contribution; the compiled header then contains `connect-src 'self' ...`.
3. Unknown fields still exit 1 (existing rule unchanged).
4. `bun test ./.claude/hooks/tests/csp-compiler.test.ts` fully green (18
   existing + 2 new tests committed by A).
5. `tsc` typecheck of the file stays clean (it is in the `skills:typecheck`
   list).

## 3. Read-first

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `FORM_FIELDS` (:104) and `formsContributions` (:115–158); the botpoison block (:146–156) is the contribution pattern to copy.
- `.claude/skills/_shared/libraries/csp/compile.ts` — `CspContribution` shape.
- `.claude/hooks/tests/csp-compiler.test.ts` — the two committed tests naming the expected behavior.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly `write-policy.ts`. No dependencies on siblings.

Smallest diff: add `'file_upload_field'` to `FORM_FIELDS`; inside the
per-entry loop, after the botpoison block, add a presence check that pushes
one contribution — producer `'upload'` (or reuse the entry's provider string,
whichever one line reads cleaner — the test only asserts directive/source
and count 1 for `connect-src 'self'`):
`{ producer, origin: 'forms.yaml', directive: 'connect-src', source: "'self'", request_kind: 'fetch', applicability: 'production' }`.
Presence means the key exists on the entry; a non-string value stays
unvalidated like other entry fields — the schema doc owns value rules.

## 5. Do-not, reasons and exceptions

- Do not validate the field's value or name rules here: `write-policy`
  checks field membership, not name grammar; the schema doc and
  form-integration own the rules.
- Do not restructure `formsContributions` or touch `FORM_FIELDS` order
  beyond the append.
- Do not write or edit tests; the two new tests are committed by A. A red
  you believe wrong is a mismatch back to A.
- Return a mismatch with evidence instead of widening scope; the exception
  is a revised brief from A authorizing it.

## 6. Ordered steps

1. Edit `write-policy.ts` (criteria 1–3).
2. Run the commands below; both must pass.

Advisory: 1 file, ~5 turns.

## 7. Commands

- `akrogon run-check --name csp-u3 -- bun test ./.claude/hooks/tests/csp-compiler.test.ts` — all 20 tests pass.
- `akrogon run-check --name csp-u3-types -- bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — clean, run at the worktree root (run `bun install` first with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules is absent).

## 8. Done-when, evidence and report

All five criteria met with cited `check <label>: <exit> <path>` lines.
Commit only `write-policy.ts` (`feat(upload-form-declaration): ...`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

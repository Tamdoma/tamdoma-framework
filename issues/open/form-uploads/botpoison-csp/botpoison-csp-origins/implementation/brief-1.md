# Sub-brief U1: CSP writer splits Botpoison SDK/API origins and adds form-action 'self'

## 1. Goal

Implement plan.md decisions D1 and D2 in
`.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`. One file.
No tests written or edited by you.

## 2. Acceptance criteria

1. `BOTPOISON_ORIGIN` is replaced by
   `const BOTPOISON_SDK_ORIGIN = 'https://unpkg.com';` and
   `export const BOTPOISON_API_ORIGIN = 'https://api.botpoison.com';`
   (the API origin MUST be `export`ed — unit U2 imports it).
2. Inside the `entry.spam_protection === 'botpoison'` block, the
   contributions push `script-src` with `BOTPOISON_SDK_ORIGIN` and
   `connect-src` with `BOTPOISON_API_ORIGIN` — never unpkg in connect-src.
3. The comment citing "INTAKE F7" ("Delivery is the pinned unpkg
   snippet…") is removed; replace with at most one short comment.
4. For EVERY form entry (not only botpoison), beside the existing
   form-action push of `urlOrigin(entry.action)`, a second form-action
   contribution is pushed:
   `{ producer, origin: 'forms.yaml', directive: 'form-action',
     source: 'self', request_kind: 'form', applicability: 'production' }`.
   `'self'` is stored bare — `compileCsp`'s `renderSource` quotes it.
5. The planned red test turns green:
   `bun test --timeout=30000 ./.claude/hooks/tests/csp-compiler.test.ts -t
   "the botpoison API grant"` passes.

## 3. Read-first list

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` —
  `formsContributions` (BOTPOISON_ORIGIN ~line 48, action push ~line 128,
  botpoison loop ~line 148).
- `.claude/skills/_shared/libraries/csp/compile.ts` — `renderSource` for
  why `source: 'self'` needs no quotes.
- Skill dir `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Only `write-policy.ts`. Two small edits:

- Constants block (~line 48): split as in criterion 1/2. Keep the names
  exactly `BOTPOISON_SDK_ORIGIN` and `BOTPOISON_API_ORIGIN` — U2 imports
  `BOTPOISON_API_ORIGIN` from this module.
- In `formsContributions`, after the existing
  `contributions.push({ producer, origin: 'forms.yaml',
    directive: 'form-action', source: urlOrigin(...), ... })`, push the
  `'self'` tuple from criterion 4 in the same iteration.

Prerequisite: none. Your lane is the leaf HEAD (red tests committed).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file. The committed test
  `csp-compiler.test.ts` has two old cases still asserting the OLD policy
  shape (`connect-src https://unpkg.com`,
  `form-action https://submit-form.com`); they stay red after your change
  and are repaired by A separately. Run ONLY the test-name filter in
  section 7.
- Do NOT quote `self` in the contribution source (`renderSource` does it).
- Do NOT touch `compile.ts`, `directive-model.ts`, `effective-policy.ts`
  or `check-effective-policy.ts` — owned by other units.
- Do NOT add error handling, flags, or other directives.
- Interface change not matching the exact constant names → return a
  mismatch with evidence instead of inventing names.

## 6. Ordered steps

Advisory: 1 file, under 10 turns.

1. `cd /home/ivan/.akrogon/worktrees/framework/botpoison-csp-origins-u1
   && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c
   'bun install --frozen-lockfile --backend=copyfile'`
2. Read `formsContributions` end to end.
3. Apply the constant split and the `'self'` form-action push.
4. Run the section-7 command; the named case must pass.

## 7. Commands

- Targeted test (run once green):
  `bun test --timeout=30000 ./.claude/hooks/tests/csp-compiler.test.ts -t "the botpoison API grant"`
  Expected result: the named case passes (the rest of the file's
  botpoison-adjacent old-shape assertions are not your problem).
- Optional typecheck: `bun run skills:typecheck 2>&1 | tail -5` (the file
  is already in the typecheck set).

## 8. Done-when, evidence and report

- Commit on this lane with all four changes, message naming the unit.
- The targeted test passes; paste its output.
- Report includes the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

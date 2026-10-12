# Brief U2 — forms/formspark + validation/form-integration doc updates

Worktree: /home/ivan/.akrogon/worktrees/framework/source-fields-u2

## 1. Goal

Implement plan.md D1's citation surfaces and D4: `forms/formspark` Step 3
instructs emission of library rule `source-fields` on every Formspark form it
wires, and `validation/form-integration` Step 3 defines the always-on static
inspection `SOURCE_FIELDS_MISSING`.

## 2. Numbered acceptance criteria

1. `.claude/skills/_shared/subroutines/forms/formspark.md` Step 3 gains one
   instruction line citing library rule `source-fields`: emit the rule's
   seven hidden inputs and fill script on every Formspark form this
   subroutine wires, including offer pages and Botpoison-declared forms,
   substituting the build-time `%%PAGE_URL%%` value per the snippet file.
   The literals `source-fields`, `page_url`, `landing_url`, `utm_source`,
   `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` all appear in the
   file (a names enumeration in Step 3 satisfies the DOC_CONTRACTS grep).
2. `formspark.md` frontmatter `version` bumps `3.0.0` → `3.1.0`.
3. `.claude/skills/_shared/subroutines/validation/form-integration.md` Step 3
   gains a `SOURCE_FIELDS_MISSING` always-on static inspection beside
   `MIXED_SUBMISSION_OWNER` (same paragraph style, no browser, no consent):
   FAIL with file and form when a rendered Formspark form (action satisfying
   library rule `endpoint-shape`) lacks the `data-source-fields` marker, any
   of the seven named hidden inputs (`page_url`, `landing_url`, `utm_source`,
   `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` — all seven
   literals must appear), or the load-time fill script. It runs identically
   in browser and fallback modes. Step 7's report line and the FAIL
   return-value line may cite it one line each if the surrounding style
   already enumerates gate names — match existing style, add nothing extra.
4. `form-integration.md` frontmatter `version` bumps `2.1.0` → `2.2.0`.
5. `run-fixtures.ts` DOC_CONTRACTS passes for both files' literals
   (`source-fields` + seven names on formspark.md; `SOURCE_FIELDS_MISSING` +
   seven names on form-integration.md).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 3 is the edit site; copy its rule-citation style.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 3's `MIXED_SUBMISSION_OWNER` block is the pattern to mirror.
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` — DOC_CONTRACTS entries at top of file.

## 4. Change list and needed interfaces

Owns:
- `.claude/skills/_shared/subroutines/forms/formspark.md` (edit)
- `.claude/skills/_shared/subroutines/validation/form-integration.md` (edit)

Interfaces consumed (written by parallel unit U1 — treat as fixed, cite
verbatim): rule id `source-fields`, constant `SOURCE_FIELDS_MISSING`, field
names `page_url|landing_url|utm_source|utm_medium|utm_campaign|utm_term|utm_content`,
marker `data-source-fields`, token `%%PAGE_URL%%`.

No prerequisite unit. Wave 1, runs parallel to U1.

## 5. Do-not, reasons and exceptions

- Do not edit INDEX.md, source-fields.html, any fixture or spec — other units
  own those; exception: revised brief from A.
- Do not restate provider rules or fill semantics — cite the rule ID and the
  constant only; the library is the normative home, and restating creates the
  drift the DOC_CONTRACTS exists to catch.
- Do not change Step 5's consent probe or any other behavior — out of scope.
- Do not write or edit tests — a red planned test is a mismatch returned to A.
- Return a mismatch instead of rewording interfaces above; exception is a
  revised brief from A.

Restated: out-of-scope edits and interface changes return as mismatches; only
a revised brief authorizes them.

## 6. Ordered steps

1. Read both subroutine files and the run-fixtures DOC_CONTRACTS (AC1,3,5).
2. Edit `formspark.md` Step 3 + version (AC1-2).
3. Edit `form-integration.md` Step 3 + version (AC3-4); keep it beside
   `MIXED_SUBMISSION_OWNER`, same always-on framing.
4. Run the changed-test command (section 7).
5. Spot check: run `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts`
   — the three new DOC_CONTRACTS lines should print `[PASS]` once U1's literals
   are also in place; in your worktree only your two docs resolve, so INDEX.md
   literals may still print FAIL — report that, do not touch INDEX.md.

Advisory size: 2 files, under 10 turns.

## 7. Commands

```bash
AKROGON_BASE=9a3e8312dfec4de563114474e708dbed98859c2c akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

## 8. Done-when, evidence and report

ACs hold; `test_changed` exit 0. Commit both files with message
`docs(source-fields): wire emission and inspection citations` and report the
commit ID plus the offer-forms DOC_CONTRACTS output observed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

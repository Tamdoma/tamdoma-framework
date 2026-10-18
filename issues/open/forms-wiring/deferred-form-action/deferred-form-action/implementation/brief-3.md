# Sub-brief: deferred-form-action U3 — prescription docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/deferred-form-action-u3`

## 1. Goal

Implement plan D5: name the deferred marker convention in the two docs whose text the change
makes or keeps accurate. Two files, small edits, no code.

## 2. Acceptance criteria

1. `forms-provision.md` Step 1's form-bearing bullet names the marker literally, e.g. "with its
   paired submit prop" gains the sibling fact that a deferred composition binds
   `action: { literal: "formspark" }` before provisioning, so Gate 12, provision and wiring read
   the same convention.
2. `composition-validator.md` Gate 13's `form-provenance` description gains one clause: a bound
   literal provider marker (`{ literal: "formspark" }`) matches entries on (`provider`, `source`
   route) and resolves its `form_key` through the receipt under `--intake-root`, with an
   unready receipt failing `form-provenance`.
3. No other doc touched; no code touched; diff stays additive wording, under ~10 lines total.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md:76-115` — Step 1 bullet
  and Step 3 receipt join
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:322-340`
  — Gate 13 block, `form-provenance` parenthetical
- `.claude/skills/_shared/schemas/forms-config.md` — field names to cite verbatim
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` and
`.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`.

- `forms-provision.md` `:81-86` (the `**Form-bearing marker:**` bullet): append one sentence
  naming the deferred form `action: { literal: "formspark" }` convention — the token the
  composition carries before a form ID exists.
- `composition-validator.md` Gate 13 `:330` `form-provenance` parenthetical: one clause for the
  marker match key (`provider` + `source` route, receipt `form_key` under `--intake-root`,
  unready receipt fails).

## 5. Do-not, reasons and exceptions

- Do not edit `contracts.md`, `forms-config.md`, `forms/formspark.md`, any script or any test —
  the plan names exactly these two docs; the schema and subroutine already state the rules.
  Exception: none.
- Do not restate provider rules (`endpoint-shape`, `botpoison`, `static-post`) — library rule
  IDs are cited, never copied. Exception: none.
- Do not restructure headings or reformat untouched lines — diffs stay word-level. Exception:
  none.
- Return a mismatch with evidence to A instead of changing scope; the exception is a revised
  brief from A authorizing that change.

Restating: all exclusions above stand as written; only a revised brief from A authorizes a change.

## 6. Ordered steps

1. Edit `forms-provision.md` per section 4, criterion 1.
2. Edit `composition-validator.md` per section 4, criterion 2.
3. `git diff --stat` — confirm only the two files and additive wording.
4. Commit with message `docs(deferred-form-action): name the deferred provider marker` (#248).

Size: 2 files, under ~8 turns.

## 7. Commands

None — doc-only unit. (A runs the full changed-tests command after landing.)

## 8. Done-when, evidence and report

Both criteria observed, the commit lands. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

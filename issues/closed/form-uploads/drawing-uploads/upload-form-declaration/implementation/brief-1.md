# Sub-brief U1 — provision and forwarding docs

## 1. Goal

Teach the model-executed pipeline docs to carry `file_upload_field` end to
end: `prep/forms-provision` identifies the attachment field from a
deterministic `attachment field: <name>` token in `goals/conversion.md`,
halts unclear cases into `FORMSPARK_INPUT_PROBLEMS`, and writes the field on
the form's `form-keys.yaml` row; `compute-batch-assignments` documents the
row it stamps; `page-assembly` Step 6 forwards it to `forms/formspark`.
Plan decisions D3 and D4.

## 2. Acceptance criteria

1. `forms-provision.md` Step 1 derives each rendered form's attachment field:
   a `goals/conversion.md` intent line for that form carrying
   `attachment field: <name>` declares it; exactly one unambiguous
   declaration writes `file_upload_field: <name>` on that form's
   `form-keys.yaml` row in Step 3. A bare/multi-name token or a declaration
   joining to no rendered form or to two forms is collected into
   `FORMSPARK_INPUT_PROBLEMS` before any provision call.
2. The published row example documents optional `file_upload_field`.
3. `compute-batch-assignments.md` Step 4.4 names `file_upload_field` in the
   stamped row shape `{key, owner, form_id, botpoison_public_key,
   file_upload_field?}` minus `routes`.
4. `page-assembly.md` Step 6 passes the unit `form_keys` entry's
   `file_upload_field` to `forms/formspark` when present.
5. The doc-contract test passes for your three files:
   `[PASS] doc-contract subroutines/prep/forms-provision.md`,
   `[PASS] doc-contract subroutines/prep/compute-batch-assignments.md`,
   `[PASS] doc-contract subroutines/phases/page-assembly.md` (the page-assembly
   contract has no new literals — keep it passing).

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` —
  Steps 1–3, halts, row example, validation checklist, return values.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
  — Step 4.4 (~line 162–174) and its example row (~line 194) and checklist
  (~line 232).
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` —
  Step 6 (~line 204), invocation checklist (~line 424).
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` —
  DOC_CONTRACTS for the literals your docs must carry.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly three files; no dependencies on sibling units.

- `forms-provision.md`: in Step 1 add an "Attachment field" rule — join each
  rendered form to its conversion.md intent line, read an
  `attachment field: <name>` token on that line, treat a token with no name,
  several names, or several declarations as unclear input collected with the
  other problems into `FORMSPARK_INPUT_PROBLEMS` before any provision call.
  In Step 3 add `file_upload_field: "<name>"` to the row example as an
  optional member written only when Step 1 identified it. Add the matching
  validation-checklist line and return-value sentence (unclear attachment
  declarations ride FORMSPARK_INPUT_PROBLEMS).
- `compute-batch-assignments.md`: Step 4.4 sentence lists
  `file_upload_field` among the verbatim row fields (optional, absent when
  the map row lacks it); update the example row only if it would otherwise
  mislead — keep it minimal.
- `page-assembly.md` Step 6: the `forms/formspark` invocation lists
  `file_upload_field` as passed from the unit's `form_keys` entry when
  present; extend the checklist line only if it asserts the invocation's
  inputs.

Interface pinned for sibling units (do not change):
`file_upload_field` is the only field name; values are verbatim conversion.md
tokens; `FORMSPARK_INPUT_PROBLEMS` stays the single input-problems halt.

## 5. Do-not, reasons and exceptions

- Do not define name rules (`_` prefix, collisions): those live in
  forms-config.md + INDEX.md + form-integration (sibling unit). Provision
  carries the declared name verbatim.
- Do not add a new halt code: unclear attachment cases reuse
  FORMSPARK_INPUT_PROBLEMS so the proof case expects the existing code.
- Do not restate Formspark provider facts; cite rule IDs.
- Do not touch code, tests, or the runner.
- Return a mismatch with evidence instead of widening scope; the exception
  is a revised brief from A authorizing it.

## 6. Ordered steps

1. Edit `forms-provision.md` (criteria 1–2).
2. Edit `compute-batch-assignments.md` (criterion 3).
3. Edit `page-assembly.md` (criterion 4).
4. Run the command below; doc-contract lines for all three files must PASS.

Advisory: 3 files, ~12 turns.

## 7. Commands

- `akrogon run-check --name offer-forms-u1 -- bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` —
  run at the worktree root after `bun install` (use the printed setup:
  `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules is absent).
  Expected: `[PASS]` for your three doc-contract lines; `[FAIL]` lines for
  sibling-unit docs (`formspark.md`, `INDEX.md`, `form-integration.md`,
  `forms-config.md`, `upload-field.html`) are expected and belong to another
  worker.

## 8. Done-when, evidence and report

All five criteria met with the command output cited. Commit only your three
files with a conventional message (`docs(upload-form-declaration): ...` or
`feat(upload-form-declaration): ...`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

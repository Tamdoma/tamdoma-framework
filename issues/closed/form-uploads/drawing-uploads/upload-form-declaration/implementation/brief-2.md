# Sub-brief U2 — emission, validation, schema

## 1. Goal

Ship the canonical upload markup and its rules: new snippet
`_shared/libraries/formspark/upload-field.html`, `forms/formspark` emitting
it when `file_upload_field` is declared, `INDEX.md` rule `upload-field` and
the `named-inputs` exception, `validation/form-integration` static checks,
and `forms-config.md` 2.2.0. Plan decisions D1, D2, D5 (doc half), D6.

## 2. Acceptance criteria

1. `upload-field.html` exists with tokens `%%UPLOAD_FIELD%%`,
   `%%UPLOAD_PATH%%`, `%%UPLOAD_ACCEPT%%`, `%%UPLOAD_MAX_BYTES%%`,
   `%%UPLOAD_MAX_FILES%%`, `%%UPLOAD_RETENTION_DAYS%%` and contains literals
   `type="file"`, `_email.template.title`, `x-file-name`, `fetch`,
   `disabled` (DOC_CONTRACTS).
2. `formspark.md` documents optional input `file_upload_field`: emit the
   snippet inside the form with tokens substituted from
   `kit/upload-settings.json` (`uploadPath`, `types` keys → accept,
   `maxFileBytes`, `maxFiles`, `retentionDays`); returned entry carries
   `file_upload_field`. Literals `file_upload_field`, `upload-field`,
   `_email.template.title`, `kit/upload-settings.json` present.
3. `INDEX.md` carries a new `upload-field` rule row + section,
   `file_upload_field`, `upload-field.html`, the `named-inputs` exception
   (exactly one unnamed `input[type=file]` paired with the declared hidden
   carrier), and a `_email.template.footer` show/hide note (no text, not
   emitted). All literals already pass except those listed — keep them.
4. `form-integration.md` Step 3 gains always-on static checks under library
   rule `upload-field` reporting FAIL with reason labels `unnamed-input`,
   `named-file-input`, `field-name`, `template-title`:
   - `unnamed-input`: any unnamed `input/select/textarea` other than the one
     paired unnamed `input[type=file]`, or a file picker when the matched
     forms.yaml entry declares no `file_upload_field`.
   - `named-file-input`: any `input[type=file]` carrying a `name`.
   - `field-name`: declared `file_upload_field` starts with `_` or equals
     another input name on the form (source fields included).
   - `template-title`: not exactly one `_email.template.title` on a declared
     form, or any `_email.template.title` on an undeclared form.
   Literals `file_upload_field`, `unnamed-input`, `named-file-input`,
   `field-name`, `template-title`, `_email.template.title` present.
5. `forms-config.md` frontmatter `version: "2.2.0"`; optional
   `file_upload_field` row (string, name rules: no `_` prefix, unique among
   the form's inputs including source fields); a note that its presence
   contributes `connect-src 'self'` to the generated CSP. Literals
   `file_upload_field`, `connect-src` present.
6. `upload-field.html` script behavior (proven by committed
   `upload.spec.ts`): on `change`, refuse >`maxFiles` files or a file
   >`maxFileBytes` before any request, naming the offending filename in
   visible text; sequentially `fetch(%%UPLOAD_PATH%%, {method:'POST',
   headers:{'x-file-name': encodeURIComponent(file.name)}, body: file})`;
   on 2xx + JSON append `data.url` to a links list and write
   `links.join(' ')` into the hidden `%%UPLOAD_FIELD%%` input; on non-2xx,
   unparseable JSON, or network error name the file in the status text and
   continue; a pending counter disables the form's submit control while >0;
   never touches submit/FormData on the form post.

## 3. Read-first

- `.claude/skills/_shared/subroutines/validation/fixtures/formspark/upload.spec.ts` — the committed behavior contract the snippet must satisfy.
- `.claude/skills/_shared/libraries/formspark/source-fields.html` — canonical-snippet precedent.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — `named-inputs`, `control-fields`, rules table.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — inputs, Step 3/4.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` — Step 3 static gate style.
- `.claude/skills/_shared/schemas/forms-config.md` — entry table, rules.
- `.claude/skills/dev-cf-workers-deploy/kit/upload-settings.json` + `upload-worker.mjs` — request/reply shape.
- `issues/chart/form-uploads/INTAKE.md` (registered checkout, ~line 257–277) — prototype script.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `upload-field.html` (new), `INDEX.md`, `formspark.md`,
`form-integration.md`, `forms-config.md`. No dependencies on siblings;
U1 owns the three pipeline docs.

Interfaces pinned (do not change): hidden carrier `name=%%UPLOAD_FIELD%%`;
title text "New submission. Attached files are deleted after
%%UPLOAD_RETENTION_DAYS%% days."; uploads POST raw file body with
URI-encoded `x-file-name`; reply `{url}`; links space-joined; submit
disabled only while uploads pending.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test — the committed tests are the contract; a
  red you believe is wrong is a mismatch back to A.
- Do not emit `_email.template.footer` or give it text: retention-notice
  fork showed it takes no text.
- Do not let the script prevent the form's submission: the Botpoison SDK is
  the sole submitter (INDEX `botpoison`, MIXED_SUBMISSION_OWNER precedent).
- Do not add machinery beyond the spec contract: no upload queue UI, no
  progress bar, no extra hidden inputs.
- Return a mismatch with evidence instead of widening scope; the exception
  is a revised brief from A authorizing it.

## 6. Ordered steps

1. Write `upload-field.html` (criteria 1, 6).
2. Edit `INDEX.md` (criterion 3).
3. Edit `formspark.md` (criterion 2).
4. Edit `form-integration.md` (criterion 4).
5. Edit `forms-config.md` (criterion 5).
6. Run the command below: every `[PASS]` doc-contract line for your files
   and `[PASS] upload-field` (the fixture case runs the executable model
   against your snippet).

Advisory: 5 files, ~20 turns.

## 7. Commands

- `akrogon run-check --name offer-forms-u2 -- bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` —
  run at the worktree root after `bun install`
  (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` if node_modules is absent).
  Expected: all doc-contract lines PASS including
  `../_shared/libraries/formspark/upload-field.html`; `[PASS] upload-field`,
  `[PASS] missing-receipt`, `[PASS] two-offer-actions`. The prep doc lines
  may still FAIL (sibling worker) — that is expected.
- Optional browser check:
  `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && ./node_modules/.bin/playwright test upload.spec.ts --config playwright.config.ts`
  — if `node_modules/.bin/playwright` is absent, `bun install` in that dir
  first. All 11 tests green means the snippet satisfies the spec; a red you
  believe wrong is a mismatch, not a test edit.

## 8. Done-when, evidence and report

All six criteria met; `offer-forms-u2` shows `[PASS] upload-field` and your
five doc-contract lines PASS; playwright run pasted when taken. Commit only
your five files (`feat(upload-form-declaration): ...`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

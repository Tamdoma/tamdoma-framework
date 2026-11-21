# Sub-brief 3: page-assembly.md restricted-worker rewrite (four surfaces)

## 1. Goal

Plan decision D4: batch workers resolve provider fields from the unit's `form_keys` row and pass one `formspark` object to the form component — never emitting markup inside a built component, never re-reading the receipt.

## 2. Acceptance criteria

1. Step 6 ("Wire Svelte islands…", ~line 205): keeps "invoke `forms/formspark` with `form_key` from the unit's `form_keys` entry, `owner` from the page scope, `file_upload_field` when declared, pass-through `site_url`/`thank_you_path`", replaces the receipt-resolution clause ("The routine resolves `form_id`, `source_ref`, and `botpoison_public_key` from the current ready receipt — never from a separate artifact") with `form_keys`-row resolution, and adds that the worker passes the rendered form component one `formspark` object `{action, botpoisonPublicKey, redirect, error, pageUrl, fileUploadField?}` which the component renders the `forms/formspark` Step 3 wiring from — the worker adds no markup inside a built component. Keep "never hand-writing submission code", the `forms-config-v1` collect-entry sentence and "Never write `forms.yaml` from this batch context." verbatim.
2. "Offer form wiring" paragraph (~lines 92-105): replace "`forms/formspark` resolves `/.spec/shared/business/integrations/formspark.yaml` and requires the selected entry to be ready for this page scope." with resolution from the unit's `form_keys` row; keep `HALT: FORMSPARK_KEY_MISSING:<route>` and the invocation list.
3. `offer_slug` frontmatter description (~line 35): replace "resolves current ready receipt fields in forms/formspark" with "resolves provider fields from its `form_keys` row in forms/formspark".
4. Validation checklist line (~435) "Every provider-backed form invocation carried …; forms/formspark resolved the current receipt and rejected missing, unready, or other-scope entries" — replace the tail with resolution from the `form_keys` row and the component receiving the `formspark` object.
5. No other content changes; the template-types Step 8 collection-entry wording and all declaration/collection prose are other leaves' scope and stay verbatim.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — the only file; all four surfaces named above.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — the Step 1 restricted clause the text points at (sibling unit adds it; cite it as written).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` only.
- Prop shape: `{action, botpoisonPublicKey, redirect, error, pageUrl, fileUploadField?}` — `fileUploadField` only when the unit row declares it.
- `form_keys` row: `{key, owner, form_id, botpoison_public_key, file_upload_field?}` stamped by prep's compute-batch-assignments.
- Worktree creation commit: `8ae3a83f03` (fill-in at launch).

## 5. Do-not, reasons and exceptions

- Edit nothing outside `page-assembly.md`; `component-build.md`, `formspark.md`, `forms-provision.md` belong to sibling units.
- Keep the invocation mechanics (`forms/formspark` is still invoked, still returns the `forms-config-v1` entry, finalize still writes `forms.yaml`): the leaf changes where provider fields resolve and who emits markup, nothing else.
- Do not edit or add tests; a wrong or red planned test is a mismatch returned to A.
- Never run `git stash`: worktrees share one stash. WIP via commit + `git reset --soft <creation commit>` then one returned commit.
- A conflicting requirement returns as a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Rewrite Step 6's resolution clause and add the prop-passing sentence.
2. Rewrite the offer paragraph's resolution sentence.
3. Rewrite the `offer_slug` description clause.
4. Rewrite the checklist line's tail.
5. `git diff`; one commit e.g. `feat(form-component-wiring): page assembly passes formspark prop, resolves form_keys`. Return the commit ID.

About 1 file (4 spots), under 12 turns.

## 7. Commands

No test commands — prose-only. Self-checks: `grep -n 'current ready receipt' .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` finds nothing; `grep -n 'formspark' .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` shows the prop mention in step 6. Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All four surfaces rewritten, nothing else changed, one commit containing them.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

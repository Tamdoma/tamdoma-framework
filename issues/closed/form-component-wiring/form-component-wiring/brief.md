# Brief: form-component-wiring

## What

Port #754 items 1 and 2 from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) commit 61909e327, with contracts pick 6:

- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` Step 4 rule 8: a component that renders a lead `<form>` takes one optional typed `formspark` prop `{action, botpoisonPublicKey, redirect, error, pageUrl}` and, when set, renders `method="post"`, the Botpoison binding, `data-source-fields`, the control and source hidden inputs (per `forms/formspark` Step 3); sections that embed the form forward the prop. The unit's existing `file_upload_field` reaches the component, which renders the named upload carrier when set.
- `.claude/skills/_shared/subroutines/forms/formspark.md` Step 1: a worker that may not read the business folder resolves `form_id` and `botpoison_public_key` from its unit's `form_keys` row.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` step 6: page assembly only passes the object; its offer input description and Validation Checklist, and `subroutines/prep/forms-provision.md` Step 3's worker re-read sentence, say the stamped `form_keys` row is what a restricted worker reads (slots/leaf-review-B.md F5).

Observable outcome: page batches wire Formspark through the component with no residue.

## Why

#754: the provider is chosen at page-assembly prep, after components are built, and batch workers cannot add markup inside a built component, so forms shipped unwired.

## Done-criteria

1. #754 Done when, clause 1 ("a fresh component build exposes the `formspark` prop on every lead-form component"): rule 8 says so, and a form-bearing synthetic project built with no model run, its component taking the prop, renders every formspark.md Step 3 field (Botpoison key, source fields, hidden redirect and error controls) and the upload carrier on an upload-bound row, including through a wrapper section that forwards the prop. Proof: one fixture project in `test/lead-trigger/`, which already installs and builds Astro fixtures with no model (slots/leaf-review-D.md LR9), run by `npm run -s test:lead-trigger`.
2. #754 Done when, clause 2 ("page batches wire Formspark with no residue"): formspark.md Step 1, page-assembly.md (step 6, offer input description, Validation Checklist) and forms-provision.md Step 3 say what #754 item 2 and pick 6 say, and the worker is no longer told to emit markup itself or re-read the receipt. Proof: the reviewing seat reads those sections. The two later re-records capture the changed worker prompt, not Formspark wiring; their inputs hold no form (slots/leaf-review-B.md F5).

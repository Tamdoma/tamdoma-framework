# Plan: form-component-wiring

## Read-first

- `issues/open/form-component-wiring/form-component-wiring/brief.md` — done-criteria
- `issues/open/form-component-wiring/form-component-wiring/design.md` — locked scope, signposts, owned surfaces
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — Step 4 gets rule 8
- `.claude/skills/_shared/subroutines/forms/formspark.md` — Step 1 gets the restricted-worker clause; Step 3 is the normative markup spec
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — provider rules (endpoint-shape, control-fields, source-fields, upload-field, botpoison)
- `.claude/skills/_shared/libraries/formspark/source-fields.html`, `upload-field.html` — canonical snippets
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` — step 6 (~line 205), offer input description (line 35), offer form-wiring paragraph (lines 92-112), validation checklist (lines 434-437)
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` — Step 3 re-read sentence (~line 193)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` — line ~164/174: `form_keys` stamping already on main, no edit
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js` — suite runner, PROJECTS entries, provider stub
- `issues/chart/assembly-finalize/slots/leaf-review-B.md` F5, `leaf-review-D.md` LR9/F5 section, `contracts-rebuttal-B.md` F4/F10 — the corrections this plan carries
- Buffalo `61909e327` hunks: `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (rule 8), `.claude/skills/_shared/subroutines/forms/formspark.md` (Step 1 clause). Buffalo's `page-assembly.md` and `forms-provision.md` are byte-identical to main — nothing ports from them; their edits are the F5 adaptation to main's restricted-worker contract.

## Decisions

- **D1 — component-build.md Step 4 rule 8 (port + carrier clause).** Insert the Buffalo hunk as rule 8 after rule 7, extended per rebuttal F10: the prop is `{action, botpoisonPublicKey, redirect, error, pageUrl, fileUploadField?}` and when `fileUploadField` is set the component renders the named upload carrier per the library `upload-field` rule. Add one validation-checklist line: every component rendering a lead `<form>` exposes the optional `formspark` prop and embedding sections forward it unchanged.
- **D2 — file_upload_field shape (design's open question).** `file_upload_field` travels inside the `formspark` prop as optional member `fileUploadField`. Reasons: the lock says "one optional typed `formspark` prop" and "page assembly only passes the object"; a second prop adds a second forward channel through every wrapper section; a literal five-field interface with no carrier channel is exactly the F10 failure. Recorded for review as an extension of the verbatim five-field shape.
- **D3 — formspark.md Step 1 restricted-worker clause (verbatim port).** Insert the Buffalo paragraph after "…The receipt is authoritative even when a manifest carries older resolved values." before "Build the action URL": a batch worker that may not read the business folder resolves `form_id` and `botpoison_public_key` from its unit's `form_keys` row; prep stamps that row after provision reported the key `ready`, so the receipt checks already passed.
- **D4 — page-assembly.md restricted-worker rewrite (four surfaces).**
  - Step 6: keep "invoke `forms/formspark` with `form_key` from the unit's `form_keys` entry, `owner` from the page scope, `file_upload_field` when declared, pass-through `site_url`/`thank_you_path`"; replace "the routine resolves `form_id`, `source_ref`, and `botpoison_public_key` from the current ready receipt — never from a separate artifact" with resolution from the unit's `form_keys` row per formspark.md Step 1's restricted clause; the form component emits Step 3 markup from the passed object and the worker adds no markup inside the built component. Keep the forms-config-v1 collect-entry contract and "never write `forms.yaml`" verbatim.
  - Offer form-wiring paragraph (lines 92-112): replace "`forms/formspark` resolves `/.spec/shared/business/integrations/formspark.yaml` and requires the selected entry to be ready for this page scope" with `form_keys`-row resolution; keep `HALT: FORMSPARK_KEY_MISSING:<route>`.
  - `offer_slug` input description (line 35): replace "resolves current ready receipt fields in forms/formspark" with "resolves provider fields from its `form_keys` row in forms/formspark".
  - Validation checklist line 435: replace "forms/formspark resolved the current receipt and rejected missing, unready, or other-scope entries" with the `form_keys`-row resolution (missing row still halts).
- **D5 — forms-provision.md Step 3 re-read sentence.** Replace "forms/formspark re-reads the receipt to verify readiness" with: batch workers that may not read the business folder resolve provider fields from the stamped `form_keys` row; the unrestricted path still verifies the receipt.
- **D6 — Fixture architecture (already committed, `8ae3a83f03`).** New `projects/formspark-wired/` in lead-trigger: `LeadForm.astro` implements the prop contract, `SectionQuote.astro` forwards it, `BaseLayout.astro` carries the Botpoison loader and fill script once per page (page-level Step 3 emissions stay page-assembly's, not the component's — rule 8 covers in-form wiring only). `run.js`: project entry + provider stub accepts same-origin absolute `_redirect` (build-time redirects are absolute per `control-fields`; the fill script rewrites them to the served origin). Spec asserts via raw served HTML for static values and live DOM for fill-script rewrites.
- **D7 — Out of scope, untouched.** CSP grants (#754 Not in scope); collection-template Step 8 wording (contracts pick 7, parked); declaration/collection prose (#769); the forms gate (own leaf); `compute-batch-assignments.md` (already stamps `form_keys` correctly); `SKILL.md` quickref/contracts (no form-wiring claim — SKILL.md's forms-declaration row belongs to `forms-declared-by-script`).

## Interfaces

- `formspark` prop: `{action: string, botpoisonPublicKey: string, redirect: string, error: string, pageUrl: string, fileUploadField?: string}` — `action` = `https://submit-form.com/<form_id>`; `redirect`/`error` absolute on `site_url`; `pageUrl` = `site_url` + route; `fileUploadField` only when the unit row declares it.
- `form_keys` unit row: `{key, owner, form_id, botpoison_public_key, file_upload_field?}` — stamped by compute-batch-assignments, consumed by the batch worker and forms/formspark's restricted branch.
- `forms-config-v1` entry returned to finalize — unchanged.

## Units and waves

| Unit | Owned paths | Shared test resource | Depends on |
|------|-------------|----------------------|------------|
| U1 | `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (D1) | none | — |
| U2 | `.claude/skills/_shared/subroutines/forms/formspark.md` Step 1 (D3) + `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` Step 3 (D5) | none | — |
| U3 | `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` (D4) | none | — |

One wave of 3 disjoint units. The criterion-1 test artifact (`.claude/skills/dev-build-astro/test/lead-trigger/…`) is already committed by this seat at `8ae3a83f03` per the test-before-product rule; no worker owns it.

Docs checklist: only the four subroutine files above. No other agent or human doc claims the wiring (`SKILL.md` route table's forms-declaration row belongs to `forms-declared-by-script`; `kit/quickref.md` and `kit/contracts.md` name nothing; `INDEX.md` is unchanged normative contract).

## Criterion 1 — component build exposes the prop, Step 3 fields render

Mechanical part: `formspark-wired` fixture project installs and builds with no model; spec asserts `method="post"`, action, `data-botpoison-public-key`, `data-source-fields`, `_redirect`/`_error`/`_append`, `page_url` + six empty source inputs, named visitor fields and submit, the upload carrier (unnamed picker, named hidden `uploaded_files`, `_email.template.title`, upload script) on the upload-bound `/quote` page — including through `SectionQuote` forwarding — plus page-level loader and fill script once per page.

Doc part: rule 8 exists in component-build.md — reviewing seat reads it; adjunct `grep -n 'formspark' .claude/skills/dev-build-astro/subroutines/phases/component-build.md`.

- Proof command: `npm run -s test:lead-trigger` (root). Size: ~4 minutes. Rerun: any leaf head change before merge.
- Condition trace (D1/D2/D6 vs the criterion's conditions):
  - "renders every Step 3 field when set" → spec test 1 + test 3; reachable break: dropping `data-botpoison-public-key` fails both tests — shown red (below).
  - "wrapper forwards the prop" → test 3's `section#quote form` + attribute assertions; a dropped forward leaves a bare form → `method`/`action`/`data-*` assertions red.
  - "upload carrier only on upload-bound row" → test 3 asserts presence (picker unnamed, carrier named, retention title, upload script); test 1 asserts absence (`input[type=file]` count 0).
  - "page-level scripts once per page" → test 2 counts exactly one loader and one fill script on a form page and on the formless generated `/contact-thanks/`.
  - "static values correct" → raw served HTML assertions (Playwright reflects live `value`, so DOM attribute reads see post-fill rewrites — observed in run 1).
- Red evidence (deliberate break, discarded): removing `data-botpoison-public-key` from `LeadForm.astro` → `check lead-trigger-c1-break: 1 implementation/check-lead-trigger-c1-break-1795236628148-513399.log` — both spec tests fail `Expected: "fixture-public-key" Received: ""`.
- Green evidence: `check lead-trigger-c1-rerun: 0 implementation/check-lead-trigger-c1-rerun-1795236599410-503888.log`.
- First run `check lead-trigger-c1: 1 implementation/check-lead-trigger-c1-1795236573568-491160.log` was a spec-authoring error (DOM attribute reads of fill-rewritten inputs), fixed in the spec, not a product red.

## Criterion 2 — page batches wire Formspark with no residue

Proof: the reviewing seat reads `formspark.md` Step 1, `page-assembly.md` step 6 + `offer_slug` description + validation checklist, and `forms-provision.md` Step 3 against the brief's list (`form_keys`-row resolution; no worker-emitted markup; no receipt re-read).

Adjunct mechanical greps (implementer emits via `akrogon run-check --name doc-grep-…`):
- `grep -n 'form_keys' .claude/skills/_shared/subroutines/forms/formspark.md` → restricted clause present
- `grep -n 'current ready receipt\|re-reads the receipt' .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md .claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` → no matches (absence assertion; the unrestricted `formspark.md` receipt path is out of scope for these two files)
- `grep -n 'resolves.*receipt\|receipt.*ready' .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` → no matches in step 6 / offer paragraph

Condition trace (D3/D4/D5 vs "no residue"):
- "worker no longer told to emit markup itself" → all worker-facing form-instruction surfaces enumerated (step 6, offer paragraph, offer input description, checklist) per the sibling-claim lesson; B's read verifies each.
- "no longer told to re-read the receipt" → receipt-resolution claims removed from the three page-assembly surfaces and provision Step 3; the greps above.
- The two re-record leaves capture the changed worker prompt under needs row N1; their inputs hold no form, so no criterion here depends on their output (F5).

## Notes for review

- Buffalo `61909e327` contains only the rule-8 hunk and the Step 1 clause for this leaf; the page-assembly/provision edits are the F5 adaptation, not ported text.
- Brief says `test/lead-trigger/`; the real path is `.claude/skills/dev-build-astro/test/lead-trigger/` (the npm script's target) — design's wording adjusted, same directory.
- `formspark.md` Step 3 stays the normative markup spec; its own unrestricted path still reads the receipt — the restricted clause covers batch workers only. Step 3 is not edited.
- `data-source-fields` fill script and Botpoison loader remain once-per-page emissions (layout in Astro); rule 8's component contract covers in-form wiring only. Fixture mirrors that split.
- Open limitation kept: CSP grants for `unpkg.com`/`api.botpoison.com`/`submit-form.com` are out of scope per #754.

## Implementation notes

- 2026-11-21: Make the injected Formspark resolution and prep handoff claims consistent, as brief criterion 2 requires restricted workers to use the stamped row without re-reading the receipt.
- 2026-11-21: Make Step 3 return component props for page batches and assign the page-scoped script mounts to the existing single-writer finalize step, as brief criterion 2 and design pick 6a require the component to own the form markup and page batches to wire it fully.

## Implementation notes

- 2026-11-21 (check.fix): B's check.repair repaired its four Fixes in `e9f73071a3`, `11e65a0d1a`, `acd6f4f780`, `adf9799ca5`, `adf426ea8b` — `formspark.md` now resolves provider fields by caller access (restricted: stamped `form_keys` row; unrestricted: receipt), returns the `formspark` object for page batches with finalize mounting page-scoped scripts, `compute-batch-assignments`/`forms-provision` name the stamped row, the fixture carrier uses `crtezi` with a live upload reproduction, and the provider stub keeps its relative-redirect contract. This refines D4/D5/D6 only; locked decisions unchanged.
- 2026-11-21 (check.fix): handed case from B F3 — `formspark-wired.spec.ts` asserts `type="hidden"` on the Step 3 controls, source inputs, named carrier and `_email.template.title` on the direct and wrapper paths; shown red by `type="text"` on `_redirect` (`check lead-trigger-hidden-red`), restored.
- 2026-11-21 (check.fix): branch refreshed onto `origin/main` `2d63973411` (prior base `4b7d31ea58`, prior head `c78ea72cf09`, replayed cleanly).

- 2026-11-21 (check.fix after merge attempt 20d73cb7): `verify-aliases` unwired-test guard flagged the new `formspark-wired.spec.ts` — the coverage map reaches only `bun test` invocations, but the spec runs under `test:lead-trigger`'s Playwright `run.js` inside the closure. Repaired by the sanctioned `allowedOrphans` exemption in `4e630fcfca`; reproducer `AKROGON_BASE=4a8ce7e31d bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` went red (`check verify-aliases-red: 1`) then green (`check verify-aliases-fixed: 0`). First `*.spec.*` under `.claude/` added since the guard shipped in `09eddff11f`.

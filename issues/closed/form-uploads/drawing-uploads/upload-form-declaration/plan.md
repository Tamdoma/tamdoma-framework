# Plan: upload-form-declaration

Synthesis by slot A, `debate: "no"`. Prerequisite leaves upload-kit and
formspark-proof-upload-field are merged and present on this branch:
`kit/upload-settings.json` + `kit/upload-worker.mjs` exist under
`.claude/skills/dev-cf-workers-deploy/kit/` and `verifyFormKeys` already
carries `file_upload_field?: string`.

## Decisions

- **D1** — Settings reach emitted markup by **token substitution**, not a
  build-time import. New canonical snippet
  `.claude/skills/_shared/libraries/formspark/upload-field.html` carries
  `%%UPLOAD_FIELD%%`, `%%UPLOAD_PATH%%`, `%%UPLOAD_ACCEPT%%`,
  `%%UPLOAD_MAX_BYTES%%`, `%%UPLOAD_MAX_FILES%%`, `%%UPLOAD_RETENTION_DAYS%%`;
  `forms/formspark` substitutes the declared field name and the constants it
  reads from `.claude/skills/dev-cf-workers-deploy/kit/upload-settings.json`.
  This mirrors the `source-fields.html` precedent and keeps
  `kit/upload-settings.json` the single home. Answers "Open for the plan" Q1.
- **D2** — `forms/formspark` gains optional input `file_upload_field`. When
  present it emits the substituted snippet inside the form (one unnamed
  `input[type=file]` with `accept`, one hidden `name=<field>` carrier, the
  upload script, one hidden `_email.template.title` whose text names
  `retentionDays`) and returns `file_upload_field` on its `forms-config-v1`
  entry. No field → zero upload markup, byte-identical to today.
  `_email.template.footer` is never emitted; `INDEX.md` notes it is a
  show/hide switch.
- **D3** — `prep/forms-provision` reads a deterministic `attachment field:
  <name>` token in `goals/conversion.md` intent lines (same free-text lane as
  `what`). Exactly one unambiguous declaration joined to a rendered form
  writes `file_upload_field` on that form's `form-keys.yaml` row. A bare or
  multi-name token, or a declaration that joins to no rendered form or to two
  forms, is collected into the existing `FORMSPARK_INPUT_PROBLEMS` halt
  before any provision call (zero fetch). No new seed shape needed — the
  `attachment field:` text rides inside `IntentSpec.what`, which
  `conversionMd()` already emits.
- **D4** — `compute-batch-assignments` Step 4.4 documents the stamped row as
  `{key, owner, form_id, botpoison_public_key, file_upload_field?}` minus
  `routes`; page-assembly Step 6 forwards `file_upload_field` from the unit's
  `form_keys` entry into `forms/formspark`; `finalize/forms-declaration`
  remains single writer and merges the entry unchanged.
- **D5** — `forms-config.md` 2.1.0 → 2.2.0, `$schema` stays
  `forms-config-v1`: optional `file_upload_field` row entry plus name rules
  (not `_`-prefixed, unique among the form's inputs including source fields).
  `write-policy.ts` `FORM_FIELDS` accepts it and contributes
  `connect-src 'self'` when present. `check-effective-policy.ts` untouched
  (directive model needs no new entry — `fetch` already maps to
  `connect-src`).
- **D6** — `validation/form-integration` Step 3 gains static checks reporting
  three labels tied by DOC_CONTRACTS: `unnamed-input` (any unnamed input
  other than the single paired picker, or a file picker without a
  declaration), `named-file-input` (any `input[type=file]` with a name),
  `field-name` (declared name `_`-prefixed or colliding with another input
  including source fields), `template-title` (≠1 `_email.template.title` on
  an upload form, or any on a non-upload form). FAIL in both modes.
- **D7** — Playwright fixture lives in the existing
  `_shared/subroutines/validation/fixtures/formspark/` (self-contained by
  convention): `upload.spec.ts` + `upload-serve.mjs` (bun, serves
  `upload-page.html` with the canonical snippet substituted, answers
  `/_uploads` via the real `kit/upload-worker.mjs` `fetch` over in-memory R2
  and allow-all rate-limit fakes) and a worker-scoped fixture that computes
  the CSP via the real `write-policy.ts`. Answers "Open for the plan" Q2.
  Node cannot import the worker (plain JSON import) so the serve process is
  bun; `playwright.config.ts` `testMatch` widens to `*.spec.ts` and its stale
  `__dirname` gets the ESM equivalent (done, red evidence below).
- **D8** — The two proof cases run on `IntentSpec` fields only:
  `upload-ready` (`what: 'Quote Request; attachment field: crtezi'`, get-only
  on retained `DflCxYxDi` re-keyed `site/quote`, expects
  `file_upload_field: crtezi`) and `upload-unclear` (`what: 'Quote Request;
  attachment field:'`, zero calls, `FORMSPARK_INPUT_PROBLEMS`, no
  form-keys write). Both within the readiness grant (2 cases, GETs only).
  No `CASES`/`conversionMd`/`FORM_ID_BY_KEY` machinery beyond the two rows
  and one fixture mapping — answers "Open for the plan" Q3: no new seed
  shape.

## Read-first

- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — CASES,
  `conversionMd`, `FORM_ID_BY_KEY`, `verifyFormKeys`.
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` —
  inventory, halts, form-keys write.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
  — Step 4.4 stamped row.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` —
  Step 6 invocation list.
- `.claude/skills/_shared/subroutines/forms/formspark.md` — inputs, Step 3/4.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — `named-inputs`,
  `control-fields`; new rule `upload-field`.
- `.claude/skills/_shared/schemas/forms-config.md` — entry table, rules 4–6.
- `.claude/skills/_shared/subroutines/validation/form-integration.md` —
  Step 3 static gate.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` —
  `FORM_FIELDS`, `formsContributions`.
- `.claude/skills/dev-cf-workers-deploy/kit/upload-settings.json` —
  `uploadPath`, `types`, `maxFileBytes`, `maxFiles`, `retentionDays`, binding
  names.
- `.claude/skills/dev-cf-workers-deploy/kit/upload-worker.mjs` — request
  (`x-file-name`, raw body) and `{url}` reply shape.
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` —
  DOC_CONTRACTS + wiring model the leaf extends.
- `issues/chart/form-uploads/INTAKE.md:257-277` — prototype upload script.
- `learnings/LESSONS.md` — no exit handlers in bun test; pid-0 kill hazard.

## Interfaces

- `form-keys-v1` row gains optional `file_upload_field` (provision → manifest
  `form_keys` → `forms/formspark` input → entry → `forms.yaml`).
- `upload-field.html` tokens listed in D1; `forms/formspark` is the sole
  substituter.
- `upload.spec.ts` env contract on `upload-serve.mjs`: `UPLOAD_SNIPPET`,
  `UPLOAD_SETTINGS`, `UPLOAD_WORKER`, `UPLOAD_CSP`, `PORT`.

## Waves

**Wave 1** (independent paths, no shared fixture; parallel, ≤3):

- **U1 — provision + forwarding docs.** `prep/forms-provision.md` (D3
  inventory/declarations/`file_upload_field` row + FORMSPARK_INPUT_PROBLEMS
  collection), `compute-batch-assignments.md` (row shape), `page-assembly.md`
  Step 6 (forward the field). Paths: the three subroutine docs.
- **U2 — emission + validation + schema.** `forms/formspark.md` (input, emit,
  entry), `_shared/libraries/formspark/upload-field.html` (new canonical
  snippet), `INDEX.md` (`upload-field` rule, footer note),
  `validation/form-integration.md` (D6 checks), `forms-config.md` 2.2.0.
  Paths: those five files.
- **U3 — CSP writer.** `write-policy.ts` `FORM_FIELDS` + `connect-src 'self'`
  contribution. Path: write-policy.ts. (botpoison-csp-origins touches the same
  function per design "File overlap"; whoever lands second rebases.)

**Wave 2** — none required for code: the live proof run (criterion 1) is A's
own verification, executed after wave 1 lands, using the readiness grant.

Serial order inside the leaf: U1–U3 may share wave 1 (disjoint paths), so
implementation is one parallel wave; the criterion proof runs afterwards.

## Criterion → observation map

| # | Done-criterion | Proof | Command (via akrogon run-check) | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | forms-provision writes `file_upload_field` for a quote form with drawings intent; unclear case halts pre-Formspark | Live runner cases `upload-ready` (get-only, field on the row) and `upload-unclear` (FORMSPARK_INPUT_PROBLEMS, zero calls, no form-keys) on retained `DflCxYxDi` | `proof-upload-cases`: `bun --env-file=<holder>/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --cases upload-ready,upload-unclear` | minutes | any change to forms-provision.md or the runner |
| 2 | DOC_CONTRACTS ties `file_upload_field` and its rules to all seven docs + forms-config 2.2.0 | `[PASS]/[FAIL] doc-contract` lines for the extended literals | `offer-forms-upload`: `bun .claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` (same as `test:sb-offer-forms`) | seconds | any edit to the seven docs, snippet, or runner |
| 3 | upload form emits picker+hidden+script+title; non-upload form byte-identical | offer-forms `upload-field` fixture: validation-model pass on emitted pages, `file_upload_field` on the entry, emit-minus-snippet === emit-without-field; Playwright markup assertions | `offer-forms-upload` + `upload-browser` (below) | seconds | emission changes |
| 4 | form-integration fails the six named cases | `validateUploadPage` executable model returns exactly the expected label set on 7 crafted markups | `offer-forms-upload` | seconds | validation doc or model changes |
| 5 | forms.yaml with the field compiles `connect-src 'self'`; unknown field fails | new csp-compiler tests | `csp-upload`: `bun test ./.claude/hooks/tests/csp-compiler.test.ts` | seconds | write-policy.ts changes |
| 6 | headless Chromium under generated CSP, zero violations: joined links in real submit body, disabled submit, 4 failure kinds still submit, mixed keeps success + names failure, cap/count refused pre-upload | `upload.spec.ts` 10 tests; real `upload-worker.mjs` answers `/_uploads` via `route.fetch` on success/mixed | `upload-browser`: `cd .claude/skills/_shared/subroutines/validation/fixtures/formspark && ./node_modules/.bin/playwright test upload.spec.ts --config playwright.config.ts` | minutes | snippet, worker, or spec changes |

`checks.cheap` (`framework:verify:cheap`) already covers
`test:sb-offer-forms`; `hooks:selftest` covers csp-compiler at merge. The
Playwright spec and live proof run are this leaf's own proofs — the brief
names no whole-suite requirement.

## Red evidence (synthesis, commit 2fd9edb3a)

- `offer-forms-upload`: `[FAIL] doc-contract ../_shared/subroutines/forms/formspark.md missing: "file_upload_field", "upload-field", "_email.template.title", "kit/upload-settings.json"`; same class for INDEX.md, form-integration.md, forms-config.md, `upload-field.html unreadable`, forms-provision.md, compute-batch-assignments.md.
- `csp-upload`: `(fail) write-policy CLI > forms entry carrying file_upload_field contributes connect-src self` — write-policy exits 1 (`unknown field "file_upload_field"`); the unknown-field rejection test already passes (pre-existing rule).
- `upload-browser`: 10 failed — snippet unreadable and `write-policy` rule-5 rejection of `file_upload_field`.
- `proof-upload-cases` (live, within grant): `upload-ready fail — upload-field-mismatch: site/quote expected crtezi, got undefined`; `upload-unclear fail — halt-mismatch: expected FORMSPARK_INPUT_PROBLEMS, got done; call-log-not-empty: 3 call(s); form-keys-unexpected`.

## Risks / notes

- **R1** — botpoison-csp-origins (open leaf L1) also edits
  `formsContributions`; per standing design, second-to-land rebases and keeps
  both contributions. No blocked-by.
- **R2** — `validateUploadPage` models hidden-source-field collision as
  "non-hidden input with the same name" — carrier vs source hidden input is
  indistinguishable in markup; the doc rule stays normative and the model
  covers every cited case.
- **R3** — `upload-page.html` + `upload-serve.mjs` restate emitted markup
  like the fixture's existing pages (self-contained convention); DOC_CONTRACTS
  pins the real snippet's tokens and script calls to keep the two copies
  honest.
- **R4** — Live proof needs `claude` on PATH and the consumer pool trusted;
  verified: `claude` resolves, holder `.env` loads all three names
  (`env ok: true true true`), `akrogon status` shows no `Missing:` lines.
- **Grant reuse** — readiness `grants[0]` covers exactly this run: GETs on
  `DflCxYxDi`, 2 cases once concurrently, get-only/zero budgets. Synthesis
  consumed that same grant for red evidence; implementation reruns it once
  after wave 1.
- **R5** — Fixture `playwright.config.ts` referenced `__dirname` under
  `type: module`; fixed in the test commit. This was latent — the fixture
  could not run any spec before this leaf.

## Doc checklist

- Agent docs edited: `prep/forms-provision.md`, `prep/compute-batch-assignments.md`,
  `phases/page-assembly.md` (Step 6), `forms/formspark.md`,
  `libraries/formspark/INDEX.md`, `libraries/formspark/upload-field.html` (new),
  `validation/form-integration.md`, `schemas/forms-config.md` (2.2.0).
- Human docs: none — no operator-facing doc names `file_upload_field` today.
- Runner header: `run-formspark-build-wiring-proof.ts` comment block gains one
  line naming the upload cases.

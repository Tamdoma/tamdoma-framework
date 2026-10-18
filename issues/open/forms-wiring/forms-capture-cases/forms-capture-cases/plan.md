# Plan: forms-capture-cases

Slot A synthesis, `debate: no`. Integrates `brief.md` and `design.md` against the live runner
(`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`), `lib/fetch-call-log-shim.ts`,
`lib/blueprint-fixture.ts`, `lib/blueprint-run.ts`, and the product subroutines the cases consume.

## Decisions

- **D1 Read-only boundary lives in the shim, armed by env.** `lib/fetch-call-log-shim.ts` gains a
  `CALL_LOG_READ_ONLY` arm: when set (non-empty) and `CALL_LOG` is set, a fetch whose method is not
  GET/HEAD/OPTIONS is appended to the log as `{"method","path","refused":"read-only"}` and the fetch
  throws `FORMSPARK_READ_ONLY_REFUSED` before `original.call` — the request never leaves the process.
  All non-mutation methods pass unchanged. Existing cases never set the env, so their behavior is
  byte-identical (criterion 1). The flag travels on the session launch env (same lane as `CALL_LOG`),
  so it reaches the consumer's `bun run integration formspark provision` and any other bun
  subprocess; the provision run is the only provider-call surface a build session owns.
- **D2 Read-only is plumbed per-case, never global.** `lib/blueprint-run.ts` `dispatchSkill` /
  `dispatchPrompt` already accept `extraEnv`. `runBlueprintBuildLeg` gains `readOnly?: boolean`;
  when true every session it launches (prep, batches, finalize, declare) gets
  `CALL_LOG_READ_ONLY: '1'` merged into `extraEnv`. New cases opt in; existing cases call the leg
  with the flag unset.
- **D3 Synthetic mutation probe runs inside each new case, logged to a separate probe file.** Each
  new case handler spawns `bun --preload <consumer shim> -e <probe>` with
  `CALL_LOG=<case>.temp/formspark-proof/probe-call-log.jsonl` and `CALL_LOG_READ_ONLY=1`. The probe
  POSTs `https://api.formspark.io/forms` unauthenticated (a forwarded POST can never mutate without
  credentials) and GETs `http://127.0.0.1:9/` (never routable; the logged entry proves pass-through).
  Assertions: `read-only-refusal` (POST threw `FORMSPARK_READ_ONLY_REFUSED`, probe log holds
  `refused:read-only` on that path) and `read-only-get-passes` (probe log holds an unflagged `GET`
  entry). Probe lines never touch the case's own call log, so budgets stay honest.
- **D4 New cases reuse the `website/local-business-website` blueprint shape** (`SITE_PAGES`,
  `SITE_BUSINESS`, `REAL_SITE_URL`), each pinning one pool root through the existing
  `runRealCase`/`realCase` registration. Open-for-plan resolved: reuse `real-site-form`'s blueprint
  and plant helpers; the marker case drops the validation-prompt and `submitBuiltPage` tails (no
  browser submit, per brief and F3), and Gate 12 runs directly per D7.
- **D5 `real-site-repeat-empty`.** Workspace `website`, unbound (no `offer_slug`), two no-form pages
  (`index`, `about`; `FixturePage` without `form`), prior `forms.yaml` planted at
  `FORMS_YAML_REL(bc.workspace)` holding one `forms-config-v1` entry
  (`site/contact` / `DflCxYxDi` / `botpoison` / `source_ref` receipt path) plus its ready
  `seedReceipt`. Assertions record the run and today's desired-vs-actual:
  `prep-clean`, `build-succeeded` (dist page exists), `prior-forms-yaml-preserved`
  (`hasBuiltFormDeclaration`), `declare-outcome` (declare log `result: done` — today the
  declared-output sensor fails because the subroutine writes nothing), `zero-provider-requests`
  (case call log `total === 0` + `invalid === 0`), `read-only-*` probe pair. Budget: `zero`.
- **D6 `real-site-first-form-status`.** Same blueprint, `SITE_PAGES` (contact page carries a form
  with the **resolved endpoint** action — this case is orthogonal to the marker), seeded ready
  `site/contact` receipt. `PlantSpec` gains `statusPages?: false`; when false the fixture skips
  planting `thank-you`/`form-error` page+data (404 stays — it has its own writer), so the project
  holds no status component (`StatusPanel.astro` is never planted) and no status page data.
  Assertions: `form-keys-published`, `unit-form-keys-stamped`, `page-wired`, `built-page`,
  `forms-yaml-entry`, `status-pages-emitted` (`thank-you.astro` + `form-error.astro` exist — today
  `STATUS_PROP_UNSATISFIED` skips them), `post-build-gate-clean` (finalize transcript/log shows no
  `[FAIL]` — today Check 2 kills inline tags when pages do emit), `get-only-budget`
  (`checkCallExpectation` on the case call log), `no-browser-submit` (no `submission.json` written
  and no blepsis call in the case — structural, recorded), plus the read-only probe pair and the
  retained-form read-back (D8).
- **D7 `real-site-form-marker`.** Same blueprint and pages. `FixturePage.form` gains
  `actionMarker?: true`; `blueprint-fixture.ts` `compositionJson` (exported for tests) emits
  `action: { literal: 'formspark' }` when set, else today's endpoint literal. Before the build leg,
  the case runs the **real Gate 12** on the planted contact composition:
  `bun .claude/skills/design-create-compositions/scripts/check-candidate-bindings.js
  <composition> <content_root> <component_map> <asset_root> - --component-root <src/components>`
  (content_root = `dirname(planted.writerManifestRel)`; asset_root = the planted project root;
  `-` = no IA file), inside the consumer. Assertions: `gate-12-marker` (CLI exit 0, no
  `unresolved-ref action=formspark` — red today per #248), then the build leg records
  `prep-clean`, `form-keys-published`, `page-wired` (built `contact.astro` posts to
  `submit-form.com/DflCxYxDi` — the marker resolved through the receipt path),
  `post-build-gate-clean`, `get-only-budget`, `no-browser-submit`, probe pair, read-back (D8).
- **D8 Retained identity + read-back readiness (B final F2, form cases only).** In
  `first-form-status` and `form-marker`, the runner authenticates via `createClient` (pattern of
  `real-pending-path`: `FORMSPARK_TOKEN` from the runner env-file) and GETs
  `/forms/DflCxYxDi`. New pure helper `checkRetainedReadBack(readBack: unknown): string[]`
  (exported from the runner, unit-tested) returns failures unless `name` is
  `akrogon-proof-20261010-4`, `spamProtection === 'BOTPOISON'` and `notificationEmails` equals
  `FIXTURE_RECIPIENTS_LIST`. Checks `retained-form-identity` + `read-back-ready` record these.
  `repeat-empty` keeps `zero` — no provider read-back there.
- **D9 Call-log evidence lands in the report for new cases; untouched for old ones.**
  `RealOutcome` gains `call_log: CallLogSummary`; `runRealCase` records it into `ReportCase.call_log`
  (old handlers leave it undefined → today's `classifyCallLog('')` behavior, existing cases
  unchanged). `classifyCallLog`/`CallLogSummary` gain `refused: number` — refused entries still count
  their method (a refused POST inside a case inflates `mutations`, so `checkCallExpectation` fails
  that case by name: criterion 2). `main()` records `command: 'run-formspark-build-wiring-proof.ts '
  + process.argv.slice(2).join(' ')` in report meta; `run_at_utc` and `consumer_revision` already
  carry date and revision (criterion 5).
- **D10 Verdict naming is the existing mechanism.** A failed `RealAssert` becomes a failure line via
  new pure helper `realCaseFailures(assertions): string[]` (exported, unit-tested), pushed onto the
  case's `verdict.failures`; `buildReport.failed_cases` names the case. Criterion 4 follows: with the
  prior `forms.yaml` removed the `prior-forms-yaml-preserved` assertion fails and
  `real-site-repeat-empty` is named in `failed_cases` — proved in the test file, no live broken run
  needed.
- **D11 Tests.** All new unit tests live in
  `.claude/workflow/scripts/check-formspark-capture-cases.test.ts` (bun:test, fixture strings + one
  spawned `bun --preload` probe; no consumer, no claude, no real network — POST refusal throws before
  send and GET targets an unroutable port). Covers D1 (refusal + pass-through + line shape), D3 probe
  semantics, D7 marker composition JSON, D8 read-back helper, D9 `refused` count + budget failure,
  D10 failure naming + missing-seed criterion-4 wiring, `REAL_CASE_NAMES` registration.
- **D12 Case verdicts assert the desired behavior and legitimately read red today** (criterion 5):
  `declare-outcome` on repeat-empty (empty-block sensor hole), `status-pages-emitted` /
  `post-build-gate-clean` on first-form-status (status assets + Check 2), `gate-12-marker` on
  form-marker. Each recorded outcome states today's behavior with revision, date and command; the
  owning product leaves (forms-declaration-scope, project-status-pages, deferred-form-action)
  re-run the same cases to green.
- **D13 No new credentials.** `FORMSPARK_TOKEN`, `FORMSPARK_WORKSPACE_ID`, `BOTPOISON_PUBLIC_KEY`
  ride `bun --env-file=<framework holder>/.env` exactly as today's runs; `akrogon status` shows no
  `Missing:` lines. No `.env` is read or written by any artifact.
- **D14 The new test file is removed inside each case's consumer before any session launches**
  (`fs.rmSync` on `.claude/workflow/scripts/check-formspark-capture-cases.test.ts` under the
  consumer root, right after `ensureBlueprintConsumer` and before `plantCallLogShim`). Lesson
  2026-10-08 (`learnings/history/2026-10-08-capture-child-reads-replay-test.md`): a live capture
  child can read the assertion file inside its consumer; the consumer is archived from HEAD, so the
  delete happens per-case, not in the worktree.

## Read-first paths

- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — cases `:943-945`,
  `seedReceipt`/fixtures `:1422-1532`, real-leg `:1049-1157`, shim injection `:771-786`,
  report/`main` `:2100-2299`
- `.claude/workflow/scripts/lib/fetch-call-log-shim.ts` — `:54-61` forward-after-log (the gap D1 closes)
- `.claude/workflow/scripts/lib/blueprint-fixture.ts` — `compositionJson` action literal `:91-101`,
  status-page planting `:197-212`, `plantFixtureProject` call-log seed `:340-345`, `seedReceipt`
- `.claude/workflow/scripts/lib/blueprint-run.ts` — `dispatchSkill`/`dispatchPrompt` `CALL_LOG` env
  lane `:210-258`, `wipeCaseResidue`
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` — existing test style
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` + `lib/candidate-binding.js:859-876` — Gate 12 literal-action check
- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` `:30-39,:268-285,:330`,
  `verify-astro-architecture.js` Check 2 `:590-600`, `scan-helpers.js` `DENIED_TAGS`
- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` `:55` (empty → nothing written),
  `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` `:81-86` (marker)
- `integrations/formspark/client.ts` (`createClient`), `.claude/workflow/scripts/lib/formspark-proof-cleanup.ts` (`/forms/<id>` read-back)
- `issues/chart/forms-wiring/slots/leaf-review-B.md` F1–F3, `leaf-final-B.md` F2 scoping
- `learnings/history/2026-10-08-capture-child-reads-replay-test.md` — delete the assertion file
  inside the consumer before launching (D14)

## Interfaces used

- `--case <name>` / `--cases <csv>` runner selection; `realCase(name, handler)` registration
- `PlantSpec` + `plantFixtureProject`, `seedReceipt`, `receiptEntries`, `RETAINED_FORMS`,
  `FIXTURE_RECIPIENTS_LIST`
- `runBlueprintBuildLeg` (+ `readOnly` opt), `dispatchSkill`, `dispatchPrompt`, `openProofOutputWindow` (not needed — no prompt sessions in new cases)
- `createClient({..., apiKey: process.env.FORMSPARK_TOKEN, settings: { base_url: 'https://api.formspark.io/public/v1' }, ...})` GET `/forms/<id>`
- `FORMS_YAML_REL`, `RECEIPT_REL`, `distAbsOf`, `assignmentsRows`, `formKeysRows`, `manifestUnits`, `hasBuiltFormDeclaration`, `legTranscripts`, `dispatchSkills`, `wipeCaseResidue`, `plantCallLogShim`
- Gate 12 CLI args: `<composition> <content_root> <component_map> <asset_root> <ia_pages|' -'> --component-root <dir>`

## Waves

Serial-solo: every wave holds one unit. U2 depends on U1 (shim + fixture helpers it registers and
asserts on); U3 depends on U2 (cases must exist and be mechanically green before live recording).

| Wave | Unit | Owned paths | Shared test resource | Depends on |
|------|------|-------------|----------------------|------------|
| W1 | U1: read-only shim boundary | `lib/fetch-call-log-shim.ts`, `lib/blueprint-fixture.ts` (`actionMarker`, `statusPages` flags, export `compositionJson`) | none (fixture strings only) | — |
| W2 | U2: runner cases + tests | `run-formspark-build-wiring-proof.ts`, `check-formspark-capture-cases.test.ts`, per-case consumer test-file delete (D14) | none (unit level) | U1 |
| W3 | U3: live recording of the three cases | `.temp/` consumer evidence, report.json only | trusted consumer pool roots (`proof-34b` pool), real provider GETs | U2 |

## Verification — criterion → observation map

| # | Criterion | Proof | Size | Rerun trigger |
|---|-----------|-------|------|---------------|
| 1 | Three new cases run alone via `--case`; existing cases unchanged | `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --case <name>` once per new case; report.json `not_run` covers exclusions. Existing-case changelessness: shim env-gate (no `CALL_LOG_READ_ONLY` on existing session envs) + unchanged `CaseSpec`/`CASES` + full unit suite green. | hours (each case = several claude sessions) | any change to runner, shim, fixture, or planted seeds |
| 2 | Synthetic provider mutation refused pre-send; GET passes; attempt fails a case by name | `akrogon run-check --name capture-cases-unit -- bun test .claude/workflow/scripts/check-formspark-capture-cases.test.ts` (probe test: `FORMSPARK_READ_ONLY_REFUSED` before network + unflagged GET line; budget test: `mutations ≥ 1` → `get-only`/`zero` failure naming the case). Live: each new case's `read-only-*` assertions. | seconds (unit); per-case in live runs | shim or budget logic changes |
| 3 | Sessions, outputs, call log recorded per case; `repeat-empty` zero requests; form cases record retained identity + read-back readiness | report.json `real.assertions`, `dispatch`, `call_log` (D9), artifacts paths; `zero-provider-requests`; `retained-form-identity` + `read-back-ready` checks in the two form cases | hours | runner/report shape changes |
| 4 | Removing prior forms.yaml fails `repeat-empty` by name | unit test in the new test file: absent file → `hasBuiltFormDeclaration` false → `realCaseFailures` yields `prior-forms-yaml-preserved*` → `buildReport.failed_cases === ['real-site-repeat-empty']` | seconds | D10 helpers or the case's seed assertions change |
| 5 | Verdicts state today's behavior, recorded with revision, date, command | report.json meta (`consumer_revision`, `run_at_utc`, `command`) + per-case `verdict.failures` captured in a live run at this leaf's head | hours | never needs re-run for the leaf itself; product leaves re-run the same cases |

Restart boundaries (slow-run leaf): each `--case` invocation is one restartable unit; a failed case
re-runs alone with the same `--case` flag after `wipeCaseResidue` cleans its consumer root (the
runner does this itself). The unit test file runs before and after each wave; live runs happen only
in W3 after `bun run framework:verify:cheap`-relevant unit files are green.

## Known limitations / notes

- `real-site-repeat-empty`'s `zero` budget means no read-back there — B's F2 scoping is followed
  verbatim (form cases only).
- A `statusPages: false` fixture keeps the 404 page: the 404 writer never reads status page data, and
  the case names status assets specifically (`thank-you`, `form-error`).
- Gate 12 is a design-stage CLI; the case invokes it on the planted composition before the build
  leg. Today's product gap means `gate-12-marker` reads red at this leaf's head by design — the
  capture is the hand-off evidence for deferred-form-action.
- The probe's POST targets the real provider unauthenticated so a hypothetical pass-through bug can
  never create a form (401, no credentials); the GET targets an unroutable port so the pass-through
  is proved without network dependence.
- plan `Test-Change` trailer: new test file is additive — no existing case in
  `check-formspark-build-wiring-proof.test.ts` is touched.

## Red-run evidence (plan.synthesis, 2026-10-17)

`akrogon run-check --name capture-cases-unit -- bun test ./.claude/workflow/scripts/check-formspark-capture-cases.test.ts`
→ `check capture-cases-unit: 1` — 1 pass, 6 fail, intended red:

- `REAL_CASE_NAMES` lacks the three new case names (criterion 1 proof machinery: registration)
- armed-shim probe: POST was forwarded (`post` resolved) instead of `FORMSPARK_READ_ONLY_REFUSED` (D1)
- `classifyCallLog` has no `refused` count (D9)
- `compositionJson` is not exported / no `actionMarker` plant (D7)
- `checkRetainedReadBack` absent (D8)
- `realCaseFailures` absent (D10, criterion 4)

Passing today: the unarmed shim logs and forwards a mutation — the exact existing behavior the new
cases must leave unchanged.

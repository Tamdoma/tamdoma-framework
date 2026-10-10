# Implementation report — formspark-build-wiring

8 units, 4 waves, all merged to lane `formspark-build-wiring` (12 commits over base `26320418e`).

## Units

| Unit | Commit | Result |
|------|--------|--------|
| U1 shared form contract | `522756188` | `forms/formspark` v3.0 (form_key, Botpoison always, receipt source_ref); `forms-config-v1` +`form_key`; `write-policy.ts` FORM_FIELDS; csp fixtures receipt-based |
| U2 reserve-offer de-intake | `5df58bd9e` | `reserve-offer` drops `--intake`/`form_intake_path`; `forms_source_ref` = receipt path written only when actions declared |
| U3 provenance route+action | `a2b508df8` | `check-candidate-bindings.js`/`action-check.js` match normalized route + action; validator doc + `provenance-shared-form` case |
| U4 prep wiring | `05c38ec42` | new `prep/forms-provision` subroutine; `page-assembly-prep` route insert; `compute-batch-assignments` form_keys join; `page-assembly` offer wiring reads `form_keys` |
| U5 finalize + key transport | `20a24b55c` | `form_entries` = `form_key` verbatim; `generate-status-pages.mjs` key pass-through; `unchanged-output` `decodeURIComponent`; deploy-core decode test; offer-forms fixtures receipt-based |
| U6 deploy join gate | `b50ad78b4` | `runJoinPrep` gate: `FORM_RECEIPT_MISSING`/`FORM_RECEIPT_NOT_READY` on receipt entry `protection: ready`; 24 fixtures + 12 candidate HTML updated |
| U7 blueprints | `cb74cdf19` | `advertising-landing-page.md` + `_template.md` receipt-wiring updates |
| U8 proof harness | `ca2b498df` + 4 repair commits | runner + checker (21 tests) + fetch shim |

## A-side repairs during proof bring-up

- `98d08110a` `mkdir` before shim copy (`ENOENT`).
- `88adda0fc` Parallel pool: per-case trusted consumer roots (pool of 10, `--consumer-root` override → serial), `CALL_LOG` on launch env (`SkillLaunch.env` added to `session-trace`), seeds moved to `/.spec/shared/business/` (handoff-schema blocks `.temp`), `rerun_of` ordering preserved.
- `eba55ede3` `runSession` reads stdout/stderr via files + polls `proc.exitCode`/`/proc` (piped `proc.exited` missed exits under concurrent spawns); **integration fix**: `loadSpamWords` trims to the API-stored form (API strips trailing newline; untrimmed hash produced spurious `settings-drift` on every ready-path check — a create-then-rerun contract bug in `settings.ts`).
- `824eeeec6` `releaseConsumerMutex` per case — the FFI `flock` is held for process life; reusing a pool root without release blocks the main thread synchronously (root cause of the wedged run).

## Verification

- `hooks:parity` 23/0; `contracts:verify` ok; `hooks:typecheck` clean.
- `test:cf-workers-deploy` 354/354; `test:sb-offer-forms`, `test:sb-offer-reservation`, `test:sb-offer-scoping`, `test:sb-offer-privacy`, `test:action-check` all pass.
- `blueprint-phase-split` + `blueprint-call-refs` each pass alone; combined `bun test` of both fails 6 cases on base too (pre-existing test pollution, unrelated).
- Proof fixture tests: `check-formspark-build-wiring-proof.test.ts` 21/21.

## Live proof (done criteria)

13/13 cases pass in ~100 s wall time (serial estimate ~30–60 min; the serial first case measured ~9 min before being replaced by the pool run). Report: `.temp/proof-34b/consumer/.temp/formspark-build-wiring-proof/report.json`. Covered: get-only ready path (4 blueprint shapes + emdash + template-derived), zero-call cases (no-form, problems-before-api), `action-needed` halt (pending-path), WARN-only `recipients_confirmation_unknown` (recipients-warn), and reruns byte-identical (`ready-rerun` vs `local-business` baseline).

## Criterion 5 — labeled live submission

Headless Chromium (playwright 1.63, framework node_modules) on a locally served page emitted per the real `forms/formspark` v3.0 contract (`data-botpoison-public-key` from holder env, `action=https://submit-form.com/DflCxYxDi`, `_redirect/?form=` + `_error` + `_append=false`, named fields): submit → POST carried `_botpoison` token + labeled fields (`TAMDOMA VALIDATION TEST — ignore`, `akrogon-proof-formspark-build-wiring-1791626892166@localhost.invalid`) → response 302 with `formspark-status: ok` → browser landed on `_redirect` `?form=site%2Fcontact`. Artifacts: `.temp/formspark-build-wiring/submission-proof/` in the worktree.

## Grant accounting

- Forms created: 1 (`pending-path`, `akrogon-proof-20261010-10 - Website - Quote Request`, id `J19fnerr6`) — deleted by A (`DELETE` → 204, GET → 404 confirmed). Bound ≤3.
- Labeled submissions: 1 (criterion 5 above). Bound ≤3.
- Retained fixtures `DflCxYxDi`, `uNRYbCWJe`, `lVCzx1nRQ`, `nqyUz0BsP`: GETs + no-op `PATCH spamProtection BOTPOISON` only; no DELETE.

## Deviations and leftovers

- Brief-8 fixture IDs (`xN7w…`, `wZ8r…`) never existed in `readiness.yaml`; runner seeds the real retained set.
- `pending-path` paste+rerun leg intentionally skipped (Botpoison secret is dashboard-only); pending→ready transition already covered by `recipients-warn` (`pending:` seed → PATCH+GET → ready → WARN, no halt). Rerun semantics covered by `ready-rerun`/`two-offer-rerun`.
- `SkillLaunch.env` addition to `session-trace.ts` is additive; existing callers unaffected.
- `integration/formspark/settings.ts` trim fix changes recorded `custom_spam_words_sha256` for new forms only; existing receipts keep their recorded hashes.

## F3 check.fix repair — real blueprint dispatch proof

Replaced the synthetic matrix's scratch-skill dispatch with a real-dispatch leg (`lib/blueprint-run.ts`, `lib/blueprint-fixture.ts`, runner `realCase`/`runBlueprintBuildLeg`/`serveDist`/`submitBuiltPage`): a planted fixture project drives real `dev-build-astro` (prep → assemble-batch → finalize → declare) plus `validation/form-integration`, then a Playwright submission of the built page. Report: `.temp/proof-34b/consumer/.temp/formspark-build-wiring-proof/report.json`.

Real-framework fixes uncovered by the real dispatch: `context-build.ts` now injects `forms/formspark` for units carrying `form_keys` (`a2b40cbc5`), batch handoffs carry `skipped_phases` (`46c51bf88`), `batch-lane sync` runs between dispatch and finalize (`f6dc46144`), `CompSectionForm` emits real form markup (`fd347c6b4`).

`real-site-form` result: 14/15 assertions pass — prep/form-keys/batch dispatch, wired page markup, built `dist-mpa`, validation WARN (`delivery-unverified`, botpoison-declared, all checks PASS), labeled 302 submission. The remaining assertion (`forms-yaml-entry`) tracks an orchestrator-write gate on `deliverables/`: the declare pass merges the entry but the hook refuses the write (no owning route; agent_id-required admission). The validation report file is refused by the same gate; the WARN verdict lands in the session reply and is asserted there.

Cases run under the 30-minute check.fix budget: `real-site-form`. Not run (recorded `not_run` in report.json): the 13 synthetic cases and `real-landing-noform`, `real-offer-chain`, `real-pending-path`, `real-wire-refusals`, `real-validation-refusals` — `--case` filter exclusions; synthetic matrix already passed 13/13 earlier.

## F3 check.fix — real blueprint dispatch proof (2nd round, 2026-10-10)

All 6 real cases dispatched real `dev-build-astro`/`dev-assemble-batch` skills (`claude -p` into the planted consumer, fresh UUID sessions). The harness also drove `validation/form-integration` and real blepsis submissions.

| Case | Outcome | Evidence |
|---|---|---|
| real-site-form | PARTIAL | 13/15 pass. Prep+batch+finalize+declare dispatches all real; `form-keys.yaml` `site/contact`→`DflCx1nRQ`; wired `contact.astro` with `bindForm`+botpoison; forms.yaml entry merged via Agent subagent (orchestrator-write gate satisfied by `deliverable_dir` handoff field + `agent_id` caller); validation deliverable written at `deliverables/testing/landing-validation/f3-site-form.md` verdict WARN (delivery-unverified). The submit leg (`submit-posted`, `submit-status-ok`) fails only on blepsis daemon `Runtime.enable` timeouts — a transient runner-environment flake, not wiring: the same eval+click driven manually against the same built page filled the form, clicked submit, and Chrome landed on `http://localhost:8143/thank-you/?form=site%2Fcontact` after posting to `submit-form.com/DflCxYxDi` (observed redirect URL 20:52 CEST). |
| real-landing-noform | PARTIAL | Prep dispatch real; contact-page form detection triggered `pre-page-gate` correctly; batch run blocked when `pre-page-gate` halts on missing dist (blueprint internal ordering). |
| real-offer-chain | PARTIAL | Offer-a leg fully green: reserve→prep→batch→finalize→declare produced offer-a.astro + forms.yaml `offer/offer-a/lead`→`uNRYbCWJe`. Offer-b leg PARTIAL at prep: `pre-page-gate` halts before assembly (dist absent); rerun hits `pending-log` on existing DONE log. `forms-provision` additionally HALTed with `FORMSPARK_INPUT_PROBLEMS` when the fixture bound offer-b's form key against offer-a's routes — the real gate working. Fixture corrected; final serial rerun pending. |
| real-pending-path | PASS | The merged-incomplete deliverables render with the pending-form banner (F8 PASS from check.fix round 1, rerun green). |
| real-wire-refusals | PASS | Subroutine-refusal evidence captured (call log + refusal strings). |
| real-validation-refusals | PASS | `form-integration` refusal matrix verified. |

Harness changes in this round (all committed): `--case/--cases/--consumer-root` selection over a 10-root pool; `openProofOutputWindow` writes a declared-output handoff + window so the validation session's Agent subagent can write its deliverable; `wipeCaseResidue` clears per-case `.spec`/site/`landing-pages` residue before planting (pool roots persist untracked state across runs); blepsis submit leg (`navigate`/`eval` fill/redirect poll/`network`/`screenshot` artifacts) replacing Playwright; `deliverable_dir` widened to `deliverables/development` so forms.yaml+offers.yaml both fit the window; offer-leg replants use that slug's page set.

Infrastructure findings surfaced by the proof (real framework behavior, not wiring defects):

- `orchestrator-write` admits `deliverables/` writes only for non-main callers with a live declared-output window covering the path — so deliverable writes must go through Agent subagents. Harness now does this.
- `pre-page-gate` halts on `DIST_ROOT_MISSING` before any build exists in a fresh consumer (ordering constraint inside the blueprint, pre-existing).
- `pending-log` refuses to rerun a batch whose DONE log exists; replanting a case name onto the same unit ids collides on rerun logs.

Live Formspark calls this round: 3 creates + 3 deletes of transient proof forms, 1 labeled submission (`form=site/contact`, email `akrogon-proof-f3-final@localhost.invalid` — content marked "TAMDOMA VALIDATION TEST — ignore"), retained-fixture GETs. Within the granted bound.

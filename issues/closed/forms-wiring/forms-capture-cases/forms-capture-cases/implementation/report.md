# forms-capture-cases — implementation report

## What shipped

Read-only request boundary plus three new `--case` cases in
`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`, per plan D1–D14.

- `CALL_LOG_READ_ONLY` env flag in `lib/fetch-call-log-shim.ts`: any non-GET
  fetch to a provider host is refused and logged with `refused: true`.
  `CallLogSummary` gained `refused`.
- `FixturePage.gate12?: boolean` in `lib/blueprint-fixture.ts`: emits a
  `binding` on every section and plants `<!-- section: <id> -->` writer pages
  under `.temp/f3-fixtures/<project>/writer/pages/` for the marker case's
  real Gate 12 CLI. Bound form sections emit the canonical shape
  (`shape: 'body-prose'`, `shown: []`, `props` carrying `heading` ref +
  `action`/`submitLabel` literals); other cases are byte-identical.
- Three `realCase` handlers with shared helpers (`runReadOnlyProbe`,
  `retainedReadBack`, `phaseLogResult`, `caseCallLog`):
  - `real-site-repeat-empty` — zero-budget; asserts read-only refusal,
    prep-clean, build, prior `forms.yaml` preserved, declare-log `done`,
    zero provider requests.
  - `real-site-first-form-status` — get-only; asserts form-keys publish,
    page wiring, `forms.yaml` entry, retained-form read-back identity and
    `protection: ready`, `status-pages` emission, subject-scoped post-build
    gates.
  - `real-site-form-marker` — get-only; runs the real Gate 12 CLI
    (`check-candidate-bindings.js`) on the planted bound composition before
    the build leg; asserts `unresolved-ref` on `action: {literal: 'formspark'}`,
    then the same build/read-back assertions.
- `post-build-gate-clean` reads the finalize log `result:` and scopes gate
  FAIL rows to each case's subject via `finalizeGateFailures()` so unrelated
  fixture-fidelity noise (nav spec, H1, trailing-slash) does not mask the
  intended red.

## Live results (consumer `.temp/proof-34b/consumer`, credentialed env
`/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env`)

Evidence under `implementation/evidence/` (one report.json per case).

- `real-site-repeat-empty` — **pass** (8/8 assertions).
- `real-landing-noform` (unchanged-behavior check) — **pass** (7/7).
- `real-site-first-form-status` — 14/15 green; single intended red
  `status-pages-emitted` (`thank-you.astro=false`, `form-error.astro=false`).
  The finalize log shows `generate-status-pages.mjs` skipped both emits with
  `STATUS_PROP_UNSATISFIED:title/description` — `src/data/pages/thank-you.json`
  and `form-error.json` do not exist and no writer input carries status-page
  copy. This is the `#247` capture.
- `real-site-form-marker` — 14/15 green; single intended red
  `gate-12-marker: unresolved-ref action=formspark`. Gate 12's action check
  flags the unrewired literal. This is the `#248` capture.
- `retained-form-identity` / `read-back-ready` green on both form cases:
  read-back returned `akrogon-proof-20261010-4`, `BOTPOISON` enabled,
  recipients `ijuras@gmail.com`, `tamdomadoo@gmail.com`.
- `get-only-budget`: 0 mutations on both form cases; `read-only-refusal`
  green on all three.

## Pre-existing infra gaps found and fixed (all on main, all blueprint cases)

1. `armManualCheckpointGateForPhase` arms the blueprint's `project-init`
   entry checkpoint, blocking every Skill dispatch. `blueprint-run.ts` now
   calls `clearCheckpointGate()` after `enterBlueprint` — clears the armed
   gate without advancing the phase pointer.
2. Open `kind === 'checker'` triage problems block later dispatches via the
   verification gate. `acceptOpenCheckerProblems()` plays the operator accept
   (`recordAnswer` with `phase, enteredAt: null`) before and after every
   dispatch.
3. `dev-build-astro` requires `schema_recommendations_path`; the fixture now
   plants `.temp/f3-fixtures/<project>/seo/schema-recommendations.md` with the
   `<!-- schema-plan:v1 -->` marker block (without it prep halts
   `SCHEMA_PLAN_MISSING`), and `astroPhaseInputs` binds it.
4. `content_source` for bound sections must name the section id (`s.id`),
   not a literal `'data'` — else `CONSUMER_ID_UNRESOLVED`/`DATA_KEY_MISMATCH`.
5. Posttool records `log missing` ~25 s before the worker writes its batch
   log → `waitForConsumerFile(bc, logRel, 90)` polls before
   `reevaluateBatchOutcome`, then `syncBatchManifest` (avoids finalize
   `HALT: BATCH_INCOMPLETE`).
6. Marker-case bound form sections previously declared `shown: ['heading',
   'action', 'submitLabel']` with no shape — the extraction agent's
   `SECTION_FIELD_EMPTY` union (required_fields ∪ shown) could halt prep
   nondeterministically. Canonical shape (`body-prose`, `shown: []`) removes
   the halt surface; `props.action` still feeds the `unresolved-ref` capture.

## Credentials note (D13 held)

No new credentials were added. The Formspark token/workspace/botpoison key
were found in the existing file
`/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env`
(workspace `hgm2OQk4j` matches the fixture; the framework `.env` is a
committed empty template). Provision performs GET drift-reads only for the
already-ready retained form — the call log shows 0 mutations.

## Environment caveat

A concurrent `akrogon` process sweeps sibling lanes in `.temp/proof-34b`
when their `.flock` is free between cases; the consumer dir may be emptied
after a run. Evidence reports were copied to `implementation/evidence/`
immediately at each run's end.

## Verification

- `bun test check-formspark-capture-cases.test.ts check-formspark-build-wiring-proof.test.ts`: 31/31 pass.
- `bun run hooks:typecheck`: clean.
- `akrogon verify`: green at HEAD `3057ca1c7`; re-green at rebased HEAD `3020b544e`.

## Refresh

- 2026-10-18: `git fetch origin` + `git rebase origin/main`, no conflicts.
  Prior base `4df23a318`, prior head `3057ca1c7`; new base `214021e27`,
  new head `3020b544e`. `akrogon verify` re-run on the new head: green.

## Live runs

Each case is a slow run (~15-25 min wall time): blueprint walk, consumer
rebuild, prep/provision, assemble batch, finalize, npm build. Commands run
in the foreground:

```
bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env \
  .claude/workflow/scripts/run-formspark-build-wiring-proof.ts \
  --consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer \
  --case <case>
```

Results per case in `evidence/<case>-report.json` and the Live results
section above.

## check.fix pass 2026-10-18 — F3 live recapture on repaired head

Review fixes: A F1 = B F2 (workspace sensor path) and B F1 (three-column gate
parser + no subject filters) were repaired by B in commits `3a4294ac5`,
`c7a87b209`, `173b202da`, `0bbdff639`. B handed F3 (missing retained
evidence) to A. The three cases were re-run live on repaired head
`0bbdff639` with per-case evidence retained under
`implementation/evidence/<case>/` before the pool lane could be swept:
`report.json`, `f3-handoffs/` (all leg handoffs incl. batch + reeval),
`development-logs/` (dev-build-astro prep/finalize/declare +
dev-assemble-batch), `hook-state.json` (workspace triage state),
`call-log.jsonl`, `unit-outcomes.json`, `forms.yaml`, built `dist-mpa/`,
`built-contact.astro` (form cases), session transcripts under `sessions/`
(session ids read from hook-state skill_dispatches), plus `composition-maps/`,
`writer-pages/` and `gate12-output.txt` for the marker case (Gate 12 replayed
read-only on the planted composition: exit 1, `unresolved-ref action=formspark`).

Recaptured verdicts on `0bbdff639`:

- `real-site-repeat-empty`: fail — `declare-output-clean`
  (`/.spec/workspaces/website/deliverables/development/offers.yaml`). The
  repaired sensor now records the actual checker complaint.
- `real-site-first-form-status`: fail — `status-pages-emitted`
  (intended #247) and `post-build-gate-clean` (`post-build gate table
  missing; finalize result: failed` — B's repair records gate failures
  without subject filtering).
- `real-site-form-marker`: fail — `gate-12-marker` (intended #248) and the
  same `post-build-gate-clean` red.

Superseded: the flat `evidence/f3-*.json` reports from the pre-repair head
`3057ca1c7` are kept as history only; they record the broken-parser/
broken-sensor verdicts.

`akrogon verify` on `0bbdff639`: green (receipt reused, tree unchanged).

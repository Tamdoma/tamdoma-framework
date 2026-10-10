# Brief 8 — U8: proof harness (runner + checker + seeds)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/formspark-build-wiring-u8`
Plan: `plan.md` D11 — leaf at `issues/open/formspark-api/formspark-build-wiring/plan.md`. Requires all earlier units landed (contracts they assert: `prep/forms-provision` docs, `form-keys-v1`, `forms_source_ref` receipt path, `?form=encodeURIComponent(form_key)`).

## 1. Goal

Build the verification harness A will run for the live done-criteria: a proof-runner script that materializes the acceptance consumer, plants seeded fixtures (business intents, composition maps, receipt, scratch skill), launches real `claude -p` skill dispatches of `dev-build-astro` with `subroutines: ["prep/forms-provision"]` per blueprint path, records a fetch call-log via `bun --preload` shim, and asserts outcomes; plus a `check-*.test.ts` exercising the assertion helpers on fixture data with no network.

## 2. Acceptance criteria

1. `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`, modeled on `run-offer-reservation-proof.ts` (same imports: `createAcceptanceConsumer`, `launchSkillSession`; same report.json convention):
   - `createAcceptanceConsumer()` consumer root is a NEW dedicated dir (check the default `CONSUMER_ROOT` in `context-acceptance-consumer.ts` — if shared with other proofs, accept `--consumer-root` flag or pick a leaf-specific sibling path like `.temp/formspark-build-wiring-proof/consumer`; the trust rule means the operator must have approved it once — document the required operator action in a comment).
   - Seeds per case: `.spec/shared/business/goals/conversion.md` + `campaigns/brief.md` + `business/info.md` with complete form intents (name/where/what/recipients); `composition_maps_path` dir with a minimal composition JSON marking one Formspark form on the seeded route; `unit-specs/` anchor; receipt `.spec/shared/business/integrations/formspark.yaml` with `ready` entries for the retained fixture keys (`site/contact`→`xN7wB0yVqLmKpJdT2sRfAeZu`, `offer/offer-b/lead`→`wZ8rQ3vN1xYjKmT5bFhL4pG9`, per readiness.yaml).
   - Scratch skill `test-formspark-prep-run` (same scratch-skill pattern as the sibling proof: `context: fork`, one route) whose subroutine instructs the worker to run `subroutines/prep/forms-provision.md` for the supplied handoff inputs — the SKILL.md is planted under the consumer's `.claude/skills/`, never in the framework tree.
   - Handoff JSON shape: `mode: 'direct'`, `skill: 'test-formspark-prep-run'`, `inputs` carrying `composition_maps_path`, `business_data_path`, `output_path`, `workspace`, optional `offer_slug` — plus `subroutines: ["prep/forms-provision"]` only if the dispatch path requires it; otherwise the scratch route's single step. (Read `run-offer-reservation-proof.ts` + `validate-handoff-schema` for the real dispatch contract — do not invent fields.)
   - Fetch call-log: `scripts/lib/fetch-call-log-shim.ts` (new) — wraps `globalThis.fetch`, appends `{method, url-path}` JSONL to `$CALL_LOG`; the runner launches provision-touching subprocesses via `bun --preload <shim> -e` wrappers ONLY where the proof asserts call counts (the scratch worker's `bun run integration ...` inherits the preload when the session env carries `BUN_OPTIONS`; check whether `launchSkillSession` env can carry `BUN_OPTIONS` — if not, the shim wraps the whole `claude -p` spawn: preload propagates to bun children via env `BUN_OPTIONS` — implement whichever mechanism actually propagates and assert it in the checker test on a fixture).
   - Env: runner is invoked as `bun --env-file=<holder>/.env run-formspark-build-wiring-proof.ts` by A; it passes `consumer.env` (ambient) to sessions — never reads or prints values.
   - Cases (each its own launch): `local-business`, `national-brand`, `ecommerce`, `landing-unbound`, `landing-offer` (offer_slug bound, site+offer receipt seeds), `landing-offer-emdash` (same seeds — asserts identical behavior; the emdash variant only differs downstream), `template-derived`, `no-form-control` (composition maps without forms → assert DONE + zero call-log lines + no form-keys.yaml), `ready-rerun` (rerun one case → call log shows zero POST/PATCH), `pending-path` (receipt missing a fresh key → assert `action-needed`/halt output + ≤1 POST in call log; SKIP the operator paste + DELETE steps — A runs those manually), `problems-before-api` (malformed key + missing recipients seed → assert input-problems halt + zero call-log lines), `two-offer-rerun` (second offer_slug dispatch → GET-only log), `recipients-warn` (assert WARN logging, no halt).
   - Report: `<consumer>/.temp/formspark-build-wiring-proof/report.json` with per-case `{case, dispatch, call_log, form_keys, verdict}` + overall pass; script exits 1 on failure.
2. `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`: bun:test unit coverage of the exported assertion helpers (form-keys yaml verify, call-log classification GET-only/zero/POST-count, problems-before-api output parse, report assembly) on fixture strings — no network, no consumer.
3. `bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` passes; script typechecks via `bun --check` or `bunx tsc --noEmit` equivalent used by sibling scripts.

## 3. Read-first

- `.claude/workflow/scripts/run-offer-reservation-proof.ts` (whole file — copy the pattern)
- `.claude/workflow/scripts/check-offer-reservation-proof.test.ts` (checker pattern)
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (consumer root, env, trust error)
- `.claude/workflow/scripts/lib/session-trace.ts` (SkillLaunch, env options)
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md` (landed — the dispatch target)
- `integrations/formspark/{input.ts,commands/provision.ts,receipt.ts}` (input/receipt shapes for seeds)
- `issues/open/formspark-api/formspark-build-wiring/readiness.yaml` (retained fixture form_ids, env input names)
- `.claude/workflow/leafs/context-acceptance/global/blueprints/fixture-extension-proof.md` (minimal blueprint precedent for template-derived case)
- `ponytail.md` (skill folder)

## 4. Change list and interfaces

Owns:
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (new)
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` (new)
- `.claude/workflow/scripts/lib/fetch-call-log-shim.ts` (new, only if the preload mechanism needs a file — inline in the runner is acceptable if it stays small)

Interface: exports for the checker — `verifyFormKeys`, `classifyCallLog`, `parseProvisionHalt`, `buildReport` (names may differ; the checker exercises whatever the runner exports).

## 5. Do-not

- Do not commit seeds/SKILL.md into the framework tree — everything consumer-materialized.
- Do not run live sessions or the Formspark API yourself — A runs the proof; build the harness + its self-checks only.
- Do not read/print `.env` or env values anywhere.
- Do not touch `run-offer-reservation-proof.ts`, consumer libs' behavior, or blueprint/skill files.
- Mismatch rule: if `BUN_OPTIONS`/preload does not propagate fetch wrapping to the session's bun children, fall back to asserting provision's own run artifact `{outcomes}` JSONL under `.temp/integrations/formspark/` for mutation evidence (it records POST/PATCH/GET per `provision-run.ts`) and return the fallback choice in the report — do not leave the call-log silently broken.

## 6. Ordered steps

1. Read read-first files; confirm consumer-root + session-env mechanics and provision artifact shape.
2. Write `fetch-call-log-shim.ts` (if needed) then `run-formspark-build-wiring-proof.ts`.
3. Write `check-formspark-build-wiring-proof.test.ts` fixture assertions.
4. Run commands; fix until green.

Advisory size: 2-3 files, under 60 turns (runner is the heaviest file).

## 7. Commands

```bash
export AKROGON_BASE=26320418e678da3a4aef35bd15cb6c600ca84d1d
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:parity && bun run contracts:verify
bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts
bun .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --help 2>&1 | head -20 || true
```

## 8. Done-when

Checker test green; runner script parses/loads without executing live work (its main() is guarded); no live calls attempted by the worker.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

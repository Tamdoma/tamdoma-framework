# Brief 5 — live offer-reservation proof pair (plan D7, done-criterion 5)

## 1. Goal

Create a run/check pair proving done-criterion 5: one real model run of the reconciled `prep/offer-reservation` subroutine, inside the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, via `launchSkillSession` with `skipPermissions: false`, child on `claude-sonnet-5-5`, writes the reservation through `scripts/reserve-offer.ts`.

## 2. Acceptance criteria

1. `.claude/workflow/scripts/run-offer-reservation-proof.ts`:
   - calls `createAcceptanceConsumer` from `./lib/context-acceptance-consumer` (rebuilds `.temp/proof-34b/consumer` from this worktree's HEAD — throws `DirtyWorktreeError` if the lane is dirty, `ConsumerTrustError` with the operator action if untrusted);
   - plants a fixture under the consumer: a scratch offer fixture at `.temp/offer-reservation-proof/` holding a minimal Astro project root (`src/pages/` present), the intake artifact file `/.spec/shared/business/integrations/offers/offer-proof/form-access-key.txt` (any innocuous content — the script records the path, never reads secrets), and the workspace state needed for the handoff (`.spec/workspaces/landing-pages/orchestrator/state.md` with `mode: blueprint` is NOT needed — use `mode: 'direct'` + `route: 'offer-data-extraction-prep'` so no blueprint state is required);
   - materializes one scratch skill `test-offer-reservation-run` under `<consumer>/.claude/skills/test-offer-reservation-run/` (copy the `test-context-probe` fixture shape at `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe/` — `context: fork`, `model: claude-sonnet-5-5`, `allowed-tools: [Read, Write, Bash]`, `argument-kind: handoff`, no injector lines needed if you skip `inject-context.ts`; the simplest legal body is "read the handoff at $ARGUMENTS, then read and execute the subroutine file `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` exactly as written, then write a run log at outputs.log_path"). Decide the minimal legal scratch skill from the real fixture, not this sketch.
   - writes the fixture handoff JSON (handoff-v1, `skill: 'test-offer-reservation-run'`, `mode: 'direct'`, `route: 'offer-reservation-run'` or whatever the scratch skill's single route is, `inputs` = `workspace: 'landing-pages'`, `offer_slug: 'offer-proof'`, `output_path` → the fixture project root, `form_intake_path` → the planted intake file, `variants: ['a','b']`, `verified_inputs` listing every input key, `outputs.log_path` under `.temp/`);
   - calls `launchSkillSession({consumer, prompt, model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false})` with a `skillPrompt`-style prompt (`Invoke the Skill tool with skill "test-offer-reservation-run" and args "<handoff-path>". Then stop.` — copy the shape from `run-context-acceptance.ts:1040`);
   - then asserts the consumer file `.spec/workspaces/landing-pages/deliverables/development/offers.yaml` exists and parses (js-yaml) with `$schema: offers-v1` and an `offers[]` entry whose `slug` is `offer-proof`, `forms_key_env` is `FORM_ACCESS_KEY_OFFER_PROOF`, `forms_source_ref` is the intake path, and `routes` contains `/offer-proof`, `/offer-proof/v/a`, `/offer-proof/v/b`, `/offer-proof/disclaimer`, `/offer-proof/thank-you`;
   - writes a proof report to `<consumer>/.temp/offer-reservation-proof/report.json` (or `report.md`) recording: model, UTC date, the launch argv (`record.argv`), session_id, dispatches, and the parsed offers.yaml entry — the leaf's criterion-5 evidence;
   - prints a final `PROOF: pass` / failure line and exits nonzero on any assertion failure.
2. `.claude/workflow/scripts/check-offer-reservation-proof.test.ts` — a bun:test file exercising the pure/checkable part without a live run, following `check-context-acceptance.test.ts`'s recorded-evidence shape: e.g. a `verifyOffersYaml(text, expected)`-style exported function in the run script (or a sibling module) that the test feeds a fixture `offers-v1` document — assert pass on the expected entry, fail on missing slug, missing variant route, wrong `forms_key_env`. Smallest set that catches the assertion's failure modes.
3. The consumer's `.temp/` and `.spec/` content are scratch — nothing writes outside `<consumer>/.temp/offer-reservation-proof/`, the fixture project dir, and the offers.yaml target.
4. `bun test ./.claude/workflow/scripts/check-offer-reservation-proof.test.ts` passes; `bun run contracts:verify` exits 0.
5. Do NOT run the live proof itself — A runs it after the lane commits (it requires committed HEAD).

## 3. Read-first list

- `.claude/workflow/scripts/lib/session-trace.ts` — `SkillLaunch`, `launchSkillSession`, `buildArgv` (skipPermissions:false → `--allowedTools Skill`)
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `CONSUMER_ROOT`, `checkConsumerTrust`, `DirtyWorktreeError`
- `.claude/workflow/scripts/run-context-acceptance.ts` — `skillPrompt` (:1040), `launchCase` (:1057), `PROBE_PIN` (:52), `directHandoff`/`writeHandoffFile` helpers
- `.claude/workflow/scripts/check-context-acceptance.test.ts` — recorded-evidence test shape
- `.claude/hooks/tests/fixtures/context-acceptance/test-context-probe/` — scratch skill fixture shape (SKILL.md + subroutines/scratch/pad.md)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — the reconciled text the child will execute (note its exact script invocation and flag names)
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` — `parseArgs` (:163-179), output JSON shape
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

- Owns: `.claude/workflow/scripts/run-offer-reservation-proof.ts`, `.claude/workflow/scripts/check-offer-reservation-proof.test.ts`, and optionally the scratch-skill fixture dir under `.claude/hooks/tests/fixtures/` if you choose to ship it as a committed fixture rather than generate it inline (prefer generating inline in the run script — fewest files; the probe fixture precedent exists because two drivers share it, you have one driver).
- Consumed interfaces (unchanged): `createAcceptanceConsumer(options?)`, `launchSkillSession(SkillLaunch)`, `reserveOffer`'s output file shape (`$schema: offers-v1`, `offers[]`).

## 5. Do-not

- Do not write to `.env` or read credential values — the intake file is a fixture with placeholder content. Reason: secrets rule. Exception: none.
- Do not modify `lib/session-trace.ts`, `lib/context-acceptance-consumer.ts`, or dev-build-astro files. Reason: existing interfaces suffice. Exception: a mismatch report to A.
- Do not use `--dangerously-skip-permissions` or `skipPermissions: true`. Reason: criterion 5 pins `skipPermissions: false`. Exception: none.
- Do not run the live session yourself (`claude -p` costs money and needs committed HEAD). Reason: criterion 5 requires the consumer rebuilt from the leaf commit; only A runs it after landing. Exception: the unit test file, which must not spawn `claude` at all.
- Do not widen the proof to run other route entries. Reason: criterion 5 scopes to the reservation subroutine only. Exception: a revised brief.
- Return a mismatch with evidence if `createAcceptanceConsumer` or `launchSkillSession` signatures differ from read-first claims. Exception: a revised brief.

Reasons and exceptions restated: secrets untouched, existing libs unchanged, skipPermissions:false and leaf-commit consumer are pinned by the criterion, no live run in this unit; deviations need a revised brief.

## 6. Ordered steps

1. Read the read-first files.
2. Write `run-offer-reservation-proof.ts` (structure: `buildConsumer` → `plantFixture` → `writeHandoff` → `launchSkillSession` → `verifyOffersYaml` → write report).
3. Write `check-offer-reservation-proof.test.ts` covering `verifyOffersYaml`'s pass/fail cases.
4. Run `bun test ./.claude/workflow/scripts/check-offer-reservation-proof.test.ts` and the Commands section.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```bash
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
```

Plus: `bun test ./.claude/workflow/scripts/check-offer-reservation-proof.test.ts`

## 8. Done-when, evidence and report

Done when the run script + unit test exist, the unit test passes, and contracts:verify is clean. Commit your files on this worktree's HEAD (`Test-Change:` trailer only if `src/test-files.ts` matches your new test file — check the rule and state your verdict either way). Report commit SHA and any assumptions A must double-check before the live run (especially the scratch skill's legality and whether the consumer's settings permit `Bash(bun ...)` inside a forked skill — check `.claude/settings.json` in the archived consumer content and report what the child needs).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

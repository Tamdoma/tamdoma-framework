# Review A: persona-text-bounds

- Base: `d29a596f02b5491dbddb44f5c8ad2da3cdf93b15`
- Reviewed head: `6a5ef1b808307b624acb0acd009dd5cbd053391a`
- Verify receipt: `akrogon verify` (cheap) green on `4508f24c6`; head since is a trailer-only commit.

## Fix

- **F1 — Planned proof commands for criteria 2 and 4 do not reproduce: tests 2 and 3 of `persona-bounds.test.ts` silently depend on the fixture site built inside test 1.**
  - Realistic source: `plan.md`'s criterion table and `report.md`'s proof commands name `bun test ./.claude/skills/dev-render-satellite/test/persona-bounds.test.ts -t "short tone_of_voice"` and `-t "one maxLength restored"` as the per-criterion proofs and rerun triggers.
  - Consequence today: run standalone, both commands exit 1 without exercising the named boundary. Criterion 2's command fails `ENOENT` on `01-persona/persona.json` because `buildFixtureSites` lives only inside test 1 (`check review-short-only: 1`, `implementation/check-review-short-only-1792344639798-900259.log`). Criterion 4's command fails on the wrong observation: `INPUT_MISSING` for `03-ia/sitemap.json` instead of `PERSONA_SCHEMA_DRIFT`, so a real regression in the restored-cap path would be masked (`check review-break-only: 1`, `implementation/check-review-break-only-1792344702865-974137.log`). The full-file run stays green only because bun runs tests in file order over the shared `RUN_ROOT`.
  - Gap hit: verification material — the recorded rerun trigger for two done-criteria does not rerun. Correct repair: hoist `buildFixtureSites`/`linkOrSandboxClaude` into `beforeAll` (or equivalent per-test setup) so each case stands alone, or update the named commands to the whole file.

## Nits

- **N1 — `LongPersona.personaFile` is dead.** The interface's second field is never read; `siteRoot` is always in scope. Cosmetic.
- **N2 — `render()` can return `stderr: undefined` if the spawn itself errors** (`proc.error`), crashing `.toContain` callers; today's runs always spawn. Deferred: evidence would be a real spawn failure path exercised.
- **N3 — `renderRequestFile` leaves `.render-request.json` in the fixture site** between tests; subsequent writes overwrite it and the run root is thrown away. No consequence today.
- **N4 — `mkdtempSync` break-dir and `RUN_ROOT` are never removed.** Same pattern as neighboring tests (`fixture-network-runs`, `frozen-tight-list`); tmp dirs accumulate only.

## What I checked

- Diff against base: schema edit is exactly the two `maxLength` removals (D1); `RENDERER_VERSION`/`modules.json`/`favicon-e2e` pin all move to 1.8.4 (D2, D3); frozen `renderers/1.8.4/` carries the uncapped `persona.schema.json` (verified by reading its asset copy) plus generated `closure.json`/`runtimes.json`.
- `record-expectations.ts` green run covers all closures 1.0.0–1.8.3, source-drift on 1.8.4, and both scenarios — criterion 3.
- Deliberate-break proof is real: copied bundle, mutated frozen schema, stamp invalidated, `PERSONA_SCHEMA_DRIFT` observed — criterion 4.
- `Test-Change` trailers on all touched test paths, including the trailer-only commit for the generated fixture.
- Docs: no `AREA.md` in the diff; `arch-define-entity/SKILL.md` and `dev-render-satellite/SKILL.md` document no length bounds — no documented behavior changed.

## Verdict

`fix` — F1.

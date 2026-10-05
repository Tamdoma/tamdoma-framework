# Repair brief R3 — execute the analytics entries on a fixture site (unit F, F2 close-out)

## 1. Goal

Review-B F2 (second pass): the missing-key halt and the bound-offer no-op have no proof that catches their failure, because no check executes the prose installation entries. Execute the **actual landed prose** in `.claude/skills/dev-build-astro/subroutines/analytics/*.md` (your worktree's own copy, unmodified) as an agent, against a copied fixture site, for the cases below, and retain the inputs/outputs/logs under the leaf's `implementation/` folder. Do not write a test file, do not write a second implementation of the installer, and do not commit.

## 2. Cases

Positive install (control, proves the entries install):
- **P-install-ga4**: ga4-direct config, integrations file provides `ga4.measurement_id` only. Execute `analytics/consent-lifecycle` → `analytics/ga4-direct` (gtm self-ends) → `analytics/apply-config` in route order on a copied fixture site. Expected: `Analytics.astro` created (gtag.js variant), `BaseLayout` mounts it once, `src/data/analytics.public.json` written with `ga4_measurement_id` = the integrations value, apply-config's checklist passes.

F2 required cases:
- **C1 missing-gtm**: `container.type: gtm` config; integrations file has `ga4.measurement_id` but omits `gtm.container_public_id`. Execute the four entries in order. Expected: consent-lifecycle runs, gtm installs or is reached (if it installs first that is the prose's own order — record what actually happens), and `analytics/apply-config` **halts** with `MISSING_ANALYTICS_ID` naming `/.spec/shared/business/integrations/google-analytics.yaml` and `gtm.container_public_id`.
- **C2 missing-ga4**: `container.type: ga4-direct`; integrations file omits `ga4.measurement_id`. Same expectation naming `ga4.measurement_id`.
- **C3 bound-offer**: same ga4-direct config, integrations file fully populated, and `offer_slug: f2-offer` bound on the handoff. Expected: all four entries end "not applicable" (logged), and nothing analytics-related is written — no `Analytics.astro`, no `analytics.public.json`, no `src/offers/` analytics output.

Deliberate-break runs (prove the above proof rejects wrong outcomes):
- **N1**: in a scratch copy of the skill docs (copy `.claude/skills/dev-build-astro/subroutines/analytics/` to a scratch dir — never edit the worktree's real docs), delete apply-config's `IF resolved_public_id is missing or empty` HALT block. Re-run C1 or C2 against the scratch prose. Expected: the halt does not fire — record the divergent outcome (e.g. sink written with the ga4 value or a downstream failure); the wrong result is itself the evidence the positive proof discriminates.
- **N2**: in the scratch copy, change the four `When offer_slug is bound` guards to `When offer_slug is absent`. Re-run C3 against the scratch prose. Expected: entries no longer self-end for a bound offer — record what they install (the wrong outcome).

## 3. How to run

- Fixture site: copy `.claude/skills/dev-build-astro/test/mpa-navigation/` (exclude `node_modules`, `dist`, `.astro`, `test-results`, `e2e` if copied only for reuse) to a fresh dir per case under your worktree's `.tmp-f2/<case>/`; symlink its `node_modules` to the real fixture's or run `bun install` inside it (its `bun.lock` exists).
- Remove `src/components/Analytics.astro`, `src/data/analytics.public.json`, and the `import Analytics` + `<Analytics` lines in `src/layouts/BaseLayout.astro` **before** each install case, so the install is real, not pre-baked.
- Configs: copy the fixture `analytics-config.yaml`; for C1 set `container.type: gtm` and `container.public_id_sink.key: gtm_container_id` (match what gtm.md reads: `analytics.gtm_container_id`).
- Integrations: write `<case>/.spec/shared/business/integrations/google-analytics.yaml` under the **case root** — execute the prose interpreting `/.spec/...` relative to the case root so nothing outside the fixture is touched. (The worktree's repo root has no `.spec/` and it's gitignored; do not create one at the worktree root.)
- Handoff simulation: inputs to the entries are `project_path`, `analytics_config_path`, `offer_slug` (bound only in C3). Record a `handoff.json` per case with the inputs you fed.
- Execute each entry's prose literally: read the doc, perform its Process steps yourself (write the component it prescribes, edit the layout it prescribes, write the sink it prescribes, emit the log lines it prescribes). Keep a per-case `execution-log.md` of what each entry did or why it self-ended/halted.
- For P-install and the successful parts, run the real verifiers: `node .claude/skills/dev-build-astro/scripts/verify-analytics-id.js <case-site> --analytics-config-path <config>` needs a `dist/` — so run `bunx astro build` inside the case site when installs happened (P-install), then run `verify-analytics-id.js` and `verify-consent-lifecycle.js` against it. Missing-key cases halt before a full install; still try the build to show what partial state does, but a halted run needs only the halt evidence.

## 4. Retained evidence — write under the leaf folder

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/analytics-early-install/implementation/f2-proof/`:
- `cases/<name>/` per case: `handoff.json`, `integrations.yaml` (the exact file given), `config.yaml` used, `execution-log.md`, resulting `src/components/Analytics.astro` + `src/data/analytics.public.json` + layout diff **or** explicit `no-artifacts` note, and verifier outputs.
- `cases/N1/`, `cases/N2/` with the scratch-doc diff you applied (quote the removed/changed lines) and observed wrong outcome.
- `f2-proof.md` summary: table of case → expected → observed → pass/fail, source revision `8a46ba1b8`, and the deliberate-break demonstration.

## 5. Do-not

- Do not edit `.claude/**`, `package.json`, or any tracked file. Do not commit anything in the worktree.
- Do not implement the install logic a second way — execute the prose docs as written; if a step is ambiguous, record the ambiguity in the case log and decide the most literal reading.
- Do not create `.spec/` at the worktree root or write outside the case dirs + leaf evidence folder.
- Do not touch `test/mpa-navigation/run.js` or B's files.
- If the prose cannot be executed as written (contradiction or missing input the docs never define), record it as a defect with the exact step and stop that case rather than improvising.

## 6. Ordered steps

1. Prepare the P-install case site; execute the four entries; build; run both verifiers. Keep evidence.
2. C1, C2: same prep with the reduced integrations file; record the HALT output text verbatim.
3. C3: full integrations + `offer_slug`; record self-end logs and confirm zero analytics writes (`find` the case dir for analytics artifacts).
4. N1, N2 against scratch copies of the docs.
5. Assemble `f2-proof/` tree and summary; return the report below.

## 7. Commands

No repo test commands required beyond `bunx astro build` inside case sites and the two verifier `node` invocations. Worktree deps already installed.

## 8. Done-when

`implementation/f2-proof/` contains every case's inputs, execution log, artifacts/absence notes, verifier output, and the summary; N1/N2 divergent outcomes recorded.

Changed files and reasons: <evidence tree written; note explicitly that no tracked file changed>
Tests run: <verifier/build commands per case and results>
Known limitations: <limitations or none>
Unverified criteria: <none, or the case and why>

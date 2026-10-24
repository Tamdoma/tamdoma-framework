# Plan: declined-guide-publish

## Decisions

- D1: In `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`, section `## Loading gtm-container-import.json`, add one final numbered step after step 6 and before the offer-specific bullets: check that the container's public ID shown in Tag Manager equals `{analytics_public_id_value}` (the `gtm_container_id` saved in `src/data/analytics.public.json`); on a mismatch, stop and do not publish; otherwise publish the imported workspace changes (Submit → Publish). The step keeps the literal `{analytics_public_id_value}` placeholder; the writer already resolves it (design: `write-deliverables.md` Step 6, unchanged).
- D2: The `Target container:` line names `{analytics_public_id_value}` instead of `{container_id}`.
- D3: New assertions live inside the existing `assertImplementationGuideOfferGate` in `.claude/hooks/tests/analytics-config-contracts.test.ts`, which already slices the section with `readText`. No new helper, no new file.
- D4: Proof command is `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`. The brief's unprefixed `bun test .claude/...` form is a name filter that matches zero files under `.claude/` (bun requires `./` for hidden-dir paths; recorded red run below shows "0 tests"). The `./` form runs the identical file and every case, and a deliberate template break still fails it. Same tests, same cases, deliberate break still red.

## Read-first

- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2` — the section under edit.
- `.claude/hooks/tests/analytics-config-contracts.test.ts` — `assertImplementationGuideOfferGate` (the assertion home) and `run()` call site.
- `issues/open/declined-guide-publish/declined-guide-publish/brief.md` and `design.md` — locked scope and exclusions.
- `.claude/skills/arch-create-analytics-config/subroutines/apply/declined-import.md` — confirms it does not rewrite the guide (excluded).
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` — confirms `{analytics_public_id_value}` is a resolved placeholder (excluded).
- `learnings/history/2026-10-03-bun-hidden-test-path.md` — why the proof command needs `./`.

## Needed interfaces

None new. `readText` + `expect` + the existing section slice in `assertImplementationGuideOfferGate`.

## Checklist (waves)

Single unit, serial-solo (every wave holds exactly one unit → A implements directly, no workers).

- W1 / U1: Edit section `## Loading gtm-container-import.json` only, in `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`: change `Target container:` to `{analytics_public_id_value}` and append the final numbered publish/check step after step 6, before the offer bullets. Owns: `implementation-guide.md.j2`. Shared test resource: none. Prerequisite: the extended contract test already committed on this branch (done at plan.synthesis).

## Done-criteria → proof

All three criteria are proven by one command at the template-text boundary, file `implementation-guide.md.j2`, section between `## Loading gtm-container-import.json` and `## Consent Mode Setup`.

- C1 (final numbered step checks public ID, stops on mismatch, else publishes): before — step 6 `Review the preview before confirming.` is the last numbered step, so no publish ever happens for declined clients; after — final numbered step requires the public-ID check and Submit → Publish, stopping on mismatch. Catches: imported workspace never published, tags never fire (Tamdoma/tamdoma-framework#296). Asserts on properties (a final numbered line, `{analytics_public_id_value}` present, publish + stop-on-mismatch required, not offer-scoped), never exact prose.
- C2 (`Target container:` names `{analytics_public_id_value}`, not `{container_id}`): before — the line shows `{container_id}` (numeric API ID), so the operator could publish into the wrong container and the new check would compare against the wrong ID; after — the line shows the sink public ID. Catches: publish against a mismatched container ID.
- C3 (offer-specific lines keep meaning): existing assertions already pin the export-first, no-Deleted-rows, preview-screenshot and after-export-with-publish lines; they run in the same command and stay green.

Proof command (both): `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` — one direct invocation of the repo's configured `bun:test` toolkit, existing at AKROGON_BASE. Size: seconds. Rerun trigger: any edit to `implementation-guide.md.j2` or `analytics-config-contracts.test.ts`. No recorded-output rule applies: no criterion claims model behavior (design Q2).

## Docs affected

No agent or human doc is affected: no file under the skill quotes `## Loading gtm-container-import.json` or `Target container:` (grep confirmed), and `declined-import.md`, `offer-import.md`, `write-deliverables.md` are excluded by the design.

## Recorded evidence

Red run on the base template (this pass): `check guide-publish-red: 1 implementation/check-guide-publish-red-1792450249622-3429870.log` — fails at `Target container line must name {analytics_public_id_value}` (C2); C1's final-step assertions fail in the same command once C2 passes. Earlier runs `check-guide-publish-red-1792450240549-3420853.log` (unprefixed path, zero tests) and `check-guide-publish-red-1792450244394-3426457.log` (missing node_modules) are superseded; `bun install --frozen-lockfile --backend=copyfile` was run under the install lock.

## Preserved limitation

The delivered model-written guide is not proven; scope is the template text only (design guide-publish-step Q2, standing dissent B R3/R4). Writer fidelity is shared by every template line and unchanged by this leaf.

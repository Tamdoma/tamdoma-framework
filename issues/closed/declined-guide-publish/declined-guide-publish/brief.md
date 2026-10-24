# Brief: declined-guide-publish

## What

In `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`, section `## Loading gtm-container-import.json`:

- add numbered step 7 after step 6 and outside the offer-specific bullets: check that the container's public ID shown in Tag Manager equals `{analytics_public_id_value}` (the `gtm_container_id` saved in `src/data/analytics.public.json`); on a mismatch, stop and do not publish; otherwise publish the imported workspace changes (Submit → Publish);
- change the `Target container:` line from `{container_id}` to `{analytics_public_id_value}`.

Extend the template contract test so a regression of either change fails.

## Why

Imported GTM workspace changes stay inactive until published. A client who follows the declined guide exactly ends at "Review the preview before confirming", so tags never fire on any declined-branch site, and a wrong target container is never caught because the declined branch makes no Google call. Source: Tamdoma/tamdoma-framework#296.

## Done-criteria

1. The guide template's `## Loading gtm-container-import.json` section, read for a client with no offer slug, ends its numbered steps with a step that publishes the imported workspace only after checking the container's public ID against `{analytics_public_id_value}`, and that says to stop without publishing on a mismatch. (A,B)
2. The same section's `Target container:` line names `{analytics_public_id_value}` and no longer `{container_id}`. (A,B)
3. The section's offer-specific lines (export-first, no Deleted rows, preview screenshot, after-export with publish) keep their current meaning. (A,B)

## Proof

The leaf's own contract test reads the template section; it fails on the base template for criteria 1 and 2 and passes after the change, and the existing offer-gate assertions still pass in the same command: `bun test .claude/hooks/tests/analytics-config-contracts.test.ts`. (A,B)

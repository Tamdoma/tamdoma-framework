# Stem-Sampling Fixtures

This fixture verifies that `design-create-components` Step 4b samples content pages by stem: every `CUSTOM` page plus the first completed page per other stem in manifest order, per the `verifier-contract: stem-sampling` block in `subroutines/phases/whole-skill-default.md`.

- `handoff.json` lists six of the seven complete pages; `about` is omitted so its stem resolves through frontmatter `pageType: CUSTOM`.
- `content/manifest.yaml` holds three stems (`service-page`, `location-page`, `product-page`) with sibling pages plus a `status: pending` draft that must be excluded.

Run:

```bash
bun .claude/skills/design-create-components/scripts/verify-stem-sampling.ts
```

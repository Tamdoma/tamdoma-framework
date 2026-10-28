# Issue: template-image-slots

- [secondary-census-audit](secondary-census-audit/brief.md): the composition slot audit reads the finalized SECONDARY list and stops with the membership error instead of reporting fake template image gaps.
- [template-member-images](template-member-images/brief.md): a template slot binds each member page's own reviewed image and alt through `by_page`, and reviewed images may repeat across pages.
- [reviewed-brand-publish](reviewed-brand-publish/brief.md): a reviewed image under the brand assets folder publishes through the brand lane instead of failing as missing from the mockup bundle.

Chain (B leaf review F1, adopted): spine `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` (existing, run by `hooks:selftest`); no new runner.

| stage | what runs real | owner |
|---|---|---|
| 3 assignment | fixed `_secondary-units.txt` census, `assign`, `check`, membership refusal | secondary-census-audit |
| 3 assignment | `by_page` member fills, reviewed reuse, `extract-template-family.ts` member image and alt | template-member-images |
| 6 site publish | reviewed brand-asset assignment through `map`, `publish` and the stage's URL consumer | reviewed-brand-publish |

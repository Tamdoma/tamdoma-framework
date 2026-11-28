# W11 report — sa-11 (Sam): review-B F12, table-body LINK_LED_BODY

## Commit

- `0f8a0d50ad` fix(page-data): table-body cell two applies link-led-body grammar

## F12 fix

`.claude/skills/dev-build-astro/scripts/lib/page-data/item-grammar.ts` `tableRowItem`: the hand-rolled cell-two classification (`cellLone`/`cellLed`, link-led cell writing `{content, href}`) is gone. A non-empty second cell now returns `linkBody(cells[1].trim(), item, ctx, unit)` — the shared item-body grammar: lone link -> `content`+`href`, link-led -> `LINK_LED_BODY` report at the unit line, plain text -> `content`. Cell one lone/led title+href behavior is untouched. Comment updated.

## Real CLI proof (before yaml update)

`bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts --family location ... --check`:

```
DERIVED location/grand-island
DERIVED location/lewiston
DERIVED location/locations-niagara-falls-ny
DERIVED location/tonawanda
PAGE_DATA_MISFIT LINK_LED_BODY youngstown location-pages/youngstown.md:32 services-grid items
PAGE_DATA_MISFIT ITEM_NOT_NORMALIZED youngstown location-pages/youngstown.md:32 services-grid
EXIT: 1
```

The product emits both lines, so the yaml records both: `LINK_LED_BODY` (the named grammar misfit) plus the `ITEM_NOT_NORMALIZED` co-report the stability gate prints for the same item (the produced `{title, content}` rewrites under `normalizeItem`). Report dedupes per section+code, so rows 33-34 identical defects fold into the line-32 reports. `ITEM_NOT_NORMALIZED` pre-fix -> `LINK_LED_BODY` + `ITEM_NOT_NORMALIZED` post-fix; youngstown stays out of `derived`.

## expected-outcomes.yaml

`youngstown` at `location-pages/youngstown.md:32` is now `LINK_LED_BODY` followed by the `ITEM_NOT_NORMALIZED` co-report (same ordering as lancaster/gasport). `Test-Change:` trailer cites review-B F12.

## Checks

- `bun test ./.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts --isolate` — 20 pass, 0 fail, 4949 expects.
- `bun run test:extract-template-family` — 28 pass, 0 fail, 4963 expects (page-data + fixture suite).
- `bun run hooks:typecheck` — `tsc --noEmit -p tsconfig.hooks.json`, exit 0.

## Mismatches

None. No fixture depended on the old link-led cell-two `{content, href}` shape: the only link-led cell twos in the snapshot are youngstown rows 32-34, which now halt; all other table cell twos are plain text or a lone `tel:` link (unchanged output). wasps.md:45 `TABLE_COLUMNS` and the rest of the locked misfits are unchanged.
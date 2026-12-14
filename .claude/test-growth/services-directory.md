# services-directory — test census reason

Areas touched: `.claude/hooks`.

services-directory adds one step, `[svc-dir-c2]`, to the kept `extract-template-family-spine.test.ts`: a local `services-grid` section in services-section form binds `comp-section-services-directory` through `groups` with no `GROUP_WITHOUT_PROP`, and a flat section binds through `items`. Keep reason (leaf plan criterion 2): a later change that makes groups-only binding lose `href`/`content` or report `GROUP_WITHOUT_PROP` when `items` is not bound would pass today and ship a local landing/home page whose services directory renders with no links, no featured cards, or a halt at build; `pass-groups` binds the old component id with `heading`/`items`/`groups`/`outro` and flat rows first, `pass-shown-items-met-by-groups` has no links, and the spine child-links step is `items`-only, so no kept test reaches this boundary. Total `.claude/hooks` test growth +129 lines since the base. The case runs under 10 seconds.

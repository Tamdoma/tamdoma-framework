# Slot B: focused final-shape check 2

## F2: frozen renderer pins do not preserve save-check compatibility

The new `SITE_PACKAGE_HEADER` rule runs in the shared current `checkPackageRender`, including when an existing package contains only `{{{nav}}}`. The save CLI imports that function directly and does not select a validator by renderer pin. Therefore an older frozen bundle retaining its compiled validator does not make a pinned site's package unaffected: its next save check can reject previously accepted chrome.

Concrete baseline probe: copied the committed homepage-chain site-1 seed and package to a disposable directory, removed only the `<header>` wrapper from chrome, and ran the current save CLI. It exited 0 with no output. The proposed unconditional rule would reject that same package. The disposable copy was removed.

Repair: preserve the old save contract for existing non-opt-in packages, for example by applying the new ancestor requirement when `{{{nav_links}}}` is present. If the intent is instead to require every existing package to change, explicitly include that compatibility change and repair path. Frozen bundles alone do not supply it.

Evidence: **better-than-training**, inspected/executed 2026-10-29. `.claude/skills/_shared/scripts/check-site-design.ts:12–20,62–78` imports and invokes the current shared validator without renderer selection. Probe inputs came from `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/{seed/sites/site-1,site-packages/site-1}`. The new rule is proposed, so its rejection is inferred from its stated unconditional requirement, not a post-change execution.

## F3: the new rule preempts the existing missing-body test

`check-site-design.test.ts`'s “chrome without a <body> fails through the real render pass” fixture has neither a body nor a header. It currently passes by reaching `chromeParts`, which reports `SITE_PACKAGE_RENDER` and the missing body. With the unconditional ancestor rule, `checkPackageRender` first emits `SITE_PACKAGE_HEADER`. The save CLI skips `checkPackagePagesRender` whenever any earlier violation exists, so the test's expected render error is never produced.

Repair the fixture in `package-nav-links`: put `{{{nav}}}` inside a header while continuing to omit the body. This preserves the existing test's purpose. Add separate coverage for the new header rule.

Evidence: **better-than-training**, inspected/executed 2026-10-29. `.claude/skills/_shared/scripts/check-site-design.test.ts:248–263`; save CLI `:70–78`; `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:93–101`. Baseline command `bun test --isolate ./.claude/skills/_shared/scripts/check-site-design.test.ts -t 'chrome without a <body>'` returned **1 pass, 0 fail**. The proposed preemption follows the inspected call order.

No other concrete defect found in the corr2 items. The stub/type correction resolves F1. Held dissents were not reopened.

# Slot B rebuttal

## F1 — Q1's v1 list omits behavior that the converter overwrites

I disagree with treating the merged v1 checklist as sufficient. It names config integrations and middleware but does not explicitly require checking custom layout mounts, custom Worker behavior, home-route behavior or sitemap additions before replacement. A supported integration list does not establish that a CartDrawer or analytics component mounted in the layout survives. This was part of my proposed first-version scope, not just a concern about where chrome files live.

Add checks for unsupported behavior in every replaced executable surface, including layout, Worker, home and sitemap routes. Report it and refuse. The rerun rule also needs a concrete restriction: the generated middleware marker selects the rerun checks but cannot exempt modified generated files from them. The merged pitfalls name this problem without saying what removes it.

Evidence, **better-than-training**, read 2026-10-16: `.claude/skills/dev-build-emdash/scripts/write-profile.ts:479` replaces the Worker, `:496` replaces BaseLayout, and `:501`–`:504` replace home/404/sitemap routes. The layout extraction at `:489` does not establish preservation of arbitrary mounted components. The merged report's #186 evidence identifies exactly this loss.

## F2 — Q2: a matching template is not sufficient permission to replace a route

I retain the explicit conversion-selection recommendation over A's and C's template-inference options. A family can have composition data and still have custom route behavior. A template filename proves that seed input exists, not that replacement preserves the route.

There is also a concrete inconsistency in A's proposed combination: classify a templated family as a collection, then let the writer separately keep its SSR route. The seed and cache plan would still treat that family as converted. SSR status must affect the shared classification before any writes, not merely block the final `put`. A selected SSR route should cause a complete fit refusal. The writer guard can enforce that resolved decision, but cannot silently turn a selected conversion into preservation.

Keep explicit selection, validate supported source behavior, and have all stages consume the resulting plan. Include root catchall, home, sitemap and offer collisions in that plan. An unselected route may remain unchanged only when the rest of conversion preserves its dependencies.

Evidence, **better-than-training**, read 2026-10-16: `.claude/skills/dev-build-emdash/scripts/write-profile.ts:510`–`:538` selects root and family routes independently. `.claude/skills/dev-build-emdash/scripts/build-seed.ts:294` builds collection plans from templates independently of the route source. These independent decisions are the inconsistency the shared plan must remove.

## F3 — Q4: “only when absent” leaves the response policy unresolved

I disagree with carrying the middleware's existing absence-only rule into the new final owner without settling precedence. If an upstream response already has `X-Frame-Options: SAMEORIGIN`, while the resolved policy says `DENY`, absence-only logic keeps the upstream value. Likewise, an explicit analytics override may never take effect. That does not provide the same resolved policy as the static writer.

Make the three framework-owned security header values deterministic: baseline plus allowed analytics overrides, applied by the final response wrapper. Preserve unrelated headers. Retain the compiled CSP's existing authority and the separate rule ensuring noindex on noncanonical hosts. If EmDash-owned responses require an exception, name the affected header/path and prove that exception rather than allowing any upstream value to win implicitly.

Evidence, **better-than-training**, read 2026-10-16: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:29`–`:33` currently skips an existing header. In contrast, `pattern-emdash-worker.ts:48` already applies the compiled CSP deterministically after the response is produced. The merged Q4 recommendation makes this wrapper the final owner, so its precedence must be explicit.

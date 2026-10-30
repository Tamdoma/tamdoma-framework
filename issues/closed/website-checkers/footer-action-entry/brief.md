# Brief: footer-action-entry

## What

navigation-spec-v1 footer links accept a second entry kind, `{label, href: null, action}`, with `action` from a closed list owned by `dev-build-astro/scripts/lib/navigation/index.js` (today `consent-open`). Header, dropdown and mega-menu links stay route-only. The spec validator, nav-closure, the related-page projection and the EmDash seed handle the entry, and the contract text says how it flows into site chrome and renders as the consent reopen button.

## Why

#484: a GDPR footer entry that reopens the consent banner is written as `{href: null, action: "consent-open"}` and fails spec validation (`invalidLink` requires a string `href`) on every finalize round, while the built button works. The spec has no shape for an entry that runs an action. `projectRelatedPageRoutes` throws on the null `href`, and the EmDash seed would turn it into a dead `#` menu item.

## Done-criteria

1. A navigation spec whose footer link is `{label, href: null, action: "consent-open"}` loads, nav-closure passes on it, `projectRelatedPageRoutes` returns no entry for it, and the EmDash seed's menu build emits no item for it; on the base commit the spec is refused.
2. A footer link with an unknown action, a blank action, both a string `href` and an action, or neither, and a header, dropdown or mega-menu link carrying an `action` key (with a string `href`), are each refused as `NAV_CLOSURE_SPEC_INVALID` naming the entry's path; route links with extra keys such as `isFeatured` still load.
3. Nav-closure verdicts and related-page projections for specs without action entries are unchanged.
4. The compositions Navigation Spec Schema and composition validator, `shared-data-prepass.md` Footer chrome, `.claude/docs/canonical-data-sources.md` footer-reading projections and `consent-lifecycle.md` state the link-or-action union, the closed list, that projections skip action entries, and that the footer renders an action entry as `<button type="button" data-consent-open>` which the banner or CMP wiring opens on.

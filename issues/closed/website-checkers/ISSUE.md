# Issue: website-checkers

- [composition-page-map](composition-page-map/brief.md): checks 16, 17, 18 and composition coverage resolve each composition to its page, data file and components from declared records (composition `page`, page-map `unit_id`, component map), so hub-nested pages, shared template routes, image variants and component-owned overflow pass while real composition drift still fails
- [footer-action-entry](footer-action-entry/brief.md): navigation-spec-v1 footer links carry a closed `consent-open` action entry that validates, passes nav-closure and is skipped by route projections, while malformed or unknown entries are still refused
- [consent-script-execution](consent-script-execution/brief.md): the script-execution gate grants consent through the declared path on deny-first sites before proving the provider loads, so deferred and first-paint loaders both pass and a site with no grant control fails
- [overlay-contrast](overlay-contrast/brief.md): the text-contrast gate reports out-of-flow overlay text and `aria-hidden` text as unresolved instead of failing it against the wrong background, while solid-backed text still scores
- [root-route-spelling](root-route-spelling/brief.md): finished-site capture reads the kit's root route `""` as `/` and still refuses malformed route records

# fix-C worker return (landed as lane commit d0979559c)

Worktree commit: 3d009f069 (cherry-picked clean). 5 files (incl. kit e2e site adapter mirror, accepted by A as the
same menu-intent-only change keeping the materialized site consistent; no test consumes the site copy).

## Delivered (F3)

- build-seed preserves dropdown `groups[]` (header label, href-or-`#`, links as grandchildren), traverses
  mega-menu `categories[]`, marks intent via `cssClasses` (`nav-cta`, `nav-mega-menu`, `nav-mega-featured`;
  constants imported from kit adapters, single source of truth). Rationale: seed IDs become fresh ULIDs at apply,
  so `NavPanels` cannot carry intent; `getMenu` returns `cssClasses`.
- Kit `adapters.ts`: `EmdashMenuItem.cssClasses`, intent resolution (NavPanels > cssClasses > children→dropdown).
- Test maps generated menu through real `menuToNavigation`, `toEqual` fixture navigation spec.

## Evidence (worker-pasted)

- adapters + build-seed tests 28 pass (18.4s); spine ok, compare issues [] (61.2s); skill dir 147/148
  (1 browser-lock flake, standalone rerun green); kit 113 pass; section 7 green.

## Limitations (accepted)

- Typed-renderer assertion is spec-level (adapter output equals the spec the typed template consumes), not
  rendered HTML — bun cannot render `.astro` (see report). Narrowed C2, documented for B.
- `headerClickable: true` without `headerHref` degrades to non-clickable (`url:"#"`, unexpressible in source).

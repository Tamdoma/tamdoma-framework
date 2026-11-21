# Brief: media-value-assets

## What

#749 item 2. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main (signpost 2a). In `check-extracted-entries.js` (`leafRoleOf`, `checkLeafTargets`), a root-relative value with a media extension resolves as media under the asset root (`/media/x` → `<asset-root>/public/media/x`), so `images[].candidates[].url=/media/...` is no longer route-checked.

Observable outcome: an extracted media URL whose file exists passes; one whose file is missing still fails.

## Why

#749 item 2: media values were checked as routes and failed as unresolved.

## Done-criteria

1. #749 Done when, item 2 ("... and wrong data still fails (... missing file ...)"): a root-relative media value with its file under the public root passes, the same value with the file absent fails as unresolved, and a root-relative route value is still route-checked. Proof: fixture cases in `bun run test:check-extracted-entries`, the pass case failing on main.

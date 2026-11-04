# Seat B: final shape and leaf review

## Part 1

F1. Taken requires a version on malformed-record failures, but invalid JSON or a missing to_version/renderer_version provides none. Evidence: build-record.ts / parseBuildRecord and requireString; check-chrome-set.ts / main reads the upgrade record. Replace “Resolution failures (...) print a violation line naming version and source” with: “Resolution failures print a violation line naming the source path and failure; include the selected version when available, otherwise identify it as unresolved.”

F2. The existing resolver does not reject every below-minimum version: an upgrade below PACKAGE_MIN_RENDERER is rejected there only when no build record exists, and a recorded pooled version is returned unchanged. Evidence: render-sites.ts / resolveRendererVersion. Add after resolution: “The single-site package checker explicitly rejects every resolved version below PACKAGE_MIN_RENDERER before invoking a bundle, including versions selected for already-built sites; reuse the resolver unchanged.” This prevents a pooled prepare from substituting its unrelated acceptance for package acceptance.

## Part 2

F1 and F2 also apply to brief.md / What and Done-criteria 4, and design.md / Binding decisions and Leaf architecture. Replace criterion 4 with: “Malformed upgrade files and build records fail with a violation naming the source path and failure, with the version when available or unresolved otherwise. Every selected version below PACKAGE_MIN_RENDERER, an unavailable bundle and an untested runtime fail with a violation naming the selected version and source. None falls back to live-only judgment.” Add F2's exact sentence to the checker's owned behavior.

F3. ISSUE.md promises “a save that passes cannot halt the build”, which exceeds this leaf's proof and explicit exclusions. Evidence: site-package-render.ts / renderSitePackage loads photos only outside prepare and emits 404 on the full-render branch; checkPackagePagesRender still uses the live emitter. Replace its bullet with: “- [pinned-package-check](pinned-package-check/brief.md): the site-package save check also runs the resolved frozen renderer's photo-free prepare acceptance and reports its refusal with version and source.”

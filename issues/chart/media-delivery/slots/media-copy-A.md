# media-copy: A view (before reading B)

Evidence HEAD 09f8b8047:
- media-asset-preparation Step 2 mirrors the whole source tree into public/images/<subdir>/ with original names and bytes (media-asset-preparation.md:84-100), verifies by matching counts (Step 4), and HALTs on any non-image extension (:140-149). This ships unreferenced 10 MB originals (#162) and blocks on video (#161).
- image-prop-wiring website adapter composes resolve-assets + media-asset-preparation for composition paths under .spec/shared/business/media/ (image-prop-wiring.md:84-89); manifest fields staged by media-asset-integration.
- Taken bundle: approved images are the optimized derivatives; the site carries reviewed mockup derivatives through a bundle-to-build adapter keyed by derivative hash. Originals never ship by implication.

View:
- Q1 1a (recommended) One reference-driven copier. The build collects every media reference from compositions (images, videos, posters, captions, logos), resolves each through the bundle-to-build adapter (mockup-reviewed pages) or the optimized pool map (pages without a mockup), and copies exactly those bytes once into one public root (e.g. public/media/{photos,videos}/, brand stays public/images/brand + favicon). Full mirror removed. Count check becomes "every reference resolves to one copied file, nothing unreferenced copied".
- 1b Keep mirror but of the optimized pool instead of originals. Cost: still ships unused files, two roots remain.
- Q2 #151 empty image slot: 2a (recommended) composition slot audit makes an image section with no resolvable media a missing_slots finding (singular and plural); triage per finding (operator assigns a photo, or changes the section variant). Build fails on any unresolved reference. 2b allow a placeholder and let build fail. Cost: late failure.
- #161 under video Taken: video is a typed group copied by the same reference-driven copier; no extension HALT for declared video; undeclared unknown files in the source pool are never copied (not HALT) since only references are copied.

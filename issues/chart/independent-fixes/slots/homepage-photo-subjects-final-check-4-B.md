# Final check 4 B: homepage-photo-subjects (#715)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 ([c4] routing fact, gap). Equal `photos.json` entries do not prove equal photos. An entry is `{file, page, placement, target, decorative, alt?}` (`dev-render-satellite/schemas/photos.schema.json:18`), and the file's only hashes, `_content_hashes`, are of page bodies, not images (`:60-62`). A new image dropped under the same file name leaves the home entries equal, so the site counts as approved while it shows a photo no human approved. The fact must also compare the image bytes: for each home entry, the sha256 of `06-images/<file>` in the site root against the same file in the snapshot tree.
- X2 ([c4] routing fact, wording). "Entries equal" should mean the `file` of each home entry (plus X1's bytes), not the whole entry. Otherwise an `alt` or `placement` edit on an unchanged photo counts as a new photo, which is the copy-edit case this correction set out to remove.
- X3 ([c4] proof, missing case). Add: a deployed site whose home image bytes changed under the same file name counts as not approved.

Checked and found sound: `06-images/photos.json` and the image files are inside the snapshot tree. `publishSnapshot` copies the whole site root except `09-maintenance` and `09-deploy/deploy_pending.json` (`.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:116-122`), and it is called only from the deploy and cadence scripts (`dev-cf-pages-deploy/scripts/deploy-core.ts:456,509`, `run-network.ts:134`), so a snapshot means a deployed, approved site.

No other defect.

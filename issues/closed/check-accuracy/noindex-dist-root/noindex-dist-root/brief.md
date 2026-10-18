# Brief: noindex-dist-root

## What
Both all-noindex scans in the Workers deploy read the built folder through the same base the deploy uses for its assets, and a missing required build folder is a named failure with the resolved path instead of a "not all noindex" verdict. Zero HTML pages stays distinct from an indexable page.

## Why
Prep and static bring-up join `project_root` with the repo-relative `output_dir`, so a subfolder project reads `<repo>/website/website/dist`, and the missing folder reads as "not all noindex" with no warning. An all-noindex subfolder site then takes the sitemap path and can halt on a sitemap it never needed (#270).

## Done-criteria
1. A subfolder project (`repo_subdirectory: website`, `output_dir: website/dist`) whose built pages are all noindex takes the noindex path at prep and at static bring-up.
2. The same project with one indexable page takes the indexable path at both callers.
3. A root-layout project behaves at both callers as it does today.
4. At bring-up a missing build folder fails with a named error carrying the resolved path. At prep a missing build folder is recorded as not scanned, claims no noindex skip and still requires the finalizer pair. Neither reports an indexable verdict (A,B).
5. An existing build folder with zero HTML pages is reported as empty at both callers, claims no noindex skip, and is never reported as an indexable page (A,B).
6. The deploy config docs describe `project_root` as the local build root, matching the code.

# bundle: A view (HEAD 09f8b8047, read 2026-10-06)

Evidence
- Mockup rule points photos outside the mockup: page-builder.md:161-165 computes `../../..../shared/business/media/photos/<file>`; variant-assembler.md:145-146 and contracts.md:115 require src to resolve under media_path; SKILL.md:206.
- Review serves only variants_dir (review-variants.mjs:203 per #127), so every compliant photo 404s.
- Staging and evidence already assume a self-contained set: stage-publish-set.ts stages the HTML plus local assets it references; check-review-evidence.ts:105-131 hashes them.
- Lens limits: 10 MiB per file, 200 files and 50 MiB per publish batch (lens workers/api/src/handlers/mockups.ts:17-19, 98-105). Stopsol originals were ~10 MB.
- No resize tooling in the framework: sharp 0.35.4 is only a transitive node_module, not in package.json and not imported. Site build copies media to public/ separately (prep/media-asset-preparation.md).
- Selection import (Correction F1-F3) already copies an outside design's full dependency set into an isolated snapshot.

Q1 bundle vs external root
- 1a (recommended) Self-contained: the mockup references photos inside its own folder (assets/photos/<file>); review, staging, Lens and refine all see the same bytes and paths. Drop the media_path resolution rule; media_path stays the source inventory.
- 1b Review server and staging map an external media root. Cost: two path worlds, every consumer needs the mapping, review and Lens can diverge.
Q2 when the copy happens
- 2a (recommended) A prep script stages the referenced photo inventory into the mockups directory before build; builders write `assets/photos/<file>` directly. No path rewriting after the fact. Unused staged photos never upload because staging follows references.
- 2b A finalize script copies referenced photos and rewrites src after build. Cost: rewriting HTML/CSS URLs (Stopsol's raw replaceAll broke on %20 names).
Q3 size
- 3a Web-size copies for mockups (e.g. long edge cap, re-encode) made at staging; the site build keeps originals. Cost: adds an image dependency (sharp to package.json) and changes bytes vs source.
- 3b (recommended?) Copy originals; refuse a file over the Lens per-file limit at prep with a clear message naming the file. Cost: operator resizes big photos by hand; pages are heavy for the client.
A leans 3a for client experience but it is a new dependency; leave to the round.

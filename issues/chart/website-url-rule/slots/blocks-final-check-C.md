# Final-shape check: blocks (slot C)

Two objections, both wording level; the rest of the [C] lines match the rebuttals and break no lock or Taken answer.

## O1: W5 item (3) as written fires on every ordinary static page file

Today `STATIC_FAMILY_NO_TEMPLATE` is produced only inside the `familyDirs` loop in `dev-build-emdash/scripts/lib/route-families.ts` `classifyFamilies`: a directory carrying a dynamic `[slug].astro` family route with no matching template. W5 (3) drops that qualifier and reads "a static route file bound to members with no template composition". Read literally, a dedicated CUSTOM or SECONDARY page file (`src/pages/about.astro`) is a static route file bound to a page-map member with no template composition, so every normal converted site would collect this finding. The item should scope (3) to a dynamic family route file (a root `[...<param>].astro` or legacy `<family>/[slug].astro`) bound to members of no template family.

## O2: W3 normalizes only one side of the page-map comparison

W3 says the route "trailing slashes stripped, is in the site's `.page-map.json`". Binding routes are stored raw as the IA url was written (build-routes Taken Q1; `pattern-page-map-writer.cjs` `writePageMap` sorts and writes the raw `route`), so a member recorded as `/bed-bugs/` does not string-match an offer route stripped to `/bed-bugs`. That is the exact slash-variant pair W3 exists to catch. The wording should say both sides are stripped when comparing (or "matches a page-map route after stripping trailing slashes from both").

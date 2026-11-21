# Brief: network-about-titles

## What

Each site that draws fresh in a plan takes its About title from a network-authored file, `00-network/pools/about-titles.json`, instead of the shared catalog. A new research subroutine `discovery/about-titles` writes the titles. `build-pools.ts` freezes them in their own mode and checks them. The plan and the preview hand each fresh site's title to the persona and the sitemap. `editorial-identities.json` loses `about_title`. Sites with a recorded persona keep theirs.

## Why

Every site copies its identity's catalog `about_title` as its About H1 word for word, and identities repeat across an operator's networks. Three networks of one operator share seven About H1s, and an exact-phrase search links the operator's clients (Tamdoma/tamdoma-framework#732). Any fixed list repeats at dozens of networks. Only a per-network title removes the shared literal.

## Done-criteria

1. On a planned network whose about-titles.json holds a title per site, every fresh site's persona carries that title and its About page `display_title` equals it, through `network-plan.ts` and `previewSiteDraws` alike. Proof: own test, failing on main first.
2. A network with a fresh site that has no title: `build-pools.ts --check` exits 4 printing `MISSING about-titles.json <site>`, ahead of any eligibility or facts verdict, and `network-plan.ts` halts naming the file and the `discovery/about-titles` route. A live network with no fresh site checks and refreshes citations exactly as on main. Proof: own test for each.
3. The title freeze writes the file without running the draw gate, on a planned network before topic ownership and on a recorded live network. It carries every already-frozen title byte-identical. It refuses an empty or formula title, or a title whose normalized form equals another title in the file or the persona title of a site that does not draw fresh in this plan (kept or peer). A re-plan of a planned network, where every site redraws, passes. Proof: own test with one deliberate break (dropping the peer titles from the distinctness set) turning it red.
4. With the catalog stripped of `about_title` and every fixture and test network seeded with today's drawn titles, a fresh preview or plan of each fixture network returns the same identity draws and About titles as on main, and every recorded fixture artifact stays byte-identical. Apart from the seeded files, only two script- or recipe-captured indexes may change: the plumbing plan baseline (by its `_note` capture recipe) and the pilot-trials snapshot manifest (by its live-replay writer). Committed ledgers are not regenerated. Proof: the destination's `checks`.
5. `arch-discover-providers` SKILL.md routes, its subroutine catalog, kit/quickref.md, finalize/build-pools-file.md and discovery/topic-ownership.md all run `discovery/about-titles` after the stock freeze and before the owned topic-ownership build, `finalize/dilutor-fit` and `finalize/topic-facts`, and resume it on the exit 4 verdict. Proof: the reviewing seat's reading. The titles' wording is the research model's choice, and no recording of that stage exists, so it is unproven.

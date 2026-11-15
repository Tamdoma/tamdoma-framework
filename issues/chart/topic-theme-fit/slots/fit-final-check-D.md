# Fit final-shape check, slot D

Checked slots/fit-final-shape.md C1 to C6 against code at HEAD 7f6b9be9a4 on 2026-11-13. Evidence tier for every code point: code read, not run.

C1: none.
C5: none.

## D1 on C2 and C3: the example record gets two answers

- Wrong: C1 reads a theme as "the named conditions and treatments", so PRP for the knee is inside the knee site's area. C2 says it "clearly belongs to the PRP site" and C2 keeps a record away from a site when it "clearly belongs to a sibling site's theme". So C2 bars the knee site, while C3 lets a record that fits two sites go to either. The C6 map author cannot tell whether this record is PRP-only or `either`. The stricter reading also works against "loosen the themes".
- Evidence: slots/fit-final-shape.md `## B1, proposed`, C1, C2, C3 (document read, 2026-11-13).
- Change: C2 keeps a record away from a site only when the record is outside that site's own broad subject area. A record inside two sites' areas is C3's case. Example becomes: the spine site never owns PRP for the knee, and the PRP site or the knee site may.

## D2 on C3: "needs it to fill its seeded counts" is not a record count

- Wrong: the fill is a group match, not a count. A child counts only when its `group` equals the group of a section the same site owns. C3's "otherwise to any one of them" can put an article on a site that does not own its hub, so the record is dead stock there and the hub's site falls short. That turns a loose fit into a 1a refusal. The first judgment also runs before the gate, so it holds no need figures.
- Evidence: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `jointSelection` (halts `PAGE_RECORD_GROUP_CAPACITY` on group-matched children below the child count) and `buildPages` (`record.group` keys for both joints, slugified group for QA). `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md` Procedure, `page_records` rule: an `article` names the `group` of a sourced `topic_hub`.
- Change: add to C3: a child record that fits more than one site goes to the site that owns a section of its group, and a section goes with its children. "Needs it" means the gate's shortfall line on the re-judgment. The first judgment only keeps groups together.

## D3 on C4: the gate names one site and one failure per run

- Wrong: "per build attempt: one top-up pass and one new judgment" has no stated end and misses later sites. The gate reports the first failed site only and marks every later site `blocked`, and a site fails on its first failed size or group check. With two short themes (the reported network has two: joints and PRP), the second gate run names the second site for the first time. Read one way, C4 refuses it with no top-up ever searched for that theme, which is not 1a ("after research has searched a site's theme again"). Read the other way, every new build attempt gets another top-up and the loop has no bound.
- Evidence: `.claude/skills/_shared/scripts/site-draws.ts` `previewSiteDraws` (`blocked = true` after the first failed site), `.claude/skills/arch-discover-providers/scripts/build-pools.ts` `drawReport` and `parityGate` (`POOL_DRAWS_FAILED` with the first failure per site), `generate-sitemap.ts` `jointSelection` (section size, child size and group capacity are checked in order, first failure thrown).
- Change: bound the top-up per shortfall, not per build attempt: one top-up pass and one new judgment for each (site, page kind) the gate names. A shortfall the gate names again after its own top-up refuses the pool build per 1a. The loop ends because sites and page kinds are finite.

## D4 on C6: the planted short theme can stop being short

- Wrong: C6 counts adjacent planted records toward the short theme's fill, and C3 sends `either` records to the site that needs them. If the planted adjacent and `either` records cover the gap, the gate passes with no search. The paid try then does not prove the themed top-up that 3a bought ("so the session must search that theme"), and a try is spent.
- Evidence: forks/shortage-and-recording.md `## Question` 3a and `## Findings` "It proves" line (document read, 2026-11-13). slots/fit-final-shape.md C3 and C6.
- Change: add to C6: the planted theme stays short after counting every planted core, adjacent and `either` record that could go to it, with group match applied. The proof also checks that the short site's final owned stock holds at least one record that was not planted.

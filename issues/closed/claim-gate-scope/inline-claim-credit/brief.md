# Brief: inline-claim-credit

## What

Satellite claim gates accept honest inline credit, so writers can drop page-level `Source:` lines:
- Digits inside a provider's name, or attached to the end of a letter-led code ("GLP-1"), are not read as figures. Figures that begin a token ("4.9-star") still are.
- A figure in a heading is credited by an inline credit for the same binding within that heading's section.
- A figure read on a non-Google host is credited by naming that host, and host comparison ignores case and a leading `www.`.
- The review-edit check compares the set of link targets instead of the exact multiset, so moving a Source link inline or crediting a provider twice passes.

Page-level Source credit stays valid for pages already written.

## Why

On network apollo-house-nyc-2026-q4, 28 ranked, comparison and profile pages end in stacks of page-level Source lines, 149 in total, which the operator rejected. A review round to credit each figure inline halted, because only 5 of 28 pages could pass both assembly and the review check without them. Digits in names counted as figures, headings needed links, third-party and www hosts demanded Google links, and the review check froze link counts (Tamdoma/tamdoma-framework#554).

## Done-criteria

1. With a dossier whose number set contains 57 and 1 and a provider recorded as Perfect Med Spa 57, printing that name or "GLP-1" creates no binding demand. An unbound standalone or token-leading figure in the dossier number set, including 4.9 in "4.9-star", still fails.
2. On a page with no page-level Source line for that provider, a heading figure with a resolved binding passes when a non-heading sentence in its section prints that same binding's figure with its required credit, and fails otherwise, even if a different binding of the same provider is credited in the section.
3. A fact or ranking figure whose recorded source is a non-Google host, or a Google figure of a provider with no profile, passes when its sentence names that host, with or without `www.`. A Google rating or review count of a provider with a profile still needs the inline profile link.
4. A review edit that removes page-level Source lines and moves their links inline, or adds a second inline link to a target already on the page, passes the review check. An edit that removes a target's last link fails it. Before-records written by the current version are read correctly.
5. A shipped body that still uses page-level Source credit passes assembly and verify as before. Display fields use the same digit rules.

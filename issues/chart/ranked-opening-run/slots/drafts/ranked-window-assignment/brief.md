# Brief: ranked-window-assignment

## What

Content prep assigns every satellite `topn_list` page a ranked window: a start and length on its city's earned ranking. One assignment is made across the network, so pages sharing a ranking open on different ranks where the ranking allows. The window travels in the page brief and in repair briefs. A planned rank page whose window excludes the client's rank prints only that window, and carries its one branded client link in the methodology sentence that names the client's evidence. Lists stay contiguous with true numbering. One shared ranked check enforces this at assembly and at network verification.

## Why

After #544, fresh network dr-v-wellness-2026-11 still opened 6 of 11 ranked lists with the same four providers, starting with the client at rank 1. On rank-placement pages, a contiguous run that must include the client at rank 1 can only start at 1. On the other pages, nothing assigns a window, so writers chose rank 1 and no gate noticed (Tamdoma/tamdoma-framework#558). The operator rejected the previous network for this pattern.

## Done-criteria

1. On a network whose ranked pages' orders share the same first four providers, with the client at rank 1 and several rank-placement sites, prepared briefs give windows of 3 to 5 providers whose first four printed providers differ as far as the orders allow, and at most one planned page per shared opening gets a window covering the client's rank. Earned order, numbering and written peer windows are unchanged.
2. A planned page whose window excludes the client passes assembly, verification and the client-link audit with its branded link in a paragraph outside the list that names the ranking label. Assembly fails it if the client appears in the list, and the audit fails it if the link sits in a rendered footer. A planned page whose window covers the client still needs the link inside the client's item.
3. A printed list whose start or length differs from the brief's window fails assembly and network verification with `ranked_list_window_mismatch` naming the expected start and length. It routes to the link repair, whose repair brief carries that window.
4. A network written before this change, re-entering content verification with briefs that carry no window, is checked against the network-wide assignment. Its mismatched runs route to repair, including planned pages with no prep brief, without a replan, a new command or body edits outside the repair lane.
5. A ranking too short for distinct starts yields repeated windows rather than an invented provider or a reordered rank.

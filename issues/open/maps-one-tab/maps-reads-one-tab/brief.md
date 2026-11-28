# Brief: maps-reads-one-tab

## What

In `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, the Maps read takes the launch window's own tab (the `about:blank` target `blepsis list_tabs` shows after `blepsis launch --headed`) and opens every provider's listing in it with `blepsis navigate <target> <url>`; no `open_tab` runs. `blepsis stop <target>` runs once after the last provider. `blepsis quit`, the headed requirement and every halt stay as they are.

## Why

During `network-research`, headed blepsis windows kept opening on the operator's active workspace and taking focus for the whole step (Tamdoma/tamdoma-framework#934). The step calls `open_tab` per provider, and blepsis creates each tab with `newWindow: true`, so each provider opens a new focused window. Headed mode stays (operator answer 2026-11-08 "o1").

## Done-criteria

1. `search-providers.md` reads every provider of a batch in the launch window's tab found by `blepsis list_tabs`, with one `blepsis navigate` per provider, no `open_tab`, and one `blepsis stop` after the last read; the name-and-city confirmation, the halts and `blepsis quit` for the launched browser are unchanged. Proof: the reviewing seat reads the step against charting proof p1 (`navigate` reuses the launch tab); no wording test is added.

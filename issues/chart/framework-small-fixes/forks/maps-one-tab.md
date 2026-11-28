# Headed Maps reads open one window per provider (#934)

## Question

1 · What does the framework change?
- 1a (recommended) Step "Open the listing" in `search-providers.md` reads every provider of the batch in the launch window's own tab (the `about:blank` target `blepsis list_tabs` shows after launch) with one `blepsis navigate` per provider; `blepsis stop` runs once after the last read; `blepsis quit` is unchanged.
- 1b Nothing; the cause is outside the repo (off route).
- 1c Retry headless with a user-agent override.

### Carries

Operator answer 2026-11-08 "o1 | q3 yes" (issues/chart/fork-tool-boundary/forks/maps-route.md): headed, no user-agent override. Signposts 3a (#934 charted), 5a, hard limit: no writes outside the framework repo.

## Findings

- Maps and rebuttals: slots/map-*.md, map-merged.md, map-rebuttal-B.md R13-R16, map-rebuttal-C.md.
- The step calls `open_tab` per provider; blepsis `open_tab` creates each target with `newWindow: true`, so a headed run maps one focused window per provider (B,C, inspected /home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs at 75f1c16).
- Headless got Google's limited view; the operator chose headed with no user-agent override (A,B; C withdrew 1c).
- Outside the repo: a distinct window class at blepsis launch plus an operator Hyprland rule would place even the one window silently (A,B,C). Recorded only.

## Charting proofs

### p1 (free, run by A 2026-11-28T19:23Z)

- Command: with `BLEPSIS_RUNTIME_DIR=$XDG_RUNTIME_DIR/bp934` (throwaway; a first try under the scratchpad failed because the socket path exceeded the Unix limit, browser closed): `blepsis launch`, `blepsis list_tabs`, `blepsis navigate <launch tab> https://example.com`, `blepsis list_tabs`, `blepsis navigate <same tab> https://example.org`, `blepsis eval <tab> location.href`, `blepsis list_tabs`, `blepsis stop <tab>`, `blepsis quit`, then `rm -rf` the runtime dir.
- Identity: local user, throwaway blepsis profile, no Google call. Version: blepsis 0.1.0 (/home/ivan/Work/infra/blepsis 75f1c16), headless.
- Result: pass. `list_tabs` after launch showed the launch tab `about:blank`; both `navigate` calls reported "Navigated to"; the same target id held `https://example.com/` then `https://example.org/`; no new page target came from `navigate`. (Chrome itself opened a claude.ai authorize page in the fresh profile, from an installed extension, not from blepsis.)
- Cleanup: "Closed the blepsis browser (2 pages)"; runtime dir removed, absence checked.
- Limits: headless only; window count under Hyprland in headed mode not observed; Google Maps not read.

## Taken

A's pick under full autopilot, not operator words: 1a. (B,C; A changed from 1b on B R14 and C)

Reason: the per-provider window is the framework's own choice in step text, and p1 shows the launch tab serves several reads, so a batch opens no window beyond the launch window (signposts 3a). Rejected 1b: leaves a framework cause in place. Rejected 1c: the operator answered it on 2026-11-08 and a focus problem is not new evidence (signposts 1a "re-decide on new evidence"). Standing dissent: none.

Binding avoidance mechanisms:
- Each read still confirms the panel's name and city before recording (stale panel after `navigate`).
- On a read failure `blepsis quit` still runs for the launched browser only.
- No `hyprctl` or compositor text enters the framework.
- Recorded for the operator, not a leaf: Tamdoma/blepsis window class at launch and a Hyprland rule (hard limit).

# Design: maps-reads-one-tab

## Binding decisions, verbatim

### Taken: maps-one-tab.md

A's pick under full autopilot, not operator words: 1a. (B,C; A changed from 1b on B R14 and C)

Reason: the per-provider window is the framework's own choice in step text, and p1 shows the launch tab serves several reads, so a batch opens no window beyond the launch window (signposts 3a). Rejected 1b: leaves a framework cause in place. Rejected 1c: the operator answered it on 2026-11-08 and a focus problem is not new evidence (signposts 1a "re-decide on new evidence"). Standing dissent: none.

Binding avoidance mechanisms:
- Each read still confirms the panel's name and city before recording (stale panel after `navigate`).
- On a read failure `blepsis quit` still runs for the launched browser only.
- No `hyprctl` or compositor text enters the framework.
- Recorded for the operator, not a leaf: Tamdoma/blepsis window class at launch and a Hyprland rule (hard limit).

### Signposts (session, A's picks under full autopilot), verbatim excerpt of issues/chart/local-landing-services/forks/signposts.md `## Taken`

- 1a: the operator's words this session ("lean towards reducing complexity and reducing the lines of code instead of adding on top of them") restate the carried values.
- 4a: carried value; the operator handed framework reports.
- 5a: carried value; Cloudflare and Google states are not ours to change in a proof.
- 7a: function over form, and the standing 3b answer removes the cost reason that parked #682 earlier.
- 8a: the decision #936 says "charting adds nothing of its own", so its text is the spec; client files are evidence only (carried 2026-11-24 N1).

Hard limits (A's, as proposed): no live changes and no writes outside the framework repo; paid calls only as charting probes under the standing 3b answer; no new chart outside the nine without the operator.

The chart's other forks (motion-frontmatter.md, label-body-pair.md, workspace-target-line.md, factory-update-streams.md, git-failure-reason.md) do not bind this leaf.

Standing design: /home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: The step is model-run prose; a wording test proves nothing and a headed live Google run would open windows on the operator's screen and call Google during implementation (signposts 5a). The outside contract the step relies on was observed at charting (proof p1); the reviewing seat reads the step against it.

## Leaf architecture

Owned surfaces: `search-providers.md` (the "Open the listing" step and the end-of-read lines), and any other line in `arch-discover-providers/` that describes a tab per provider (none found by `grep open_tab` at b7b3010176).

State changed: one blepsis target per batch instead of one per provider. Consumer: the providers worker following the step; `build-providers.ts` reads only the recorded observations, unchanged. No recording reads this file (signposts 7a, checked).

Pre-existing key part: `blepsis list_tabs` shows the launch tab and `navigate` loads several pages in it (fork proof p1, headless; headed window behavior not observed).

Exclusions: blepsis window class and any Hyprland rule (outside the repo, recorded for the operator); headless or user-agent changes (operator answer 2026-11-08).

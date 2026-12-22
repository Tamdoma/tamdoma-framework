# Design: docs-state-code

## Binding decisions, verbatim

### Signposts (issues/chart/site-check-truth/forks/signposts.md `## Taken`)

A's picks under Full autopilot, 2026-12-17, not operator words: 1a 2a 3a 4a 5a.

1a by the operator's word "consolidate". 2a by the evidence. 3a and 4a by the operator's words quoted in Q3. 5a by the operator's words quoted in Q5. Rejected: 1b, 2b, 3b, 4b, 5b for the costs above.

Traps avoided: 1a a full process for a half-fixed report; 2a evidence lost while small work lands; 3a one more exception per token; 4a a second path kept in step forever; 5a leftovers at an outside service.

Nothing dropped.

What they mean here: 3a, remove the stale copy of the fact rather than add another: the AREA.md line points at the constant that owns the version instead of quoting a new number, and the services line is deleted, not explained. 5a, no paid or live call. 1a, 2a and 4a order or close other work and do not bind this leaf.

### Provider-free route for #1079 (issues/chart/docs-match-code/forks/provider-free-route.md `## Taken`)

Excluded from this leaf: it changes no file. #1079 is closed at the handoff review and is not in this leaf's `sources`.

### Standing design

Installed path: /home/ivan/.akrogon/releases/e4a87d1efc3fc89763cbde21d5485540f4d1f4c8/skills/chart-issues/assets/standing-design.md

Interpretation: the leaf changes prose only, so no test is added (keep rule: no behaviour to catch) and no build, boot or browser run is made. Each done-criterion is proven by the reviewing seat reading the changed line beside the named source at the leaf head, plus the one `git ls-files` read in criterion 3. The repo's `checks` command still runs at verify as usual and is not a done-criterion proof.

## Leaf architecture

Owned surfaces: the three lines named in the brief, in `.claude/skills/AREA.md`, `.claude/hooks/README.md` and `.claude/docs/architecture.md`.

Sources of truth the lines describe: `resolveRendererVersion`, `RENDERER_VERSION` and `PACKAGE_MIN_RENDERER` in `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (upgrade pin first, then the build record, then `RENDERER_VERSION`); `refuseCommand` and `main` in `.claude/hooks/pretool/pretool-bash-lease.ts` (lease refresh; the selection-writer refusal, which matches either file name anywhere in a forked command's text, so `cat select-mockup.ts` is blocked too; the worker command rule); the tracked tree under `.claude/`.

Exclusions:
- The rest of the AREA.md sentence (`PACKAGE_MIN_RENDERER`, halt codes, `checkPackageRender`) stays as is.
- Renderer version gates elsewhere ("renderer 1.17.3+", "1.12.0") state thresholds, not the current version, and stay.
- `architecture.md` `## Services Vs Integrations` defines the two words and names no `.claude/services/` folder; it stays.
- `.claude/docs/browser-default.md` and `.claude/hooks/infrastructure/browser-policy.ts` name `.claude/services/browser-automation` as a forbidden path; they stay.
- The header comment in `pretool-bash-lease.ts` is code, not one of the three pages; it stays.
- Nothing under `issues/`.

# Chart: satellite-page-fit

## Destination

Satellite pages fit the viewport at 360px and 1440px, so photos, the hero-plain banner and comparison tables never make a page scroll sideways.

Route: lifecycle (debate no)

## Forks taken

- [Fit rules](forks/fit-rules.md): global `img { max-width:100%; height:auto }`, no page-level overflow backstop, hero-plain wraps with `min-width:0` items, tables get a `div.table-scroll` wrapper (A's picks)
- [Release](forks/release.md): the leaf freezes a new renderer version numbered above every `renderers/` folder and above 1.8.6; shipped versions untouched (A's pick)
- [Proof](forks/proof.md): Playwright geometry in the renderer's own tests at 360 and 1440 on decoded real images; no gate integration (A's pick, B dissent)

## Open forks

None.

## Fog

None.

## Off route

- `srcset` / responsive image files: a performance concern, not page fit (A,B,C).
- `<pre>` code blocks and long unbreakable words: same overflow class but no report and no satellite case observed (A; C raised as a scope question).
- Upgrading already-built consumer sites pinned to older renderer versions: each consumer runs its own `renderer_upgrade` (`scripts/render-sites.ts::resolveRendererVersion`); framework cannot do it (A,B,C).
- Future consumer-local renderer version numbers: framework cannot see them; the chosen number avoids the known local 1.8.5/1.8.6 only (C).

## Pending steps

None.

## Mode record

- mode 2026-10-21T10:16:45Z wA:pMT 41bca0c7-30b1-415e-884a-c1d41c147233: handover 2026-10-21T10:16:45Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/41bca0c7-30b1-415e-884a-c1d41c147233/scratchpad/door-reset-2026-10-21T10:16:45Z.log: handed denied-dispatch-scan, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T10:17:22Z wA:pMT f0d9e228-d63f-49a2-a83b-c775903f196c: continue autopilot (handover 2026-10-21T10:16:45Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS (codex) and C wA:pTE (pi), restored by the operator; restart both on entry with peer-restart.ts
- consultant: fresh A (session f0d9e228) restarted B and C at entry 2026-10-21T10:17Z, both `restarted`; both returned the opening map, rebuttal and leaf review (`done`, signal proven)
- recorded only: destination check 2026-10-21 `akrogon pull` ok at open and before review (29 open issues); seeds #320, #334, #335 are this chart's own full match (A confirmed); #340 and #343 touch the renderer but are different defects (#340 is handed to satellite-layout-spread; #343 is outside the handed list)
- split (A's pick): one issue `satellite-page-fit`, one leaf `satellite-viewport-fit` sourcing #320, #334, #335; needs sheet: none; grants: none; proofs: none (no external operation)
- route: lifecycle, debate no (small single-outcome leaf; direct not offered under autopilot)
- leaf review: B and C corrections merged (decoded real images, desktop row at 1440, hero-lede and hero-split cases, table plus inline photo through `renderPage`, +1px overflow tolerance, no test file in criteria); [slots/leaf-review-B.md](slots/leaf-review-B.md), [slots/leaf-review-C.md](slots/leaf-review-C.md)
- handed off: issues/open/satellite-page-fit/satellite-viewport-fit (plan.synthesis), `akrogon status` valid; handed-off work waits for the operator's watcher
- usage: chart satellite-page-fit - operator wait 11.9 min, operator turns 1; A=29148, B=7103, C=19346 output (before handoff); see [USAGE.md](USAGE.md)

Handed off 2026-10-21

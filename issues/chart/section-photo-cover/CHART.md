# Chart: section-photo-cover

## Destination

Satellite background photos cover their box at every capture width with no repeat or seam; #379 is fully delivered by official renderer 1.10.3, and the `section-background` premise was refuted (photo hidden, not tiled; [residual-scope](forks/residual-scope.md)). Source: Tamdoma/tamdoma-framework#379 (hero part delivered by satellite-renderer-1-10-3 @ 8d1ef2ae0).

Route: none (no leaf; #379 already delivered)

## Forks taken

- [section-cover](forks/section-cover.md): CSS cover/center/no-repeat on the section-photo emission; independent leaf freezing the next version above `RENDERER_VERSION` at its base (1.10.4, or 1.11.1 if 1.11.0 lands first); proves the reported 1312x1199 hero at 1440 too (A's pick, autopilot); premise superseded by residual-scope
- [residual-scope](forks/residual-scope.md): close #379 as delivered by satellite-renderer-1-10-3 @ 8d1ef2ae0, no leaf (A's pick, autopilot)

## Open forks

## Fog

## Off route

- Section-background photos are hidden: `bodyWithPhotos` puts a full-size opaque `bg-surface-card` child over the section, so the photo is never visible in any emitted layout (measured 2026-10-23, [residual-scope](forks/residual-scope.md)). This defect is unreported and outside the handed #379. It is recorded for the operator and not filed under autopilot.
- Photo gate minimum width for background photos: cover rendering removes the tiling, and sharpness of small photos is a separate quality policy (A,B maps).
- Rendered-review finding taxonomy (`kind: photo` vs renderer defect): the misfiling follows from the renderer bug; one report does not justify a review-policy change (A,B maps).
- Repairing the reporter's network `sbb-scarsdale-ny-2026-q4`: consumer-repo work through its own `renderer_upgrade` to official 1.10.3 and a rebuild.

## Pending steps

none

## Mode record

- mode 2026-10-23T11:57:30Z wA:pMT 97d61765-b28e-4301-872a-626a31813802: on (operator words, [INTAKE.md](INTAKE.md) section "Source: operator 2026-10-23 wA:pMT"); handed the nine mirrored seeds, of which #378, #379, #380 are new and charted as pruned-child-recovery, section-photo-cover, satellite-topic-facts; consultants B wA:pMS
- mode 2026-10-23T12:17:50Z wA:pMT 97d61765-b28e-4301-872a-626a31813802: handover 2026-10-23T12:17:50Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/97d61765-b28e-4301-872a-626a31813802/scratchpad/door-reset.log: handed section-photo-cover (#379), satellite-topic-facts (#380, folder not yet created; shared map in issues/chart/pruned-child-recovery/slots/); consultants B wA:pMS
- mode 2026-10-23T12:18:26Z wA:pMT 52d6238a-b75d-4198-8f12-b6b8d81c138c: continue autopilot (handover 2026-10-23T12:17:50Z)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) `Source: operator 2026-10-23 wA:pMT`
- consultant: B=wA:pMS codex; restart before this chart's first consultant exchange
- recorded only: at handover #379 was treated as a partial match (hero part delivered by satellite-renderer-1-10-3 @ 8d1ef2ae0); superseded by residual-scope and closed, see main step
- consultant: B restarted 2026-10-23T12:19Z before this chart's first exchange (session 01a168b4-4749-78b0-b16a-f240a5dc98be); all five exchanges returned `done`
- route: none. B's leaf review F2 showed the drafted section-cover leaf could not meet its criterion, and A's measurement found the section photo hidden behind its opaque card. The fork was reshaped to residual-scope, and no leaf was written
- main step: `akrogon close Tamdoma/tamdoma-framework#379` 2026-10-23T12:32:52Z, by satellite-renderer-1-10-3 @ 8d1ef2ae0; `gh issue view` shows CLOSED
- recorded only: hidden section-background photos (unreported, outside the handed list; Off route) for the operator to file if wanted
- friction: shell PATH still points at removed gh 2.102.1; `akrogon pull` and `akrogon close` ran with gh 2.103.0 prepended
- friction: `test/operator-photos-e2e.test.ts` failed 4 of 4 on the root checkout (cause not investigated), so the measurements used Chromium replicas
- usage: chart section-photo-cover - operator wait 14.4 min, operator turns 1; A=46623, B=10249 output ([USAGE.md](USAGE.md), at close)

Closed 2026-10-23

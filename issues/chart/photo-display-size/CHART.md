# Chart: photo-display-size

## Destination

A client photo far below its display size is caught before production with a request for the original, and an `object-cover` image in a tall cell downloads a source wide enough for its painted width. Sources #385, #386.

Route: lifecycle

## Forks taken

- [undersized-photo](forks/undersized-photo.md): hold at the info-gathering photo-intake gate, fix or proceed, for photo entries whose longest side is under 1920 px; resize width kept (A's pick, B dissents on 1600)
- [cover-sizes-rule](forks/cover-sizes-rule.md): painted-width rule once in performance-checklist.md, pointers from the checklist item and template note, template always offers the source width; finished-site review unchanged (A's pick, B and C dissent on the review)

## Open forks

none

## Fog

none

Split (A's pick at the handoff review): two standalone issues, one leaf each, no dependency: `undersized-photo-hold` (#385) and `cover-image-sizes` (#386), so each report closes when its own leaf lands.

## Off route

- Raising the 1920 px resize width: no evidence it causes blur on its own; reopen with a measured DPR 2 hero comparison (fork undersized-photo Q3).
- Low JPEG quality in a large file (the reported 1920 px q55 heroes): a size floor cannot see it and no reliable cheap check exists; not reported as its own defect.
- Satellite photos: rendered by `dev-render-satellite` with their own pipeline and never pass this intake; no report of satellite blur.
- Retro-fixing shipped consumer sites: consumer repo work, outside this destination.
- Finished-site review judging cover painted width: needs fresh paid re-recordings under a grant; a known deferred detection miss (fork cover-sizes-rule Q2).
- CSS background covers (`background-size: cover`), EmDash and remote image patterns: no report; the checklist rule is scoped to `<img>`-family `sizes`.

## Pending steps

none

## Mode record

- mode 2026-10-24T10:18:39Z wA:pMT 417fa4a5-0911-4d0d-86eb-6894b207e7e1: on handed #381 #382 #383 #384 #385 #386; consultants B wA:pMS, C wA:pTE; INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- mode 2026-10-24T11:26:45Z wA:pMT e4bd5eb8-0619-4926-80e1-6f4bff7df709: handover 2026-10-24T11:26:45Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-display-size/slots/handover-2026-10-24T11:26:45Z.log: handed #385 #386 (photo-display-size), #381 (satellite-scrim-rule, waiting on operator approval of grant G1); consultants B (wA:pMS, codex), C (wA:pTE, pi)
- mode 2026-10-24T11:27:18Z wA:pMT 93f69d58-5370-492d-9f6f-8a231b928220: continue autopilot (handover 2026-10-24T11:26:45Z)

## Autopilot

- switch-on: INTAKE.md "Source: operator 2026-10-24 autopilot switch-on"
- consultant: B wA:pMS codex, C wA:pTE pi; restart on entry before this chart's first exchange
- route: lifecycle (direct not offered under autopilot)
- pick against recommendation: split (opening map, recorded in satellite-binding-seed): #385+#386 one chart. C dissents.
- friction: `akrogon pull` needs PATH prefixed with the gh 2.103.0 install (`gh` resolves to the removed 2.102.1).
- consultant: B restarted (codex, new session 01a16daa-a510-7931-b4dd-f4a7faa86931) and C restarted (pi) on entry; both completed every exchange
- pick against recommendation: fork cover-sizes-rule Q2, A picked leaving the finished-site review unchanged (scope of #386, avoids paid re-recordings and an operator wait); B and C both picked changing the review row
- handed off: undersized-photo-hold/undersized-photo-hold (#385), cover-image-sizes/cover-image-sizes (#386), lifecycle debate no, no slots block, no grants, needs or proofs; `akrogon status` shows both at plan.synthesis
- recorded only: seed #366 matched the word "photo" in the destination check; unrelated satellite homepage work
- usage: chart photo-display-size - operator wait 20.2 min, operator turns 1; A=46031, B=10369, C=43318 output (USAGE.md)

Handed off 2026-10-24

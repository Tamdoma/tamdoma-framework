# Chart: mockup-lane-false-stops

## Destination

In the framework repo, design-create-mockup's batch round and its rendered review reach completion without a false stop: a trailing slash on output_dir resolves to the same unit paths (#390), a controlled motion-probe item whose control works and whose target becomes visible records visible (#391), and batch-lane repair accepts the gate log of a review that emitted repairs (#392).

Route: lifecycle

## Forks taken

- [path-identity](forks/path-identity.md): one output_dir resolver exported from unit-outcomes.ts, resolved-path reader detection, requestIdFor hashes the normalized key (A, autopilot)
- [visible-measurement](forks/visible-measurement.md): probe-local activate-and-verify after each click and load, still hidden records unknown/document_hidden, poll keeps going while the target animates (A, autopilot)
- [review-verdict](forks/review-verdict.md): only HALT VALIDATION_FAIL goes; completed review writes done status plus fail verdict and repairs.json; other HALTs stay (A, autopilot)

## Open forks

None.

## Fog

None.

## Off route

- Activation inside shared `page-measure.mjs` `evalOnPage`: broadens cost to unrelated probes; #391 fixes inside motion-probe only.
- A distinct harness status enum for motion probes: `unknown` with a reason already carries it.
- Re-running gates for logs already written with the old HALT line: consumer-repo work, one re-run each, stated as the accepted cost of review-verdict.

## Pending steps

None.

## Mode record

- mode 2026-10-25T07:46:59Z wA:pMT c4d36736-fa45-456d-b092-2cce5f00c548: on handed G1 mockup-lane-false-stops, G2 extension-manual-checkpoint, G3 cta-click-tracking; consultants B wA:pMS, C wA:pTE

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) "Source: operator 2026-10-25 autopilot switch-on"
- consultant: B wA:pMS codex, C wA:pTE pi, none lost
- route: lifecycle (autopilot; direct not offered)
- friction: the blind opening maps served as the blind fork notes; one merged file and one rebuttal exchange covered all three G1 forks instead of three per-fork exchanges.
- handed off: output-dir-identity (trailing-slash-outdir, #390), controlled-probe-visibility (hidden-tab-probe, #391), gate-repair-verdict (review-halt-repairs, #392); akrogon status shows all three at plan.synthesis
- usage: chart mockup-lane-false-stops - operator wait 23.1 min, operator turns 9; A=71451, B=11603, C=21478 output (outcome done)

Handed off 2026-10-25

# Chart: product-facts-intake

## Destination
Product intake and product copy carry the purchase facts buyers need when they apply: units per pack, storage and handling, and which bundle items ship separately.

Route: lifecycle, debate no. Leaves: purchase-capture (prerequisite), purchase-facts (#205).

## Forks taken
- [Intake shape](forks/intake-shape.md): a `purchase_facts` block per product record, known or not applicable, absent stops prep, review checks visible copy (A,B).

## Open forks
None.

## Fog
None.

## Handoff
- Leaf review: B F1, F2 and citation refresh applied ([leaf-review-B](slots/leaf-review-B.md)). Final check: agree ([leaf-final-B](slots/leaf-final-B.md)).
- Held: purchase-capture and purchase-facts until the Sonnet 5.5 high launch probe is recorded (shared with satellite-plan-fit). Opus 5.5 medium launch reuses the satellite-plan-fit record. Drafts stay in the session scratchpad `pf/`, from `gen_pf.py`.
- Live-run review (estimate): purchase-capture 1 full chain (prep, writer, review). purchase-facts 1 full chain, 2 prep-only runs and 3 review runs, run one at a time. Timeout basis 1,800,000 ms per session (`.claude/workflow/scripts/lib/session-trace.ts:14`), no measured case, so elapsed time is unknown. Worst case 30 min per session.
- 2026-10-18: transferred at origin/main 10aa51d88 to `issues/open/product-facts-intake/` (EPIC.md): purchase-capture, purchase-facts, after the Sonnet 5.5 high probe record. Citations refreshed (`ecommerce-website.md:612-613`, `:655-664`, `check-writing-pages.ts:314-324`). Gaps empty, no collisions. Usage unmeasured (null session).

## Off route
- Face Med Store adoption, once its consumer checkout and sources are named (B Q4). New seed for the operator.

## Pending steps
- Sonnet 5.5 high launch probe recorded 2026-10-18 by the operator ([live-proofs](../satellite-plan-fit/forks/live-proofs.md) Proof records). purchase-capture, purchase-facts transfer.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review
Handed off 2026-10-18

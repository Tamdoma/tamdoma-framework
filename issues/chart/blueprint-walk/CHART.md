# Chart: blueprint-walk

## Destination
An advertising landing page walk gets every input it needs from an earlier phase: copy prep, copy execution and copy verify pass from the section sequence with no wireframe, and composition maps receive their IA and content inputs under the names the hooks require.

Route: lifecycle, debate no. Handed to [issues/open/blueprint-walk](../../open/blueprint-walk/EPIC.md): 6 issues, 7 leaves. phase-capture and producer-walk-check carry no seed. receiving-contract-draft closes #277, landing-copy-sequence closes #259, landing-verify (landing-census, landing-copy-verify) closes #260, and landing-composition closes #273. landing-composition is also blocked by check-accuracy's component-loader (#276). Variant pages and the `landing-page-variants.md` bundle are out of scope, so this chart does not make variant production or the full offer walk pass.

Leaf review: B reviewed every draft ([leaf-review-B.md](slots/leaf-review-B.md), F1 to F7) and checked the final shape ([leaf-final-B.md](slots/leaf-final-B.md), F8 added). All points were adopted except two that were narrowed: F3 (variants leave the chart) and F4 (no landing repair loop). B agreed to both narrowings. The four remaining final-check points (website finalize uses the compatible composition-spine inputs, the landing Gate 12 pass waits on component-loader, copy-verify consumes the fresh copy, privacy policy stays required) were adopted as asked. The decisions are recorded in the dated correction in [landing-source](forks/landing-source.md).

Live-run review (estimate): 6 real `claude -p` sessions through phase-capture, `launchSkillSession` and the existing consumer builder, in 5 rounds following the blocked-by order: phase-capture research (measured 325 s), receiving-contract-draft website finalize (unmeasured), landing-copy-sequence prep then execution (measured 102 s and 122 s, run one after the other), then landing-copy-verify (measured 58 s) and landing-composition (unmeasured) at the same time. The measured sessions sum to about 10 min. The two unmeasured sessions use the session timeout, 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`). Worst case, if every session hits its timeout: 5 rounds of 30 min, about 2.5 h. The measured times come from `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/meta.json`. The launch flags are proven in [landing-source](forks/landing-source.md) `## Proofs`.

## Forks taken
- [landing-source](forks/landing-source.md): native landing inputs, prep section sequence as the section authority, one landing census for verify and composition (A,B).
- [draft-contract](forks/draft-contract.md): the resolver drafts from the route-aware receiving contract, with `component_map` and `ia_path` fixed across composition prep and finalize (A,B).
- [walk-sensor](forks/walk-sensor.md): the existing producer-consumer check covers every blueprint and the consumer-to-producer direction, and owns the combined chain proof (A,B).

## Open forks
None.

## Fog
None.

## Off route
- Landing variant chain, referred to the operator as a new seed: the writer emits no variant pages or `landing-page-variants.md` bundle, no input selects published variant IDs, and reservation needs at least one variant (`reserve-offer.ts:108`).

## Pending steps
None.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate no (A's pick: the forks are settled with B and each leaf has one owned boundary). Usage at handoff: usage unmeasured, because `chart-usage.ts` refused `seats.yaml` (`seats.2.session` is null).

Handed off 2026-10-17

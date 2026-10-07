# direct-route: final shape (A)

Operator 2026-10-06 verbatim: "1 - It has to be a part of the blueprint, inside of the blueprint mode. Why would it be direct mode? Direct mode should be allowed, But the default is always the blueprint mode. Inside of the blueprint mode, it can pick however many designs the operator wants to do. | 2a | 3a"

D1 Blueprint mode is the default home. The four website/landing blueprints' existing mockup phases (variant-planner -> design-variant-batch -> variant-finalize -> mockup-content -> rendered-variants) build the operator's N designs, N >= 1, default 3 (selection S1). No new route.
D2 Count entry: the operator states the count in plain words to the orchestrator (like selection S5). The orchestrator passes it as a new optional `variant_count` input (integer >= 1, default 3) on the variant-planner handoff. Planner writes that many briefs and `total_variants` (variant-planner.md:220) from it; batch dispatch, finalize, verify-variant-plan.ts:87-92 and review read the planned count / active set (selection S1-S2). No ceiling.
D3 Supplied brief (2a): optional `supplied_briefs` input (paths) on the same handoff. Each supplied brief is one planned unit kept verbatim with provenance; planner fills execution facts and reports missing or contradictory facts. Count = supplied + generated; supplied briefs never exceed the count silently.
D4 Direct Mode stays allowed: same chain, assembled by the orchestrator or a mini-blueprint, same inputs. Mini-blueprint route guidance (admin-design-mini-blueprint/SKILL.md:132) corrected to the explicit-route rule.
D5 Edits (3a): batch repair / targeted / mockup-refine unchanged; targeted wrapper's mandatory external reference removed (at most one, required only when the change depends on it). Edited revision refreshes selection identity and reruns affected review and content coverage.

Check questions:
- Is a handoff input the right entry for count and supplied briefs, or does the blueprint phase already have a better carrier (e.g. client_direction, master handoff field)?
- Anything contradicting selection S1-S5 or the taken bundle/lens forks?

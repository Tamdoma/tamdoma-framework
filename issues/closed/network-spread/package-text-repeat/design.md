# Design: package-text-repeat

## Binding decisions, verbatim

From issues/chart/network-spread/forks/design-axes.md, Taken (Q3; Q1 and Q2 excluded):

Q3: a deterministic cross-site comparison of package-authored literal sentences, renderer bindings and interface labels excluded, at the design-lane gate that holds sibling packages; findings route to the package owner (A,B,C).
Rejected: extending content-verify to packages (packages do not exist there); a ban list of stock phrases (catches only today's wording).

Correction 2026-11-03 after implementer leaf review (slots/leaf-review-C.md package 2-3, slots/leaf-review-B.md F4-F5), A's pick under autopilot: the comparison is one network-wide pass after all site packages of a round are saved (site designs dispatch in parallel, so a per-site sibling read races); the sibling boundary is the network's site package directories; sentence normalization reuses `normalizeSentence` from verify-network.ts, never `pageSentences` (it strips footers); binding stripping reuses `PAGE_KIND_BINDINGS` / `BindingSet` and the binding target map in .claude/skills/_shared/libraries/site-design.ts; the refusal rule joins the shared rule definition (sitePackageRules / SITE_PACKAGE_RULES) so site-design.md, site-design-repair.md and the checker agree.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: proof is the real `check-site-design.ts` network pass over hand-written packages in a temporary network directory; writer, repair and checker share the one rule definition checked by check-design-instructions.ts; no model call.

## Leaf architecture

- Owned: .claude/skills/_shared/scripts/check-site-design.ts (network mode and sentence-repeat rule), .claude/skills/_shared/libraries/site-design.ts (rule entry), units/site-design.md and repairs/site-design-repair.md rule block, the design-satellite-homepage SKILL.md step that runs the network pass after the parallel site dispatches and routes refused sites to repair.
- Reused: `normalizeSentence` (verify-network.ts; export it if not exported), binding sets from site-design.ts, the gate's existing violation output and site-design repair routing.
- State altered: none stored; a new refusal. Consumers: site-design repair mode (reads gate violations), the satellite fixture spine `chain-per-site-design-check`.
- Interface-label boundary: a compared sentence has at least four words and ends with sentence punctuation; the same rule text appears once in the shared rule definition.
- Open for the plan: where the network pass sits among the design skill's existing closing steps (after the parallel dispatch wait, before the phase records completion).

# Slot B blind notes: same-workspace-call

## Pick, reason and cost

**D1: Pick (a), a checked one-level same-workspace call/return.** It preserves the existing sequence: audit, approved fixes, verified consumption, excursion summary approval, then indexing. It also keeps one implementation of remediation. Route (b) is the cheapest change, but achieves that price by removing those workflow guarantees. Route (c) keeps the sequence but distributes the same remediation contract across four blueprints. My recommendation is a lifetime engineering judgment, not a claim that more state machinery is inherently simpler.

The cost of (a) is substantial: execution-state isolation, recovery-aware storage, safe replacement under locks, preservation of callee evidence, abort semantics, and interruption tests. A two-file rename pair is not the complete implementation. Scope it to the existing single frame and sequential calls. No nested calls or general subprocess engine.

The June design's two constraints cannot both survive: it required same-workspace return while forbidding hook-state/enforcement changes. The manual tuple restore was never proven and is now refused. Choosing (a) explicitly revises that implementation constraint to preserve the intended behavior. History establishes the behavior to value, not proof that the old design worked.

## Rejected options

- **O1: Reject (b) as the default.** It removes the collision with the smallest runtime and test burden. It is defensible if the operator now prefers an audit-only builder followed by a separate remediation walk. However, indexing can run before fixes, there is no mid-walk return, and the caller no longer has its excursion summary approval gate. The operator must remember and select the later walk. This transfers work and omission risk to every affected run. It also requires removing obsolete return-gate and handoff contracts, not merely deleting the call phase. The current intake permits a protocol alternative, so this is an available product decision, not forbidden by history. I rank it below (a) because it drops established function.
- **O2: Reject (c).** It avoids new call state and retains fixes-before-indexing. Its cost repeats across all three caller phase sequences, handoffs, gates and contracts, alongside the standalone callee. Redirect-continuity attachment and the EmDash branch add continuing synchronization work. Referencing existing prose reduces text duplication but does not eliminate duplicated phase structure or integration checks. For this existing reusable workflow, that lifetime cost exceeds a bounded call primitive in my judgment. My initial opening-map preference for inline phases underestimated the prior reuse requirement.

## Evidence

All evidence read **2026-10-21**. Paths are relative to the framework root.

- **E1, operator:** `issues/chart/seo-fix-call/INTAKE.md`, Expected behavior and Urgency. The report accepts working return or an explicit handling protocol, and describes Direct-mode remediation as a workaround that loses callee tracking.
- **E2, better-than-training:** `e9beae750:issues/open/switch-workspace-blueprint/planning/plan.md`, Scope at `:19-20`, Non-Goals at `:24-27`, Decision sections 3, 6 and 7 at `:108`, `:133`, `:157`. These establish return/reuse, the old no-hook-change constraint, and the rejected later-walk alternative. `afe70c7c6`, new `validate-progression-tuple.ts:1-15`, blocks direct tuple changes. Neither proves historical end-to-end correctness.
- **E3, better-than-training:** `.claude/workspaces/website/blueprints/local-business-website.md:271-279`, `ecommerce-website.md:253-261`, `national-brand-website.md:255-263`. Each places the fix call immediately before indexing. Their return-gate contracts are at `:1622`, `:1497`, `:1590` respectively.
- **E4, better-than-training:** `.claude/workspaces/website/blueprints/technical-seo-fix.md`, frontmatter `:10-40`, Phase Intent `:84-130`, EmDash branch `:180`. Five tracked outcomes, redirect attachment, PASS before applied consumption, and content-fix requirements are real integration obligations.
- **E5, better-than-training:** `.claude/hooks/infrastructure/hook-state-core.ts:566-614`, HookStateData and storage paths; `:747-771`, backup recovery; `:806-825`, persistence; `:927-942`, strict mutation. `.claude/hooks/infrastructure/hook-state-checkpoint.ts:569-596`, withProgression. State extends beyond the tuple and the outer writer persists its in-memory object after a callback.
- **E6, model-knowledge:** D1 and the comparative lifetime costs are engineering judgments based on E1–E5. No timing, price estimate or failure reproduction was measured for this fork.

## Pitfalls and what removes them

- **R1: Stale object overwrites restored bytes.** Do not swap files inside an ordinary strict-mutation callback and then allow its trailing persistence. A replacement-aware primitive and tests after the full command returns remove this failure (E5).
- **R2: Torn transition or wrong backup recovery.** Associate the live state set, backup and durable transition stage with the correct execution. Test interruption at each state-install/restore boundary and corrupt-live-file recovery. A lock alone cannot recover a crash (E5).
- **R3: Callee evidence disappears on return.** Define where completed/aborted callee state, step-commit identities and late lifecycle events belong. Preserve inspectable evidence and demonstrate safe resume or explicitly rule resume out. Restoring old caller bytes alone does not settle this (E5).
- **R4: Correct tuple, wrong workflow outcome.** Require real caller scenarios covering all three builders, approval, skip, abort and verification failure, preserving extension selections and the final summary gate. No applied consumer record before verification PASS and no indexing before the caller gate resolves (E3–E4).

## Question the fork does not ask

**Q2:** On same-workspace abort, must the callee be resumable later, or is an inspectable aborted record sufficient? Resumability determines additional storage and transition obligations. The choice should be fixed in the leaf contract before estimating or implementing (a).

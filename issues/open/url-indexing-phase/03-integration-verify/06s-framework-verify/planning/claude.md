# Position

This leaf must stay disciplined: it is a *verification* phase, not a second chance to add behavior. Its whole value is running the existing framework gates (`hooks:verify`, `skills:scan`, handoff-schema/Phase-Contract validation, the leaf-02 sitemap host check, the skill's test suite) across the combined change set and proving they are green together. The one rule that keeps it from sprawling: when a defect surfaces, fix it in the surface owned by the leaf that introduced it (the skill, dev-build-astro, or the specific blueprint), and if a "fix" would require new behavior, stop and route back to planning instead of widening this leaf.

The highest-yield checks are the cross-cutting ones that per-leaf acceptance can't see: the validator's blueprint phase-continuity check across each re-pointed handoff, and PCC id uniqueness within each blueprint after the inserts.

# Recommended Direction

1. Run, in order: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run skills:scan`, then the handoff-schema/Phase-Contract validation for the three new transitions, the leaf-02 sitemap host check, and the `dev-index-urls` test suite.
2. Triage any failure to its owning leaf surface; fix there; re-run.
3. Hold the line on scope: integration-surfaced fixes only.
4. Report a single green pass as the series' end-to-end proof.

# Risks

- **Scope creep (highest).** An integration pass that starts "improving" things. Mitigation: the new-behavior-stops-and-routes-back rule.
- **Hidden cross-leaf desync.** A renumbered Phase Index that desyncs a Skill Assignments or Handoffs row in one blueprint. Mitigation: rely on `hooks:verify` + phase-continuity validation, not eyeballing.
- **PCC id collision.** Two leaves independently picking the same number is impossible (disjoint namespaces/files), but an in-file collision is possible. Mitigation: Phase-Contract validation per blueprint.

# Simpler Alternative

Skip a dedicated integration leaf and trust per-leaf acceptance. Rejected: cross-cutting validation (phase continuity, PCC uniqueness, combined `hooks:verify`) is exactly what per-leaf passes miss; a single global proof is cheap insurance for a shared-lifecycle change.

# Checklist

- [ ] `hooks:typecheck`, `hooks:verify`, `skills:scan` green.
- [ ] Handoff-schema + Phase-Contract validation green for all three blueprints.
- [ ] Leaf-02 sitemap host check + `dev-index-urls` test suite green.
- [ ] Integration-surfaced fixes routed to owning leaves; no new behavior.

## Rebuttal Addendum

Pending the peer (Codex) independent position.

## Addendum Log

- 2026-06-25: Initial independent planning position written against the materialized `plan.md` (post-grill). Peer `codex.md` and both rebuttal addendums pending; leaf remains `P-draft`.

# Position

This leaf must stay disciplined: it is a *verification* phase, not a second chance to add behavior. Its whole value is running the existing framework gates (`hooks:verify`, `skills:scan`, handoff-schema/Phase-Contract validation, the leaf-02 sitemap host check, the skill's test suite) across the combined change set and proving they are green together. The one rule that keeps it from sprawling: when a defect surfaces, fix it in the surface owned by the leaf that introduced it (the skill, dev-build-astro, or the specific blueprint), and if a "fix" would require new behavior, stop and route back to planning instead of widening this leaf.

The highest-yield checks are the cross-cutting ones that per-leaf acceptance can't see: the validator's blueprint phase-continuity check across each re-pointed handoff, and PCC id uniqueness within each blueprint after the inserts.

# Recommended Direction

1. Run `bun run framework:verify` as the single composed gate. It already chains `hooks:verify` (typecheck + skill-shape + handoff-schema self-tests), `contracts:verify`, `skills:scan`, `sections:scan`, `validators:verify-secret-env`, and `test:index-urls-runner` — i.e. the whole change set in one pass. Then add the only acceptance item it does not contain: the leaf-02 sitemap host check (inspect an emitted build's `sitemap.xml` host).
2. Triage any failure to its owning leaf surface; fix there; re-run.
3. Hold the line on scope: integration-surfaced fixes only.
4. Report a single green pass as the series' end-to-end proof.

# Risks

- **Scope creep (highest).** An integration pass that starts "improving" things. Mitigation: the new-behavior-stops-and-routes-back rule.
- **Hidden cross-leaf desync.** A renumbered Phase Index that desyncs a Skill Assignments or Handoffs row in one blueprint. Mitigation: rely on `hooks:verify` + phase-continuity validation, not eyeballing.
- **PCC id collision.** Two leaves independently picking the same number is impossible (disjoint namespaces/files), but an in-file collision is possible. Mitigation: Phase-Contract validation per blueprint.
- **Operator `.env.example` request (scope + convention).** Adding an empty `MONKEY_INDEXER_API_KEY` to a committed `.env.example` is out-of-scope new behavior for a verification-only leaf, and it conflicts with the env-name-only convention that `bun run validators:verify-secret-env` enforces and that the parent seed already resolved with the operator (`.claude/docs/secret-env-operator-setup.md`; skill binds via `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")` in `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210`). Mitigation: do not add it here; if the operator wants to override the convention, route it to a separate new issue.

# Simpler Alternative

Skip a dedicated integration leaf and trust per-leaf acceptance. Rejected: cross-cutting validation (phase continuity, PCC uniqueness, combined `hooks:verify`) is exactly what per-leaf passes miss; a single global proof is cheap insurance for a shared-lifecycle change.

# Checklist

- [ ] `bun run framework:verify` green end-to-end (the composed gate).
- [ ] `hooks:typecheck`, `hooks:verify`, `skills:scan`/`sections:scan` green.
- [ ] Handoff-schema + Phase-Contract validation (`contracts:verify`) green for all three blueprints.
- [ ] `validators:verify-secret-env` green; credential stays name-only (no committed `.env.example`).
- [ ] Leaf-02 sitemap host check + `dev-index-urls` test suite (`test:index-urls-runner`) green.
- [ ] Integration-surfaced fixes routed to owning leaves; no new behavior.

## Rebuttal Addendum

Codex's independent position and mine converge on the load-bearing decision: one umbrella gate, `bun run framework:verify`, as the composed proof; the leaf-02 sitemap host check as the only separate acceptance item; all fixes routed to the surface owned by the leaf that introduced them; and no new behavior. I confirmed the umbrella claim against the live script — `framework:verify` is a single `&&` chain that runs `hooks:verify`, `contracts:verify`, `skills:scan`, `sections:scan`, `validators:verify-secret-env`, and `test:index-urls-runner` in sequence (`package.json`). So I am not contesting Codex's shape; I accept three of its refinements and sharpen one gap it left open.

- **Concede — name the blueprint file family.** Codex routes blueprint failures to the affected file under `.claude/workspaces/website/blueprints/`, which is more concrete than my "the specific blueprint." The three wired blueprints are live files: `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, and `.claude/workspaces/website/blueprints/national-brand-website.md` (the three `*-wiring` leaves now at `D-merge`). Synthesis should carry the explicit path so triage names a file, not a concept.
- **Concede — the `issue-series-structure.md` anchor does not resolve.** Codex is right that the anchor my `plan.md` and this file list is absent from the checkout; a glob for it returns nothing. It is a template-prescribed anchor (the Locked Series Leaf Issue Template mandates the line), not an invented one — but a prescribed anchor that resolves to no live file is still a Doc/Code Tension, and synthesis must not lean on it for routing evidence. `issues/open/url-indexing-phase/SERIES.md` is the live structural reference and is sufficient.
- **Concede — do not conflate handoff-schema with Phase-Contract validation.** My checklist line "Handoff-schema + Phase-Contract validation (`contracts:verify`)" blurs two gates. In the live chain, handoff-schema is exercised by the `test-handoff-schema-*` self-tests under `hooks:verify` -> `hooks:selftest`, while Phase Contract coverage is `contracts:verify` -> `contracts-verify.ts` (`package.json`). Both run inside `framework:verify`, but they are distinct checks owned by different scripts; synthesis should split the checklist line so a failure points at the right gate.
- **Sharpen — a pre-existing, unrelated `framework:verify` red is a Blocked condition, not in-scope repair.** Codex says unrelated framework failures "should not expand this leaf unless they block proving the URL-indexing integration result." Because the gate is a single `&&` chain (`package.json`), any red anywhere fails the whole run, so an unrelated pre-existing failure necessarily blocks the green proof while being out of scope to fix here. That case is neither "fix it" nor "ignore it": it is `Status: Blocked` / `Blocked by:` recorded in `plan.md` and routed to a separate issue — the same discipline the leaf already mandates for new behavior. Synthesis should make this explicit so the verifier does not quietly absorb an unrelated framework repair just to force the chain green.

No user decision is required from my side; these are precision-and-routing refinements that strengthen Codex's already-correct shape.

## Addendum Log

- 2026-06-25: Initial independent planning position written against the materialized `plan.md` (post-grill). Peer `codex.md` and both rebuttal addendums pending; leaf remains `P-draft`.
- 2026-06-26: Refreshed against live grounding — centered on `bun run framework:verify`, added the credential-convention scope risk and the operator `.env.example` divergence. No rebuttal exists yet, so no reset needed; leaf stays `P-draft`.
- 2026-06-26: Rebuttal addendum written against Codex's independent position. Converges on the `framework:verify` umbrella gate; concedes three refinements (name the blueprint file family, the absent `issue-series-structure.md` anchor, the handoff-schema vs Phase-Contract split) and sharpens the pre-existing-unrelated-red case into a Blocked posture. Codex still owes its rebuttal addendum, so the leaf stays `P-draft`.

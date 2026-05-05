# Position

**Binding correction prefix.** This skill is net-new and MUST be created through `meta-create-skill` per the framework Skill Creation Standard documented in `issues/satellite-network/SERIES.md`. Do not hand-author the SKILL.md, the subroutine partition tree, or the scaffolding (`scripts/.gitkeep`, `kit/quickref.md`). The implementation phase spawns `meta-create-skill` exactly once with the handoff bundle locked at synthesis. Direct authoring is permitted only for the skill-internal data files (`data/cadence-defaults.json`) and the contract files (`kit/drip-suggestions.schema.json`, `kit/drip-schedule.schema.json`). Any subroutine structural revision after creation goes through `meta-update-skill-subroutines`. Cross-leaf changes to Leaf 1's schemas, Leaf 2's persona data, Leaf 5's verification contract, Leaf 9's audit surface, and Leaf 13's risk-register defaults all flow through coordination asks filed under each peer's Review Addendum — never via silent edits.

The plan is fundamentally sound. The seed's "fully LLM-automatable end-to-end" plus determinism plus calendar-collision triple-constraint is correctly captured, and the choice to split this leaf as a *suggestion engine* with the future drafting work pushed to a separate skill is the right boundary. The five suggestion classes map cleanly to five `mapping/` subroutines and the cross-site coupling is correctly isolated to the new-article calendar grid. The 7-step implementation contract is correct.

That said, the plan as written has six material gaps that must be closed before implementation, plus six smaller missing primitives. I detail them below.

# Recommended Direction

Lock the plan with these six corrections folded in:

1. **Make the canonical-form serializer a coordination ask, not a per-skill utility.** The plan currently puts `scripts/canonical-json.ts` inside this skill. Determinism guarantees of this kind are framework-wide concerns — the persona generator (Leaf 2), the audit (Leaf 9), and the future drip drafting skill all need the same byte-for-byte JSON serialization. File a coordination ask against the foundation (Leaf 1) to land a shared `.claude/shared/utils/canonical-json.ts` utility, and have this skill reference it. One canonical implementation, not three near-duplicates that drift.

2. **The frozen-clock argument needs an explicit "audit replay" mode in addition to its default behavior.** The plan describes `--at <ISO8601>` defaulting to `last_run + cadence` or `today 00:00 UTC`. Add a third explicit mode: `--replay <run_id>` that loads the frozen-clock and seed from a prior log entry and re-runs against the current ledger. This is the operator's only path to verify "did the engine actually produce the schedule it claimed to produce" without rebuilding the inputs by hand. The audit log already captures `run_id`; this just turns it into a replayable handle.

3. **The push-forward collision policy needs a bounded-retry escape.** The plan picks push-forward as the deterministic resolution. What it does not specify: what happens when push-forward exhausts the planning horizon (a pathological case with 30 sites in a 90-day horizon at the lower 14-day cadence band — every day is claimed, and the next site has nowhere to go). Add explicit semantics: if push-forward exceeds the horizon, the engine emits a hard validation failure with `reason: calendar_horizon_overflow`, names the offending site, and refuses to write. The operator's resolution path is to extend the planning horizon or thin the network. Do not silently push past the horizon.

4. **The `cross_link_mode != off` interlinking suggestion has an unstated pairing-fairness constraint.** The plan says "which two sites in the network should reference each other this month". With N sites and one pair per month, the same site will dominate the pairings if the algorithm doesn't track pairing history. Add a `prep/load-interlink-history` subroutine and a fairness rule: every site should appear in roughly the same number of pairings over a rolling 6-month window. Without this, the largest sites or the alphabetically-first sites end up with all the interlinks.

5. **The voice-drift seed compatibility table location is decided wrong in the plan's Decision Framing.** The plan defaults to "Leaf 2 owns the table". Reverse this: the table is consumed by this engine alone (no other leaf reads it), and storing it in Leaf 2 makes the persona generator carry knowledge it does not use. Own the table here, in `data/voice-drift-archetype-compatibility.json`, and have Leaf 2's coordination ask be only "expose the persona's `brand_archetype` field as part of the persona artifact" — which it already does. This shrinks the cross-leaf coordination footprint.

6. **The dilutor-refresh `verified: false` flag needs a consumer contract.** The plan states the future drafting skill is responsible for live-verifying candidates before swap. What the plan does not specify: what the drafting skill does when none of the 3 candidates verify live. Default contract proposal: the drafting skill re-invokes this engine with `--regenerate-dilutor-swap site=<id>` to get a fresh 3-candidate list (with the failed URLs added to a permanent skip list). Document this re-invocation contract in `kit/quickref.md` and in the JSON schema's description fields so the future drafting skill has an unambiguous escape hatch.

# Risks

1. **Determinism rot via library updates.** The byte-for-byte determinism guarantee depends on the canonical-form serializer plus every dependency that touches the JSON path producing identical bytes across versions. A `bun` minor-version bump or a JSON-related dep update can silently break this. Mitigation: add a determinism CI check that runs the fixture suite on every PR and compares against a checked-in golden output.

2. **Cross-leaf coordination ask drift.** The plan files asks against five other leaves. If any of those leaves complete and merge before this leaf's implementation phase fires, the asks risk being missed (the merged leaf is no longer in active consult-issue state). Mitigation: file the asks during planning synthesis (i.e., immediately), not during implementation. The implementation phase's coordination-ask checklist becomes a verification step ("are the schemas / data files actually present?") rather than a creation step.

3. **The 90-day planning horizon is fragile against network mutation.** Adding or removing a site mid-horizon will (per the seed-sorted iteration) leave the surviving sites' calendar dates stable, but it will also leave gaps (when a site is removed) or push the new site into whatever days remain (when one is added). Operators will be surprised when the new site ends up clustered at the tail of the horizon. Mitigation: document this behavior explicitly in `kit/quickref.md` and add a `mapping/suggest-new-article` log line when a site is added mid-horizon.

4. **Voice-drift compatibility table coverage gaps.** Not every `(brand_archetype, voice_seed)` pair will be in the table at v1. If the engine encounters an uncovered archetype, it has no fallback. Mitigation: ship a default `compatible_with_all_archetypes: true` seed bucket so the engine always has at least one safe choice; log when fallback is used.

5. **Push-forward bias toward early-iterated sites.** The seed-sorted iteration is deterministic, but it systematically advantages the first-iterated site (it gets its preferred date; later sites get pushed). Over many quarters, this becomes visible in the calendar. Mitigation: add a per-quarter site-rotation step where the iteration order is `(network_seed, quarter_index, site_id)` rather than just `(network_seed, site_id)`. The seed stays the same; the rotation distributes the bias across quarters.

6. **The `09-maintenance/` per-site folder is one more thing for tear-down (Leaf 16) to know about.** Leaf 16 has to enumerate all per-site folders to archive. If this leaf adds `09-maintenance/` after Leaf 16's plan is locked, tear-down may miss it. Mitigation: file the coordination ask against Leaf 16 in addition to the five already listed (so the per-site folder enumeration is updated in one place).

7. **The "frozen-clock" name is misleading.** It implies time stops. What's actually happening is the engine accepts an explicit reference timestamp. Operator-facing docs should call this `--reference-date` or `--planning-anchor` and reserve "frozen-clock" for the engine-internal log field name.

8. **Disable-model-invocation true means the operator-callable wrapper is the only path.** If the wrapper is buggy (wrong env loading, wrong network resolution), the engine becomes uninvokable through normal operator flow. Mitigation: the wrapper should be the smallest possible thing — read env, resolve network, spawn the skill. Test the wrapper independently in the smoke suite.

# Simpler Alternative

If implementation pressure forces a v0.5 cut:

- Ship only `phases/per-network`, `phases/per-site`, `prep/load-network-config`, `prep/load-ledger`, `prep/load-persona-state`, `mapping/suggest-new-article`, `validation/post-suggest`, and `finalize/atomic-write-per-site`.
- Defer the four other `mapping/suggest-*` subroutines (refresh, interlinking, voice-drift, dilutor-refresh).
- Defer `phases/dry-run`, `prep/load-drip-history`, `prep/build-calendar-grid`, `analytics/summarize-run`.
- Keep the byte-for-byte determinism guarantee. Keep the calendar-collision invariant. Keep the validation gates that apply to new-article only.

This still gives the status report the most-visible suggestion class (next article topics + dates) and leaves the other four as `null` arrays in `drip-suggestions.json` per the schema's defaults. It is *not* the final ship, but it lets the integration test (Leaf 13 consumes Leaf 15's output) pass while the four deferred suggestion classes land in v1.

What I do NOT recommend cutting: the canonical-form serializer (without it, determinism rots immediately), the cross-leaf coordination asks (without them, the integration tests on Leaf 13 will fail at merge time), or the validation gates (without them, calendar collisions reach the status report and the operator cannot trust the schedule).

# Checklist

Treat this as the consultant's smallest-safe-fix rewrite of the plan's checklist. Items prefixed `+` are additions; items prefixed `~` are corrections to existing items.

Workstream A — Skill creation:

- [ ] (locked from plan) Lock skill name, lock handoff JSON, spawn `meta-create-skill`, verify SKILL.md frontmatter and scaffolding.
- [+] Verify the handoff's `description` field is exactly between 40 and 80 words after final synthesis edits.
- [+] Verify `disable-model-invocation: true` is correct for this skill (the alternative — model-invocable engine — would let the LLM auto-trigger drip suggestions, which is wrong for an operator-controlled cadence engine).

Workstream B — Direct-authored companions:

- [~] Replace "author the canonical-form serializer at `scripts/canonical-json.ts`" with "consume the shared `.claude/shared/utils/canonical-json.ts` utility per the coordination ask filed against Leaf 1". Add a fallback step: if the shared utility is not yet landed at implementation start, this skill ships a local copy and a TODO to migrate.
- [+] Author `data/voice-drift-archetype-compatibility.json` (the compatibility table moved from Leaf 2 per Recommended Direction #5).
- [+] Author the bounded-retry semantics for push-forward in the schema's description field for `drip-schedule.json` so the contract is discoverable.

Workstream C — Cross-leaf coordination asks:

- [+] File coordination ask against Leaf 16 (`network-tear-down`): `09-maintenance/` is one more per-site folder to archive on tear-down.
- [+] File coordination ask against Leaf 1 for the shared canonical-JSON utility at `.claude/shared/utils/canonical-json.ts`.
- [~] Trim the Leaf 2 ask to "expose `brand_archetype` as a stable persona field" (no compatibility table ownership).

Workstream D — Subroutine bodies:

- [+] Add `prep/load-interlink-history` to the handoff (per Recommended Direction #4 — pairing fairness).
- [+] Verify `mapping/suggest-interlinking` enforces pairing fairness across a rolling 6-month window.
- [+] Verify the iteration order is `(network_seed, quarter_index, site_id)` not just `(network_seed, site_id)` so push-forward bias rotates per quarter.
- [+] Verify the engine emits a hard validation failure with `reason: calendar_horizon_overflow` when push-forward exhausts the horizon, naming the offending site.
- [+] Verify `mapping/suggest-voice-drift` falls back to the `compatible_with_all_archetypes` bucket when the per-archetype lookup misses, and logs the fallback.
- [+] Add `phases/replay` (or extend `phases/per-network` with a `--replay <run_id>` mode) per Recommended Direction #2.
- [+] Add `mapping/suggest-dilutor-refresh` semantics for `--regenerate-dilutor-swap site=<id>` re-invocation per Recommended Direction #6.

Workstream E — End-to-end smoke:

- [+] Smoke test for `--replay <run_id>` against a fixture log entry; assert the replayed schedule matches the original byte-for-byte.
- [+] Smoke test for the calendar-horizon-overflow case: 30-site fixture with 90-day horizon at 14-day cadence; assert the engine refuses to write and names the offending site.
- [+] Smoke test for interlinking pairing fairness: run the engine 6 times against a 6-site fixture (one per month); assert every site appears in 1-2 pairings, no site dominates.
- [+] Smoke test for the canonical-JSON serializer: same logical input from a `Map` vs an `Object` literal vs a `Record` produces identical bytes.

Workstream F — Documentation:

- [~] Replace `frozen-clock` operator-facing terminology with `--reference-date` per Risk #7. Reserve `frozen-clock` for the internal log field name only.
- [+] Document the `--regenerate-dilutor-swap site=<id>` re-invocation contract in `kit/quickref.md` and in `drip-suggestions.schema.json`'s `dilutor_refresh.description`.
- [+] Document the mid-horizon network-mutation behavior (added sites cluster at the tail; removed sites leave gaps) per Risk #3.

# Rebuttal Addendum

Pending rebuttal of Codex's independent planning position. Claude must read `planning/codex.md`'s independent position only — not Codex's rebuttal addendum — before writing this section.

# Addendum Log

- Independent planning position written from `planning/plan.md` plus the satellite-network seed (lines 353-363, 570-579) and the SERIES.md Skill Creation Standard. Did not read `planning/codex.md` per the consult-issue protocol.
- Six binding corrections proposed, six smaller missing primitives identified, eight risks logged, simpler v0.5 cut described.
- Key corrections: shared canonical-JSON utility (not per-skill), `--replay` mode, push-forward bounded-retry, pairing fairness for interlinking, voice-drift compatibility table owned here (not in Leaf 2), dilutor-refresh re-invocation contract.

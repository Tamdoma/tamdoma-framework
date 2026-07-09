# Position

The codebase has already ruled on the core question. `provision.md:98` explicitly reserves `MOCKUP_HOST_UNREACHABLE` for the HTTPS probe and forbids mapping a different failure onto it — publish Step 5's `cause: other` mapping (`publish.md:70`) is the last surviving violation of a reservation the skill itself declared. So this leaf is not introducing a design philosophy; it is finishing an existing one. That settles the top fork (new top-level code, not a new cause): a cause-level split would keep the word "UNREACHABLE" in every report about a host that answered, and the skill's own precedent treats *code identity* as the reservation boundary. The mechanics are friendly: the inventory is a const array with a derived union type (`connector-halt-codes.ts:1-13`), and `verify-connector-fixtures.ts:372` mechanically fails if SKILL.md omits any code — the only unguarded surface is subroutine prose, which the checklist's grep covers. A repo-wide grep run during this planning pass verifies the deferred assumptions: the only code consumers of the halt-code set are the inventory itself and `verify-connector-fixtures.ts:18`, which imports the const array and iterates it — additions are non-breaking, and no consumer pattern-matches on the code set (`verify-connector-fixtures.ts:372`). The same grep confirms `publish.md:70` is the *only* identity-tier use of `MOCKUP_HOST_UNREACHABLE` in the repo; every other mention (`doctor.md:68`, `provision.md:98`, `SKILL.md:113`, `probe-mockup-host.ts:8`, `reference-index.md:141`) is reachability-tier and stays correct unchanged.

# Recommended Direction

`MOCKUP_CONTENT_NOT_SERVED`, one code for both identity-tier shapes (404 on the fetched path *and* served-bytes mismatch), with the distinction carried in halt context: `{ url, status, expected_marker, miss_class? }`. One code because the operator's first action is identical — open the serving contract, read the miss class — and because two codes would force Step 5 to classify a failure it cannot always distinguish (a wrong-content 200 and a 404 both mean "the host is not fronting my upload"). The miss-class header must be optional context: it is the lens series leaf 02p's contract and will be absent against older Worker deployments; a halt that requires it would couple the connector's correctness to the other repo's deploy order. Name choice: `MOCKUP_CONTENT_NOT_SERVED` over `MOCKUP_IDENTITY_MISMATCH` — halt codes in this inventory name observables (`UPLOAD_COMMAND_UNAVAILABLE`, `MISSING_APPLIED_ANNOTATIONS`), not contract tiers, and an operator greps for what they saw.

# Risks

- Prose sweep completeness: SKILL.md's table row is fixture-guarded, but the two-tier liveness invariant bullet (`SKILL.md:129`) describes the identity tier in prose without naming its halt — after the change it is the natural place the new code's tier is defined, and it sits outside the `:372` check's table scope only by luck of substring matching; treat it as a named sweep target, not a maybe. The sweep result from this pass: `publish.md:70` is the only mapping to rewrite, `SKILL.md:129` is the only tier-prose surface to extend.
- Fixture reach — resolved during this pass: the runner's covered halt paths (`verify-connector-fixtures.ts:11-13`) do not include the publish identity round-trip gate. Adding coverage is therefore a definite small addition, not a conditional: one pure gate function in the runner's existing style (body-contains-marker → `{ ok: true } | { ok: false, halt }`) plus an `expectHalt` fixture (`verify-connector-fixtures.ts:236`). Don't bolt on a new harness.
- Downstream consumers — verified during this pass: the repo-wide grep found no pattern-matching consumer of the halt-code set; the only importers are the inventory and the fixture runner, which iterates the array (`verify-connector-fixtures.ts:18,372`). Additions are non-breaking. Keep a re-run of this grep as a cheap pre-merge assertion in case a consumer lands between planning and merge.
- Cross-repo naming echo: leaf 01's guide will describe the same failure; the guide should reference this code by name once it exists — coordinate wording at check time (both leaves are in the same phase, so this is a merge-order note, not a blocker).

# Simpler Alternative

Keep the code, add a distinct cause (`content`) to the probe taxonomy and Step 5's mapping. Smallest diff (no inventory change, no SKILL.md row), but it contradicts `provision.md:98`'s reservation rationale, leaves "UNREACHABLE" in reports about reachable hosts, and pollutes `probe-mockup-host.ts`'s HTTPS-layer taxonomy with a non-probe classification. Reject: the diff saved is a table row and an array entry; the mislabel it preserves is the whole point of the leaf.

# Checklist

- [ ] Add `MOCKUP_CONTENT_NOT_SERVED` to `CONNECTOR_HALT_CODES` (mockup-host group position).
- [ ] SKILL.md row: meaning + operator action referencing the serving contract and optional miss-class context.
- [ ] publish.md Step 5: new mapping, context contract `{ url, status, expected_marker, miss_class? }`, `cause: other` language removed.
- [ ] Sweep targets (verified list from planning grep): rewrite `publish.md:70`; extend the two-tier liveness invariant bullet `SKILL.md:129` to name the new code as the identity tier's halt; re-grep at implementation time to catch drift.
- [ ] Fixture: inventory check green; add a publish identity-gate pure function in the runner's existing gate style plus an `expectHalt` fixture — the gate is not currently modeled (`verify-connector-fixtures.ts:11-13`).
- [ ] Pre-merge re-run of the repo-wide consumer grep (verified clean at planning time — only the inventory and fixture runner touch the code set).
- [ ] Post-change assertion: `provision.md:98`'s reservation statement is globally true.

## Rebuttal Addendum

Codex's independent position and mine converge on every fork the brief framed: `MOCKUP_CONTENT_NOT_SERVED` as one new top-level code, no cause-level split, one code for both 404 and wrong-bytes, miss-class header as optional context, fixture-runner extension in the runner's own style. This rebuttal therefore weighs the deltas, not the direction.

Where Codex is stronger — adopt:

- The three-case fixture shape (pass, missing content, mismatched content) is more complete than my single `expectHalt` fixture; the gate function should cover all three, matching the runner's existing gate style (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:236`).
- Naming the verification entry point concretely: `bun run test:lens-connector` is the wired package script — verified live (`package.json:33`). My checklist said "run the fixture runner"; Codex's command is the correct operator-facing form.
- Rejecting the prose-only remap as its own named simpler-alternative (with the reason that the bug is a mapping bug and the mapping has no failing test today) is a cleaner argument than mine, which only rejected the cause-level split.

Where Codex needs tightening:

- **Mismatch-class taxonomy risk.** Codex's context contract adds a connector-authored `mismatch class` field alongside `status` and the optional `X-Lens-Mockups-Miss`. That is a third classification surface for the same fact: `status` already separates not-found from wrong-content, and the Worker's miss-class header is the authoritative serving-side classification when present (optional per the cross-repo contract, lens leaf 02p). A connector-invented class risks diverging from the Worker's vocabulary the moment leaf 02p lands. Smallest fix: derive any local class purely from `status` (404 → `not_found`, 2xx-with-wrong-bytes → `content_mismatch`) or drop the field and let `status` + optional header carry it — do not mint a taxonomy the connector must then keep aligned with another repo's.
- **The `integrations/lens/**` escape hatch.** Codex's last checklist item permits editing `integrations/lens/**` "unless implementation discovers a direct prose reference that must be synchronized." The series' files-disjoint claim gives everything under `integrations/lens/` to leaf 01 (`plan.md` Constraints And Exclusions), and the planning-pass grep found no identity-tier mention of the halt code there — there is nothing to synchronize. If implementation does find one, the move is to hand it to leaf 01, not to widen this leaf. The escape hatch should be closed, not conditioned.
- **"Served from the wrong surface" in the proposed SKILL.md row.** The round-trip check cannot distinguish "wrong surface" from "wrong content" — it fetches one URL and compares bytes (`publish.md:70`). The row's meaning should claim only what the check observes: host answered, expected content absent or mismatched. Diagnostic speculation belongs in the operator-action column's pointer to the serving contract, not in the meaning.

Net: adopt Codex's fixture shape, verification command, and prose-only-remap rejection into synthesis; tighten the context contract to avoid a third mismatch taxonomy, close the `integrations/lens/**` escape hatch, and narrow the SKILL.md row meaning to the observable.

Round 2 — response to Codex's rebuttal (operator-requested deeper debate):

Codex's rebuttal concedes the three points that mattered most: mandatory (not conditional) fixture coverage via a pure publish identity gate in the runner's `GateResult`/`expectHalt` style with the three cases; the SKILL.md two-tier liveness invariant as a required prose update alongside the table row (`.claude/skills/dev-lens-connector/SKILL.md:129`); and integration-guide coordination as a sibling-leaf merge-order note rather than an edit target — which closes the `integrations/lens/**` escape hatch from its independent checklist. Its closing line yields to the tightened shape wholesale. No new disagreement was introduced, so round 2 raises no counter-arguments; it records what remains for synthesis to settle because Codex's rebuttal answered my independent position, not my round-1 addendum:

- Still open: the `mismatch class` context field from Codex's independent Recommended Direction step 5. Codex's rebuttal neither defends nor withdraws it. My round-1 objection stands — derive any local class from HTTP status alone or drop the field; do not mint a connector-side taxonomy parallel to the Worker's optional `X-Lens-Mockups-Miss` classification.
- Still open: the "served from the wrong surface" wording in Codex's proposed SKILL.md row meaning. Unaddressed in its rebuttal; the row should claim only what the round-trip check observes (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:70`).
- One accuracy note: Codex's rebuttal describes the fixture runner's coverage as including "probe classification, gallery determinism, review-state helpers." The runner's own covered-halt-paths header lists partner YAML, dead mockup host, unprovisioned project, upload availability, manifest, resolve gates, and partial failure (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:11-13`); the broader description overstates the header but does not change the shared conclusion that the publish identity gate is unmodeled.

Both consultants now agree on every fork; the two residual items are wording-level and resolvable in synthesis without a user call.

## Addendum Log

- 2026-07-08: Initial independent planning position written from the materialized brief and live-surface grounding pass.
- 2026-07-09: Position strengthened — deferred assumptions verified against live surfaces: consumer grep clean (fixture runner is the only importer), publish.md:70 confirmed as the sole identity-tier use, SKILL.md:129 named as a sweep target, publish identity gate confirmed unmodeled in the fixture runner.
- 2026-07-09: Rebuttal addendum written against Codex's independent planning position; adopted its fixture shape and verification command, contested the mismatch-class taxonomy, the integrations/lens escape hatch, and the "wrong surface" row wording.
- 2026-07-09: Round 2 rebuttal (operator-requested) written against Codex's rebuttal; recorded Codex's concessions, the two still-open wording items for synthesis, and one fixture-coverage accuracy note.

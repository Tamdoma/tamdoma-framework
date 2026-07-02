# Position

The brief is correct that this is verification-lane parity work plus one deliberate rule relaxation, and the host codebase already provides every primitive needed: a typed finding model, a fixture-driven test harness, a registry reader exposing `contributions[].inputs`/`subroutines`, and a prose runtime contract that is cheap to amend. No new mechanism is justified, and none is needed (`.claude/hooks/tests/test-extension-verify-gates.ts`).

Three grounded observations shape my position:

1. **The merge simulation should be one shared pure function, not two check functions.** The six conflict classes in the brief's Deliverable 1 are all emissions of a single walk: seed the accumulator with the target phase's own `inputs`/`subroutines[]`, then visit extensions in allowlist order and contributions in manifest order, exactly as `extension-composition.md` steps 1–8 describe. Writing "phase-vs-extension", "extension-vs-extension", and "self-conflict" as separate detectors would triplicate the ordering rules and invite drift; one simulation naturally reports all three because the accumulator does not care who put the entry there first — it only knows the prior owner. The finding should name the prior owner (`<phase>` or a peer extension id) and the new contributor, which falls out of tracking provenance per key/entry (`.claude/workflow/orchestrator/extension-composition.md`).
2. **Blueprint-wide pair scope costs nothing extra under this shape.** Since the simulation runs per blueprint per target phase over ALL extensions allowlisted anywhere in that blueprint, the operator-locked blueprint-wide scope is not an additional check — it is the natural consequence of simulating the runtime merge faithfully. The seed's "same attach surface" wording would actually have been *harder* to implement (`.claude/hooks/tests/test-extension-verify-gates.ts`).
3. **The doc edits are load-bearing, not cosmetic.** The orchestrator executes `extension-composition.md` as its runtime contract, so the identical-value dedupe must be worded as a decidable rule there, and `extensions.md` must not contradict it. The Forward Verification Handoff list should be rewritten to reflect that the two checks are now encoded, since that list is the seed's own evidence of the gap (`.claude/workflow/orchestrator/extension-composition.md`).

On the brief's open forks (Decision Framing):

- **Fork 1 (finding taxonomy):** one new check id, `merge-conflict`, not two. The existing union has four members each mapping to a *lane* of verification, not a data type; inputs and subroutine conflicts are the same lane (static merge simulation). The `field` and `reason` strings already differentiate the data type, and the fixture assertions key off `reason` substrings, matching the established pattern (`.claude/hooks/tests/test-extension-verify-gates.ts`).
- **Fork 2 (identical-value predicate):** deep structural equality of the YAML-parsed values, implemented with the codebase's existing deep-equal usage if one exists, else a small local helper (`Bun.deepEquals` is available in the runtime the hooks already use). Scalar-only equality would make object-valued inputs always collide, which silently narrows the operator's relaxation. Docs should word it as "identical value after YAML parsing (structural equality)" (`.claude/hooks/infrastructure/extension-registry.ts`).
- **Fork 3 (green fixture placement):** a new dedicated fixture case (e.g. `pass-input-dedupe`), not an edit to `pass`. The existing `pass` fixture is the baseline "no extension features exercised beyond the happy path" case; overloading it would make future failures ambiguous. Each fixture directory in the corpus proves one behavior, and the harness's `setupFixture(name)` makes a new case one directory plus one `test()` block (`.claude/hooks/tests/fixtures/extension-verify-gates/`).

# Recommended Direction

Implement one `mergeConflictFindings(root, blueprints, registry)` collector inside `test-extension-verify-gates.ts`, structured as:

1. Extend `readBlueprint` to carry each phase's `inputs` (record) and `subroutines` (string array) — the frontmatter already contains them; the parse currently discards them (`.claude/hooks/tests/test-extension-verify-gates.ts`).
2. For each blueprint, collect the ordered union of extension ids across all `extension_points[]` (allowlist order per point, points in author order), resolve to registered manifests, and skip ids the attach-point check already flagged as unregistered.
3. For each target phase named by any contribution, simulate the documented merge with a provenance map: `key -> owner` for inputs (owner = `<phase>` or extension id, value retained for the deep-equal test) and `entry -> owner` for subroutines. Emit a blocking `merge-conflict` finding on: subroutine string equality with any prior entry; inputs key present with deep-unequal value. Emit nothing on inputs key present with deep-equal value.
4. Wire the collector into `collectExtensionVerifyFindings` beside the existing five sources; sorting and rendering need no changes.
5. Add red fixtures for the six conflict classes (the cross-attach-point extension-vs-extension inputs case doubles as the blueprint-wide-scope proof) and the `pass-input-dedupe` green fixture; keep `pass` and the production-registry test untouched.
6. Amend `extension-composition.md` (steps 7–8 plus Forward Verification Handoff) and `extensions.md` (Contribution Merge) to state: duplicate subroutine entry → halt; inputs key collision with structurally identical value → merge cleanly; with differing value → halt.

Order the work docs-last inside the change but land it as one issue: the verifier defines the decidable semantics; the docs then transcribe them.

# Risks

- **Doc/verifier drift** (highest): the rule now lives in three surfaces. Mitigation: the acceptance criterion already requires wording consistency; the implementation checklist should include a cross-read step, and the fixture for identical-value dedupe pins the verifier side.
- **Deep-equal edge cases:** YAML anchors, `null` vs absent, number/string coercion (`1.0` vs `"1.0"`). Mitigation: parse both sides through the same frontmatter/YAML path already used by the registry reader so both values come from identical parsing, then structural equality is well-defined.
- **Production registry false positives:** near-zero today (one extension, one offering blueprint, one contribution), but the production test is the canary — if it fails after the change, that is a real registry conflict, not a check bug, and should be fixed in the registry.
- **Ordering fidelity:** if the simulation visits extensions in a different order than the runtime (allowlist order across points vs per-point), conflict *detection* is order-insensitive (collision is symmetric), so a mis-ordering cannot change pass/fail — only the `reason` attribution. Low severity, but the fixtures should still assert attribution to keep the walkthrough honest.

# Simpler Alternative

Skip the runtime-rule relaxation and ship strict parity only (block every inputs key collision regardless of value): smaller diff, zero doc semantic changes beyond marking the checks encoded, and the operator's strategy extension can avoid identical-value collisions by construction. I do not recommend it — the operator explicitly chose the relaxation after the tradeoff was laid out, and the relaxation is what makes the multi-blueprint `strategy_path` contribution pattern (same key, same value, five phases) viable without artificial key renaming — but it is the honest fallback if implementation uncovers YAML equality traps that make "identical value" contentious.

# Checklist

- [ ] `readBlueprint` parses phase `inputs` and `subroutines` into `BlueprintPhase`.
- [ ] Single `mergeConflictFindings` collector with provenance-tracking merge simulation, blueprint-wide extension union, manifest-order contribution visits.
- [ ] New check id `merge-conflict` added to the `ExtensionVerifyCheck` union; findings carry extension id, blueprint, phase, and colliding key/entry (peer owner in `reason`).
- [ ] Deep structural equality (YAML-parsed) as the dedupe predicate; identical-value collision emits nothing.
- [ ] Six red fixtures (phase-vs-ext inputs, ext-vs-ext inputs cross-attach-point, self inputs, phase-vs-ext subroutine, ext-vs-ext subroutine, self subroutine) + `pass-input-dedupe` green fixture.
- [ ] Existing `pass`, all other fixtures, and the production-registry test pass unchanged.
- [ ] `extension-composition.md` steps 7–8 + Forward Verification Handoff updated; `extensions.md` Contribution Merge updated; three-surface wording cross-checked.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` clean.

## Rebuttal Addendum

Codex's independent position and mine converge on every operator-locked decision and on all three open forks: one `merge-conflict` check id, deep structural equality over YAML-parsed values, a dedicated green fixture for identical-value dedupe, blueprint-wide pair scope, and lockstep doc edits. That convergence is itself evidence the brief is tight. The remaining deltas are real but small:

1. **Three comparison passes vs one merge simulation.** Codex's checklist structures detection as three separate compare steps — target-phase-vs-contribution, within-extension, and "across every blueprint-wide offered extension pair." I push back on the pairwise-comparison shape, not the coverage: the runtime is not pairwise, it is one sequential merge (phase material first, then extensions in insertion order, contributions in manifest order), and a single provenance-tracking accumulator reproduces all three of Codex's compare steps as emissions of one walk (`.claude/workflow/orchestrator/extension-composition.md`). Pairwise passes also over-report: three extensions contributing the same differing-value key produce three pair findings where the runtime experiences two collisions against the accumulated state, and the ordering rules end up encoded twice. Codex's own risk section names "a static rule that does not match the runtime prose" as the top risk and prescribes mirroring the documented merge order — the single-simulation shape is that prescription taken to its conclusion. This is a synthesis wording point, not a coverage disagreement.
2. **Hand-rolled deep-equality helper vs platform primitive.** Codex specifies "a small deterministic deep-equality helper." The hooks already run under Bun, and `Bun.deepEquals(a, b, true)` (strict mode) provides exactly the semantics Codex enumerates — key-order-insensitive objects, order-sensitive arrays, exact scalar equality — without new code to maintain (`.claude/hooks/tests/test-extension-verify-gates.ts` runs under the same Bun runtime as the rest of `.claude/hooks/`). DRY favors the primitive; a local helper is justified only if implementation finds a concrete semantic divergence (e.g. desired `null`-vs-absent treatment) and should document that reason if so.
3. **Forward Verification Handoff list left unaddressed.** Codex's checklist updates both docs "with the same input-dedupe wording" but does not touch the `## Forward Verification Handoff` pending-checks list in `extension-composition.md`, which still assigns these two checks to a future wave. That list is the seed's own evidence of the gap; leaving it reading as "should encode" after the checks land would recreate a doc/code tension in the opposite direction (`.claude/workflow/orchestrator/extension-composition.md`).

Where Codex is stronger than my position: it explicitly pins array order-sensitivity and object key-order-insensitivity as named equality requirements rather than delegating them to the primitive's documentation, and it lists the direct single-file test invocation (`bun .claude/hooks/tests/test-extension-verify-gates.ts`) alongside the aggregate verify commands. Both belong in the synthesized checklist.

No fork requires operator escalation; all deltas are resolvable at synthesis on evidence already in the brief.

## Addendum Log

- 2026-07-02: Independent planning position written from `planning/plan.md` and live repo surfaces only; `codex.md` not read.
- 2026-07-02: Rebuttal addendum written against Codex's independent position; Codex's rebuttal addendum not read.

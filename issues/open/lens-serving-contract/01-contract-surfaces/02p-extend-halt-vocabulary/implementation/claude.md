# Position

The approved planning decision leaves no design forks; the implementation question is purely *how small the diff can be while every enumeration surface moves in the same change*. The live surfaces confirm the plan's map is still accurate: the inventory is a nine-entry const array with `MOCKUP_HOST_UNREACHABLE` at position five (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts:1-11`); the SKILL.md halt table lists codes in inventory order with `MOCKUP_HOST_UNREACHABLE` at `:113` followed by `UPLOAD_COMMAND_UNAVAILABLE` at `:114`; publish Step 5 still carries the `cause: other` mapping (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:70`); the two-tier liveness bullet still names no identity-tier halt (`.claude/skills/dev-lens-connector/SKILL.md:129`); and the fixture runner's covered-paths header omits the publish identity gate (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:11-13`). One implementation-relevant discovery from this pass: the runner already imports `generateGalleryHtml` and `listVariantFiles` and holds a two-variant gallery fixture (`verify-connector-fixtures.ts:27,323`), so the new gate's three cases need **zero new fixture files** — the pass case feeds the generated gallery HTML back through the gate, the mismatched case regenerates with a different title, and the missing case passes a null/404 response. That keeps the fixture diff to one gate function and one `record(...)` block.

# Recommended Direction

Execute in this order, one commit-shaped unit:

1. **Inventory:** insert `"MOCKUP_CONTENT_NOT_SERVED"` immediately after `"MOCKUP_HOST_UNREACHABLE"` in `CONNECTOR_HALT_CODES` — the array is the mockup-host group's ordering authority and the union type updates automatically (`connector-halt-codes.ts:1-13`).
2. **SKILL.md table row**, inserted in the same relative position (after `:113`, before `UPLOAD_COMMAND_UNAVAILABLE`) so table order keeps mirroring inventory order. Meaning limited to the observable per the planning decision: "The mockup host answered, but the served content was missing or mismatched against the verified upload." Operator action: consult the serving contract in the integration guide and the `miss_class` context value when present.
3. **SKILL.md two-tier liveness bullet (`:129`):** extend the existing sentence to name the halts — reachability failures raise `MOCKUP_HOST_UNREACHABLE`, identity failures raise `MOCKUP_CONTENT_NOT_SERVED`. Extend, don't rewrite; the bullet's existing root-404 clarification stays verbatim.
4. **publish.md Step 5 (`:70`):** replace the final sentence with the new mapping plus the context contract: `HALT: MOCKUP_CONTENT_NOT_SERVED` carrying the fetched URL, the HTTP status when available, the expected content evidence (gallery title / variant links), and `miss_class` — the verbatim `X-Lens-Mockups-Miss` header value when the response carries one, absent otherwise. All `cause` language leaves the identity path; `cause` remains the probe's vocabulary only.
5. **Fixture runner:** one pure gate in the existing `GateResult` style (`verify-connector-fixtures.ts:38`), signature shaped like the other gates — raw observation in, verdict out: `publishIdentityGate(served: { status: number; body: string | null; missClass: string | null }, expected: { title: string; variantLinks: string[] }): GateResult`. Halt message includes status and the verbatim miss class when present so `expectHalt`'s `contains` assertions (`:236`) can pin them. Three recorded cases using the existing gallery fixture pipeline (`:323`): round-trip pass (generated gallery fed back), missing content (404/null body → halt), mismatched content (gallery regenerated with a different title → halt, and a variant asserting the miss-class value surfaces verbatim in the message). Covered-paths header (`:11-13`) gains "publish identity round-trip".
6. **Verification:** `bun run test:lens-connector` (`package.json:33`) — the `halt-code-inventory` check (`:372`) fails automatically if step 2 is skipped, which is the designed safety net for this change; plus the sweep grep for `MOCKUP_HOST_UNREACHABLE` confirming only reachability-tier references remain, and the halt-code consumer grep re-run.

# Risks

- **Table/inventory order drift:** nothing mechanical enforces that the SKILL.md table row lands in inventory position — the `:372` check only asserts presence. Mitigation is step discipline (insert both in the same relative slot) and eyeballing the table once; not worth new tooling for a nine-row table.
- **Gate signature over-fitting:** the gate must take the *served observation* as data, not perform a fetch — the runner is deterministic and offline apart from the intentionally-network `dead-mockup-host` probe case (`verify-connector-fixtures.ts:268`); a fetching gate would make `test:lens-connector` flaky. The signature above keeps it pure.
- **Header casing:** HTTP header names are case-insensitive in transit; the gate should treat `missClass` as already-extracted input (extraction is the subroutine's concern, prose-documented in publish.md), so no casing logic enters the runner. The prose names the header exactly once: `X-Lens-Mockups-Miss`.
- **Sweep staleness:** planning's grep list is a day old; re-run at implementation time before declaring the sweep done (checklist item below). Cheap, and it is the only guard on subroutine prose outside SKILL.md's table.

# Simpler Alternative

Skip the fixture gate and land only the vocabulary change (inventory + three prose surfaces), relying on the `:372` inventory check as the sole mechanical guard. Rejected by the approved plan explicitly — fixture coverage is mandatory ("Fixture coverage (mandatory)" in the planning decision), and the incident class this leaf exists for is precisely a publish-lane contract with no failing test. The gate is ~30 lines in an established pattern; the saving is not worth reopening an approved decision.

# Checklist

- [ ] `connector-halt-codes.ts`: `"MOCKUP_CONTENT_NOT_SERVED"` inserted directly after `"MOCKUP_HOST_UNREACHABLE"`; no other change to the file.
- [ ] SKILL.md: new table row after `:113` in inventory order; meaning = observable only; operator action → serving contract + optional `miss_class` context.
- [ ] SKILL.md `:129`: liveness bullet extended to name both tiers' halts; existing wording preserved.
- [ ] publish.md Step 5: final sentence replaced — new code, context contract `{ url, status?, expected content evidence, miss_class? }` with `miss_class` = verbatim `X-Lens-Mockups-Miss` value when present; no `cause` wording on the identity path.
- [ ] `verify-connector-fixtures.ts`: pure `publishIdentityGate` in `GateResult` style; three cases (pass / missing / mismatched) via the existing gallery fixture pipeline and `expectHalt`; miss-class value asserted verbatim in one halt message; covered-paths header extended.
- [ ] No new fixture files, no new scripts, no edits to `probe-mockup-host.ts`, `doctor.md`, or anything under `integrations/lens/`.
- [ ] `bun run test:lens-connector` green, including `halt-code-inventory`.
- [ ] Re-run sweep grep `MOCKUP_HOST_UNREACHABLE`: only reachability-tier references remain (`doctor.md`, `provision.md`, `SKILL.md:113`, `probe-mockup-host.ts`, `reference-index.md`).
- [ ] Re-run halt-code consumer grep: inventory and fixture runner remain the only importers.
- [ ] Post-change read of `provision.md:98`: the reservation statement is globally true.

## Rebuttal Addendum

Codex's independent implementation position and mine agree on the execution skeleton end to end: inventory insertion directly after `MOCKUP_HOST_UNREACHABLE`, the two SKILL.md surfaces (table row with observable-only meaning, liveness invariant naming both tiers), the publish Step 5 rewrite with `cause: other` removed and optional verbatim `miss_class`, one pure `GateResult`-style gate with pass/missing/mismatched cases, the covered-paths header update in the same edit, `bun run test:lens-connector`, and the post-change sweep grep. The deltas are three, all fixture- and wording-level.

Where Codex is stronger — adopt:

- **Named scalar context keys.** Codex's `expected_title` plus one `expected_link_marker` is more executable than my "expected content evidence (gallery title / variant links)": `ConnectorHalt.context` accepts only scalars (`Record<string, string | number | boolean | null>`, `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts:18`), so a variant-link *list* was never representable — naming one marker key resolves that honestly. Adopt the key names into the Step 5 context contract: `{ url, status?, expected_title, expected_link_marker, miss_class? }`.

Where Codex needs tightening:

- **The fixture-local `GateHalt` context extension is unnecessary shape change.** Codex's direction step 4 extends the fixture-local `GateHalt` with an optional scalar `context` field so cases can assert context. But `GateHalt` is the shared shape of every existing gate, and `expectHalt` asserts by message substring (`contains`), not by structured field (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:33-38,236-248`); every existing gate already embeds its diagnostic detail in the message (e.g. the confirmation and partial-failure gates, `:204,:224`). Asserting context therefore needs zero shape change: the new gate embeds status and the verbatim miss-class value in its halt message, and the existing `expectHalt` `contains` assertions pin them. Extending `GateHalt` would also force extending `expectHalt` itself — two shared-surface edits to avoid one message interpolation. Keep `GateHalt` as-is.
- **Fixture-case inputs left unspecified.** Codex's three cases don't say where the served/expected bodies come from. The runner already imports `generateGalleryHtml`/`listVariantFiles` and holds a two-variant gallery fixture used by the gallery-generator case (`verify-connector-fixtures.ts:27,323`), so all three cases can be built from that existing pipeline — pass feeds the generated gallery back, mismatched regenerates with a different title, missing passes a 404/null body. Zero new fixture files; the fixture diff stays one gate plus one `record(...)` block.
- **"Grep-only verification notes outside the patch" in the scope-guard item.** The wording suggests the patch might carry verification annotations near `doctor.md`/`provision.md`/`probe-mockup-host.ts`. Those files are read-and-grep surfaces only; the item should say plainly: untouched, full stop — verification lives in the runner and the checklist, not in notes near preserved files.

Net for synthesis: adopt Codex's named context keys (`expected_title`, `expected_link_marker`); keep my no-shape-change assertion path (message-embedded context pinned via the existing `expectHalt`) and the zero-new-fixture-files construction; state the preserved-surfaces guard as an unconditional untouched list.

## Addendum Log

- 2026-07-08: Scaffold created at series materialization; independent position pending.
- 2026-07-09: Independent implementation position written from the approved planning synthesis and a live grounding pass over the inventory, SKILL.md table and liveness bullet, publish Step 5, the fixture runner, and package.json; established that the three fixture cases need no new fixture files.
- 2026-07-09: Rebuttal addendum written against Codex's independent implementation position; adopted its named scalar context keys, contested the fixture-local `GateHalt` context extension and the scope-guard wording, and supplied the fixture-input construction its cases left unspecified.

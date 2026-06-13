# Position

The approved planning decision is a pure contract change — one optional top-level `extension_points:` array on `blueprint.schema.yaml` plus authoring guidance in `_template.md` — so the implementation is small, but two execution details decide whether it is correct rather than merely plausible.

**First, placement is the whole correctness story.** The decision is "top-level field, sibling of `phases:`", and the schema expresses top-level-vs-phase-item purely through indentation: top-level fields live directly under `fields:` (`name`, `version`, `type`, `phases`), while `browser_packs`, `subroutines`, and `parallel-with` live one level deeper under `phases.item_fields` (`.claude/schemas/blueprint.schema.yaml:11-86`). Putting `extension_points:` at the wrong indentation silently turns it into a phase-item field and inverts the planning decision with no validator error. The single load-bearing edit is "new key under `fields:` at two-space indent, after the `phases:` block closes at line 86, and **not** in `required_fields`."

**Second, the regression lock must target the validator, not the parser.** The obvious instinct is to mirror `test-browser-packs-phase-field.ts`, but that test asserts the field survives `parseBlueprintPhases` into `ParsedPhase` (`.claude/hooks/tests/test-browser-packs-phase-field.ts:118-153`). `browser_packs` can be tested that way because it is a phase-item field; `extension_points` is top-level and, by the planning brief's own cross-leaf finding, is **not** reachable through `parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts`). A mirrored parser test would either fail or, worse, tempt someone to "fix" the parser to surface it — pre-empting work that belongs to `04p`/`05p`. The correct lock exercises `validateYamlFrontmatter` over in-memory frontmatter strings (`.claude/hooks/validation/validate-yaml-frontmatter.ts`).

Everything load-bearing beyond field presence is already established as `framework:verify` territory: the validator's item-field type switch covers only enum/string/boolean/object/datetime — there is no array case — so `extension_ids` gets presence-only validation and its `items.pattern` is never enforced, and the only cross-item integrity pass is hard-gated on `parallel-with`, so `after_phase` gets no existence or duplicate check from the validator (`.claude/hooks/validation/validate-yaml-frontmatter.ts:283-352`). That is the same fidelity ceiling `browser_packs` already accepts.

# Recommended Direction

Implement as schema + template + one validator-targeted regression test, in this order.

1. **Schema (`.claude/schemas/blueprint.schema.yaml`).** Add a new top-level key `extension_points:` under `fields:`, at the same indentation as `phases:`, placed after the `phases:` block ends (after line 86). Shape it as `type: array`, omit it from `required_fields` (additive/optional), and give it `item_fields`:
   - `after_phase`: `type: string` (required by default — do not set `required: false`), description naming it as a reference to an existing phase in the same blueprint.
   - `extension_ids`: `type: array` (required), with `items.type: string` and `items.pattern: "^[a-z][a-z0-9-]*$"`, mirroring the `browser_packs` items pattern exactly (`.claude/schemas/blueprint.schema.yaml:69-81`).
   - Field description mirrors the `browser_packs` delegation wording: optional; ids resolve against the extension registry; `bun run framework:verify` owns id-pattern/registry resolution, `after_phase` existence, duplicate `after_phase` rejection, and empty-`extension_ids` rejection; the validator does not recurse into nested `items:` (`.claude/schemas/blueprint.schema.yaml:69-78`).
2. **Template (`.claude/workspaces/global/blueprints/_template.md`).** Add one `## Extension Points` section in the body with a fenced ```yaml worked example (not in the live frontmatter at lines 1-24, so fake ids never read as production-owned — the same convention Sub-Phase Conventions already follows at lines 63-95). Place it in the authoring-guidance cluster, after `## Verification Phases` and before `## Phases`. Document: where ids come from (the `01p` registry id format), the `extension_ids` declaration-order insertion rule, and that `after_phase` may name the final phase (append) while before-first attachment is out of scope for this wave.
3. **Regression test (`.claude/hooks/tests/test-blueprint-extension-points.ts`).** Import `validateYamlFrontmatter` from `.claude/hooks/validation/validate-yaml-frontmatter.ts` and reuse the inline-frontmatter-string + pass/fail-counter machinery from `test-browser-packs-phase-field.ts:15-40`. Assert:
   - a blueprint with **no** `extension_points:` validates (additive proof);
   - a blueprint with a well-formed `extension_points:` validates;
   - a blueprint whose item omits `after_phase` or `extension_ids` is rejected (presence enforcement, mirroring `validate-yaml-frontmatter.ts:298-302`);
   - deep-malformed cases — bad id format, unknown `after_phase`, duplicate `after_phase`, empty `extension_ids` — are **accepted** by the validator, documenting the delegation boundary the verify lane (`06s`) owns.
   - Optional belt: assert `parseBlueprintPhases` does not surface `extension_points`, locking the cross-leaf contract for `04p`/`05p`.
   Wire the new test into `hooks:selftest` in `package.json` next to `test-browser-packs-phase-field.ts` (`package.json:8`).
4. **Verification.** Iterate with `bun run hooks:verify` (typecheck + selftest incl. the new test and the existing blueprint tests) and `bun run contracts:verify` (`package.json:11,63`); run the full `bun run framework:verify` (`package.json:45`) once before declaring `I-ready`. Confirm all ten live blueprints validate unchanged and that zero blueprint files are edited (`git --no-pager diff --name-only` shows only the schema, the template, the new test, and `package.json`).

# Risks

- **Indentation slip turns a top-level field into a phase-item field.** Adding `extension_points:` under `phases.item_fields` instead of under `fields:` would pass validation but silently invert the planning decision and make the field flow through `parseBlueprintPhases`, breaking the `04p`/`05p` cross-leaf contract. Mitigation: the parser-invisibility assertion in step 3 fails loudly if this happens (`.claude/hooks/infrastructure/phase-actor.ts`).
- **Mirroring the wrong precedent test.** Copying `test-browser-packs-phase-field.ts`'s parser-based shape tests a surface `extension_points` is deliberately absent from; the lock must hit `validateYamlFrontmatter` instead (`.claude/hooks/tests/test-browser-packs-phase-field.ts:142-149`).
- **`items.pattern` reads as enforced but is not.** The validator never recurses into an item field's nested `items:`, so the kebab pattern on `extension_ids` is documentation-grade until `framework:verify` enforces it (`.claude/hooks/validation/validate-yaml-frontmatter.ts:283-339`). The description must keep the delegation explicit so authors do not assume the schema catches bad ids.
- **Scope tension with the planning brief.** The brief's verification section says "proof, not new enforcement code here." A focused test is regression proof, not enforcement logic, and matches what `browser_packs` shipped — but this should be confirmed in synthesis rather than assumed, since it adds one file beyond the literal schema+template diff.
- **`framework:verify` is a long gate.** It chains the entire hook, contracts, docs, and skills suite (`package.json:45`). Running it on every iteration wastes time; scope iteration to `hooks:verify` + `contracts:verify` and reserve the full gate for the pre-`I-ready` proof.

# Simpler Alternative

Schema + template only, no new test: rely on the existing `hooks:selftest` blueprint tests plus a one-off manual check that the ten live blueprints still validate. This is the literal reading of the planning brief's "proof, not new enforcement code here" and yields the smallest diff.

Rejected as the primary plan because it leaves no durable lock on the two things most likely to silently regress: the top-level-vs-phase-item placement and the presence-only/delegation fidelity boundary. If a future edit adds an array case to the validator's item-field switch, or a refactor changes how top-level optional fields are skipped, nothing in the suite would catch the contract drift — which is exactly the gap the `browser_packs` test was added to close. One small validator-targeted test is the proportionate insurance.

# Checklist

### Schema
- [ ] Add `extension_points:` as a top-level key under `fields:` (two-space indent, sibling of `phases:`), after line 86 — not under `phases.item_fields`.
- [ ] `type: array`; omit from `required_fields` (lines 5-9 untouched).
- [ ] `item_fields.after_phase`: `type: string`, required (no `required: false`).
- [ ] `item_fields.extension_ids`: `type: array`, required, with `items.type: string` + `items.pattern: "^[a-z][a-z0-9-]*$"`.
- [ ] Description delegates id resolution, `after_phase` existence, duplicate `after_phase`, and empty `extension_ids` to `bun run framework:verify`; notes the validator does not recurse into nested `items:`.
- [ ] "extension" vocabulary only; "plugin" appears nowhere.

### Template
- [ ] Add `## Extension Points` section after `## Verification Phases`, before `## Phases`.
- [ ] One fenced ```yaml worked example; no change to the live frontmatter (lines 1-24).
- [ ] Document the `extension_ids` declaration-order rule, the after-last-allowed/no-before-first boundary rule, and the id source.

### Test
- [ ] Add `.claude/hooks/tests/test-blueprint-extension-points.ts` importing `validateYamlFrontmatter`.
- [ ] Cover: no-field validates; well-formed validates; missing `after_phase`/`extension_ids` rejected; deep-malformed cases accepted (delegation boundary); `parseBlueprintPhases` does not surface `extension_points`.
- [ ] Wire into `hooks:selftest` in `package.json` next to `test-browser-packs-phase-field.ts`.

### Verification & preservation
- [ ] `bun run hooks:verify` and `bun run contracts:verify` green; full `bun run framework:verify` green before `I-ready`.
- [ ] All ten live blueprints validate unchanged; `git --no-pager diff --name-only` lists only the schema, template, new test, and `package.json`.
- [ ] No existing blueprint edited; no change to `phases:`, `browser_packs:`, `subroutines:`, or the validator code.

## Rebuttal Addendum

Measured against the same schema/validator/template/parser scan that grounds my position, Codex's independent implementation position is right on the entire load-bearing execution shape, and we converge cleanly: the code patch touches only `.claude/schemas/blueprint.schema.yaml` and `.claude/workspaces/global/blueprints/_template.md`; `extension_points` is a top-level sibling of `phases` with required `after_phase` (string) and `extension_ids` (array, `items.pattern: "^[a-z][a-z0-9-]*$"`); the description delegates id resolution, `after_phase` existence, duplicate-boundary, and empty-`extension_ids` rejection to `framework:verify`; no validator/parser/verifier code changes; the template example stays fenced, not live frontmatter; and downstream leaves read full frontmatter because `parseBlueprintPhases()` is blind to a top-level field (`.claude/hooks/infrastructure/phase-actor.ts`). None of that needs defending. Three things remain to settle.

**Concede — Codex caught a gap I left implicit: synthesis must rewrite `implementation/plan.md` before execution.** Codex opens on it and makes it checklist item 1, and it is right. The canonical execution brief is still the scaffold ("Awaiting planning synthesis approval", `issues/open/extension-system/01-contracts/02p-blueprint-attach-fields/implementation/plan.md:3`), so both our positions describe execution steps for a brief that does not yet exist. My position jumped to the ordered patch without flagging that the `I-synth -> I-ready` rewrite is the precondition. I adopt Codex's framing: the execution brief is produced by implementation synthesis from the approved `planning/plan.md` `## Decision`, and nothing executes against the scaffold.

**The one real fork — durable committed test vs. one-off synthetic check.** My primary plan commits a new validator-targeted test (`.claude/hooks/tests/test-blueprint-extension-points.ts`) wired into `hooks:selftest`; Codex's primary plan runs an ad-hoc "synthetic blueprint with `extension_points` passes presence validation" check and commits no test file (`implementation/codex.md:17`, Simpler Alternative at `implementation/codex.md:26-28`). Codex's reading is the literal planning brief — "Verification (proof, not new enforcement code here)" (`planning/plan.md:127`) — and it yields the smaller diff. But on host-codebase evidence the durable lock wins: the repo already commits dedicated tests for additive blueprint fields — `.claude/hooks/tests/test-browser-packs-phase-field.ts` (parser-side) and `.claude/hooks/tests/test-blueprint-pack-refs.ts` (verifier-side) both ship — so "additive field, no committed test" is not the house style; "additive field gets a test at the layer it lives in" is. A one-off synthetic check proves the contract at authoring time and then evaporates, leaving the single most likely silent regression — someone moving the field under `phases.item_fields` or wiring it into `parseBlueprintPhases()` — unguarded until `06s`, and `06s`'s verifier-level tests would not necessarily catch a *placement inversion* that still presence-validates.

**Narrowing that fork so it answers Codex's literal-brief objection.** Codex's pack-refs citation actually sharpens the split: `test-blueprint-pack-refs.ts` is a *verifier* test, so the deep id-resolution / `after_phase`-existence / duplicate-boundary / empty-list assertions belong to `06s`, mirroring it — not to this leaf. I concede those out of this leaf. What remains for this leaf's test is only what this leaf's contract owns: (a) a blueprint with no `extension_points` still validates, (b) a well-formed one validates, (c) presence of `after_phase` / `extension_ids` is enforced (`.claude/hooks/validation/validate-yaml-frontmatter.ts:298-302`), and (d) `parseBlueprintPhases()` does not surface the top-level field (`.claude/hooks/infrastructure/phase-actor.ts`). That is regression *proof* of the placement/presence contract, not new *enforcement* code — exactly what `planning/plan.md:127` permits. So my Recommended Direction's deep-malformed assertions (bad id / unknown `after_phase` / duplicate / empty list "accepted by the validator") should drop to one-line comments documenting the delegation boundary, not committed `06s`-preview assertions.

**Minor, not a disagreement.** My split of the verification lanes — iterate on `bun run hooks:verify` + `bun run contracts:verify`, reserve the full `bun run framework:verify` for the pre-`I-ready` proof (`package.json:11,45,63`) — is operational precision Codex does not contradict; Codex agrees `framework:verify` is the canonical full gate (`implementation/codex.md:17`).

Net: adopt Codex's "rewrite the scaffold first" precondition; keep one committed test but narrow it to the placement/presence/parser-invisibility lock and push the deep cases to `06s`; the residual binary fork for synthesis is whether even that minimal lock is committed here or deferred whole to `06s`, and I lean commit-minimal-here.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-13: Claude independent implementation position written from `implementation/plan.md` scaffold with synthesized `planning/plan.md` as inherited decision context. Grounded against the live schema (`blueprint.schema.yaml:11-86`), the frontmatter validator (`validate-yaml-frontmatter.ts:283-352`), the browser-packs precedent test (`test-browser-packs-phase-field.ts`), the phase parser (`phase-actor.ts`), and the verification lanes in `package.json`. Key execution findings: top-level placement is an indentation-only distinction; the regression lock must target `validateYamlFrontmatter`, not `parseBlueprintPhases`.
- 2026-06-13: Claude implementation rebuttal addendum written against Codex's independent implementation position. Converged on the full load-bearing shape; conceded Codex's "synthesis must rewrite the `implementation/plan.md` scaffold before execution" precondition; held the committed-regression-test recommendation but narrowed it to the placement/presence/parser-invisibility lock and pushed the deep id-resolution cases to `06s`; left one binary fork for synthesis (commit the minimal lock here vs. defer it whole to `06s`). Grounded against `implementation/plan.md` (scaffold), `implementation/codex.md`, `planning/plan.md`, `validate-yaml-frontmatter.ts`, `phase-actor.ts`, and `package.json`.

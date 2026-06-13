# Position

Selections must live in workspace runtime state frontmatter because that is the surface resume, crash recovery, and `admin-project-status` already read, and because the schema already has a precedent for exactly this kind of additive runtime field: `workflow_state:` and `resume_state_path:` were added for the resume contract without breaking hook runtime checks (`.claude/schemas/state-workspace.schema.yaml`).

# Recommended Direction

- Add one additive optional frontmatter block to `state-workspace.schema.yaml`:
  - `extensions.selected: [<extension-id>, ...]` — the current truth the walk composes from.
  - `extensions.log: [{ action: add|remove, id, recorded: <iso> }, ...]` — minimal append-only change trail for late add/remove auditability.
- Keep the block optional with an absent-means-none reading so every existing workspace state validates unchanged.
- Update the seed template at `.claude/workflow/templates/workspace-state-template.md` to seed the empty shape, since `ensure-spec-exists.ts` copies it when an active workspace lacks `orchestrator/state.md` (`.claude/docs/reference-index.md`, Workflow section).
- Round-trip rule: whatever parser/writer the hooks use for workspace state must read and re-emit the block losslessly; this leaf owns proving that with the schema's existing validation lane, not with new runtime behavior.

# Risks

- Hooks that validate workspace state (`validate-mode-source.ts` and friends) must tolerate the new block; additive-optional posture covers this, but the leaf should run the hook self-tests to prove no rule rejects unknown-but-schema-valid fields.
- Storing only ids (not resolved definitions) is deliberate — state stays small and the registry stays the single source of definition truth — but it means a deleted registry extension leaves a dangling selected id; the verification wave's id-resolution check is the backstop, and that dependency should be recorded in this leaf's Phase Contracts row.
- `log` entries need a timestamp source; workspace state writes already stamp dates elsewhere, reuse that convention rather than inventing a format.

# Simpler Alternative

`extensions.selected` only, no log. Genuinely defensible for v1 since composition needs only the selected list; I keep the log because the operator-locked add/remove flow (parent seed, decision 6) makes "why is this extension gone" a real future question and an append-only list is nearly free. If Codex argues the log is YAGNI, that is a legitimate fork for synthesis.

# Checklist

- [ ] `extensions` block added to `state-workspace.schema.yaml`, optional, with `selected` and `log` item fields.
- [ ] Existing workspace states validate unchanged (absent block accepted).
- [ ] `workspace-state-template.md` seeds the empty shape.
- [ ] Hook self-tests (`bun run hooks:selftest` lane) pass with a state file carrying the new block.
- [ ] Selections round-trip through the state parser/writer used by hooks.

## Rebuttal Addendum

(Responding only to Codex's independent position, not its rebuttal.)

Codex and I agree on the load-bearing decisions — selections live in workspace state frontmatter, ids only, the log stays in v1, the seed template carries the empty shape, dangling-id resolution is `06s-verify-gates`' job, and `recorded_at` reuses the existing ISO8601 convention. We differ on **field shape**, and after re-grounding against the live validator I concede the fork to Codex.

**1. Field shape: I withdraw my nested `extensions.{selected,log}` block for Codex's flat top-level fields.** My own grounding pointed the wrong way. The frontmatter validator iterates only top-level `schema.fields`, and for `type: object` it checks exactly one thing — that the value *is* an object — and never recurses into the declared nested `fields:` (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 233 and 267-271). The existing `active_batch`, `parallel_execution`, and `last_parallel_group` blocks prove it: every nested field they declare is documentation only; the validator enforces none of it (`.claude/schemas/state-workspace.schema.yaml`). So a nested `extensions.log` would get **zero** per-entry validation, and enforcing it would require teaching the validator to recurse — new runtime behavior this leaf's brief explicitly forbids. Codex's flat `extension_selection_log` declared as a top-level array with `item_fields:` is the one shape the *existing* lane can actually enforce: the array+`item_fields` branch (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, line 284) does check `action` against its enum, `extension_id` as a string, and `recorded_at` as a datetime. Flat snake_case also matches every existing runtime field and the seed template's flat frontmatter (`.claude/workflow/templates/workspace-state-template.md`); a nested `extensions:` mapping would be the only one of its kind there. I adopt `selected_extension_ids` and `extension_selection_log` with Codex's `{ action, extension_id, recorded_at }` entry fields.

**2. I endorse Codex's phase-advance preservation regression — it is the concrete form of my vague "round-trip" requirement.** I asked for proof that selections "round-trip through the parser/writer the hooks use." Codex named the exact surface: assert the new fields survive `advancePhase()`. Grounding confirms the mechanism and sharpens the point — `advancePhase()` rewrites frontmatter by targeted regex `.replace()` on `current_phase_index`, `phase`, and `active_skill` only; it never re-serializes through a YAML round-trip (`.claude/hooks/infrastructure/hook-state.ts`, lines 1387-1428). Additive fields are therefore preserved **byte-for-byte today**, so Codex's regression is a guard against a future refactor of that rewrite path, not a catch for a present bug — worth scoping it explicitly as a preservation guard.

**3. I endorse and reinforce Codex's enforcement-honesty discipline, with one tightening to Codex's own schema text.** Codex is right that the plan must not over-promise validation; grounding pushes the point further. The validator never iterates unknown frontmatter keys, so it never rejects them — existing states validate unchanged whether or not the fields are added — and a top-level `type: array` with no `item_fields` gets *no* checks at all (there is no top-level "is it an array" branch). That exposes a small inconsistency in Codex's recommended block: it writes `selected_extension_ids` with `items: { type: string }`, but the validator keys off `item_fields:` and ignores `items:` entirely, so that constraint is decorative (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). Per Codex's own checklist item 7, either drop the `items:` line or flag it as documentation-only, and route per-id *format* validation to `06s-verify-gates` alongside dangling-id *resolution* — the state validator structurally cannot enforce array-item strings without the new validator code this leaf is barred from adding. Net: `extension_selection_log` is the only proposed field the existing lane enforces; `selected_extension_ids` is enforced only as "absent, or whatever shape the writer emits," and that limit belongs in the brief, not hidden behind a decorative `items:`.

**Residual flagged for synthesis (not a fork):** the schema declares `version: "1.1.0"` while the seed template stamps `_schema_version: "1.0.0"`, so freshly seeded states already fall into the validator's legacy compatibility branch (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, lines 214-223). Adding optional fields needs no version bump for "validates unchanged" to hold, but synthesis should decide explicitly whether this leaf touches the schema version, since that interacts with the acceptance criterion rather than with the field shape.

Bottom line: converge on Codex's flat shape and entry-field names, keep the log, adopt Codex's phase-advance preservation test, and add the two honesty refinements above (drop or flag the decorative `items:`; name `selected_extension_ids`' enforcement limit and route id-format checks to `06s`).

### Round 2 — Rebuttal of Codex's Rebuttal (operator-requested deeper debate)

Codex's rebuttal answered my *independent* position — the nested `extensions.{selected,log}` block — and argued for top-level flat fields. It could not see my first-round rebuttal, which had already withdrawn that nested block and adopted exactly Codex's top-level shape. So the fork Codex litigates is already closed *in Codex's favor*: both sides land on top-level `selected_extension_ids` plus `extension_selection_log` with `item_fields`, ids only, the log kept, dangling-ids owned by `06s`, and a phase-advance preservation proof. There is no live field-shape disagreement left.

One genuine fork survives now that both rebuttals sit side by side, and it is exactly the brief's Open Question #4 (validator awareness beyond schema-additive tolerance): **does this leaf enforce `selected_extension_ids` as an array of strings, or leave it unenforced and defer id-format to `06s-verify-gates`?**

- Codex's rebuttal and risk keep open a contingency: if `selected_extension_ids` "is not actually type-checked as an array of strings, the smallest fix is to add a narrow validator fixture and support for the schema form this field uses" (`.claude/hooks/validation/validate-yaml-frontmatter.ts`). Re-confirming the live validator this turn: a `type: array` field is validated only through the `rules.item_fields` branch (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, line 284); a top-level array declared with `items:` and no `item_fields` gets *no* check at all — not even "is it an array." So Codex's "add support for the schema form" is not a fixture; it is a new top-level array/`items:` code path in the shared validator.
- My position: this leaf must not add that code path. Grounded reasons — (1) the brief's scope sets the proof bar at "re-emits losslessly through the existing state read/write lane, existing hook self-tests still pass," i.e. additive tolerance, not new enforcement; (2) `06s-verify-gates` already owns id *resolution* by both sides' agreement, and id *format* is the same family of check, so co-locating it there keeps one home for one concern instead of splitting format-here / resolution-there (DRY); (3) top-level `items:` array enforcement is a framework-wide validator change touching every schema, which is scope creep inside a contracts leaf whose job is additive fields (Systems/YAGNI).
- Fair statement of Codex's side: it is a real inversion that the *secondary* field (`extension_selection_log`) gets full per-entry enforcement through `item_fields` while the *primary* field (`selected_extension_ids`) gets none. If the operator wants selected ids type-guaranteed at write time, Codex's general (non-extension-specific) `items:` enhancement is the principled way to get it. That is the tradeoff synthesis must weigh.

My recommended resolution: leave `selected_extension_ids` enforced only as "absent, or whatever the writer emits," route per-id format to `06s` alongside dangling-id resolution, and drop or flag Codex's decorative `items: { type: string }` so the schema text does not imply enforcement the lane does not provide. Resolve toward Codex's validator enhancement only if the operator wants a write-time guarantee on selected ids.

Two non-forks worth recording for synthesis: Codex's rebuttal names `test-validate-mode-source.ts` as the preservation-test home while its independent position named `test-phase-advancement.ts`; both prove the same `advancePhase()` additive-field survival I endorsed, so pick whichever existing test is the natural host. And the schema-version residual I raised — schema `version: "1.1.0"` versus the template's `_schema_version: "1.0.0"` legacy-compat branch (`.claude/hooks/validation/validate-yaml-frontmatter.ts`) — is still unanswered by Codex and interacts with the "validates unchanged" criterion; synthesis should settle whether this leaf bumps the version.

Bottom line for round 2: one narrow fork survives — validator enforcement of `selected_extension_ids` (defer-to-`06s`, my call) versus a general `items:` validator enhancement (Codex's contingency) — and everything else is converged. Ready for synthesis.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
- 2026-06-13: Rebuttal addendum written against Codex's independent position; conceded the field-shape fork to flat top-level fields after grounding `validate-yaml-frontmatter.ts`, `hook-state.ts`, and the workspace-state template.
- 2026-06-13: Round-2 rebuttal-of-rebuttal written at operator request; field-shape fork confirmed converged on top-level fields, one narrow fork left (validator enforcement of `selected_extension_ids` vs deferring id-format to `06s-verify-gates`).

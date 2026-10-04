# Slot A: extension contributions (Q22)

2026-10-04, HEAD 89714d0ae.

## Evidence

- E1 Framework extensions with contributions: journey-strategy-buildout (5 contributions, `inputs` only), emdash-cms, emdash-add-offer, redirect-continuity (`contributions: []`), fixture-extension-proof (one contribution with `subroutines: [verify/invariant-adherence]` into `fixture-final-check`). Consumer repos under ~/Work: only copies of the same fixture (akrogon-repos mirror and worktrees). No real work uses contributed subroutines. Removing the key loses nothing that runs today.
- E2 Claims vs code:
  - `extensions/fixture-extension-proof/extension.md:66-71` says the merged order is `[verify/render-coverage, verify/invariant-adherence]`. False: blueprint phase `fixture-final-check` has `route: fixture-final` = `[verify/render-coverage]` (`test-verify/SKILL.md:70-71`), and the handoff has no field that could carry the extra entry.
  - `docs/extensions.md:35-45` and `extension-composition.md:58,62-65` admit the entries do not execute and say a contribution that must change dispatch "requires a `route:` on the target phase". The target phase lives in the base blueprint, so the extension cannot do that without editing the blueprint it extends.
  - `meta-create-extension/subroutines/finalize/write-definition.md:43` still tells authors "The contribution selected-target field is `subroutines`".
  - `hooks/tests/extension-verify-gates.test.ts:264-300` checks contributed entries exist on disk. `:334-356` checks duplicates against `phase.subroutines`, a key blueprints no longer carry (banned, routeless 8a). Both checks guard a field with no effect.
- E3 Extensions can already add work as their own phase: `phases[]` inserts a phase with its own `skill` and `route:` (routeless 8a). test-verify has an `invariant-adherence` route (`SKILL.md:80-81`).

## Options

- 22a Remove `subroutines` from contributions. A contribution adds `inputs` only. Extra work goes in an inserted phase with its own route. Update the fixture (insert a phase on route `invariant-adherence`, or drop the claim), the two docs, meta-create-extension, and the gate test; the extension validator rejects the key. Recommended: no real use, removes a field that validates and does nothing, and the size check and 21a refusal stay about one route per phase.
- 22b Contributions may set `route:` on the target phase (an override naming an existing route of the target skill). Two extensions naming different routes for one phase halt, like differing inputs. Works with the size check (still one named route). Cost: a new route per combination in the skill, and the base blueprint's route silently changes when an extension is selected. Only worth it if a real extension needs extra work inside the same worker's context.
- 22c Append contributed subroutines to the resolved route at handoff drafting. Brings back a per-handoff subroutine list the slim contract removed, the size check must compose lists, and routes stop being the whole truth. Not recommended.
- 22d Keep as is. Validated entries that never run: the same silent class 5a removed.

## Pitfalls

- R1 22a: an inserted phase is a separate fork with its own kit cost and its own checkpoint. Fine for verification work like invariant-adherence, wrong if the extra work must share the target worker's context. No case of that exists.
- R2 The fixture is how `framework:verify` proves the extension mechanism. Its proof must still cover a contribution (inputs merge) and an inserted phase after the change.
- R3 `extension-verify-gates.test.ts:334-356` reads `phase.subroutines`. Remove with the key, or it keeps testing nothing.

## Missing forks

None.

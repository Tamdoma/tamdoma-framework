# Repair R6: finalize and media offer scoping (B-F2)

## 1. Goal

Carry offer scope through `finalize/content-extraction-finalize` and `phases/media-asset-integration` so offer runs write only under the offer roots and leave hub data and assets byte-identical. Refines D9/AC5; plan check-fix notes add these surfaces.

## 2. Numbered acceptance criteria

1. `finalize/content-extraction-finalize.md` gains optional `offer_slug`: when bound, the media call runs with offer inputs, team-directory/location writes land under `src/offers/<slug>/data/`, the hero gate searches the offer data root, and brand delivery writes nothing shared (offer-specific brand variants go under `public/offers/<slug>/`; shared brand bytes are read-only, already deployed). Unbound behavior byte-identical.
2. `phases/media-asset-integration.md` gains optional `offer_slug`: when bound, manifests resolve under the offer data root, matches update the offer file (never the hub file with the same key), and photo/brand outputs land under `public/offers/<slug>/`. Unbound behavior byte-identical.
3. New media-bearing two-offer case in `test/offer-scoping/`: hub `home.json` + offer `home.json` + media manifest with a colliding key; asserts the hub file and shared assets are byte-identical after the offer run, the offer file carries the media, and brand outputs land correctly. Plus doc-contract greps pinning the new sections in both docs.
4. All existing `test/offer-scoping/` cases still pass.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/subroutines/finalize/content-extraction-finalize.md` (media call, team-directory, hero gate, brand copy)
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` (manifest resolution, brand/photo outputs)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` Offer-Scoped Outputs (pattern to mirror: bound section + unbound-identical note + checklist line)
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` (chain model + DOC_CONTRACTS pattern to extend)

## 4. Change list and needed interfaces

Prerequisites: R1 landed (shares `test/offer-scoping/` for fallout; R1 lands wave 1, this unit wave 3). Wave 3.
Owns: the two subroutine docs, `test/offer-scoping/`. No other file.
Consumes: R1's reservation shape (folders/routes, for fixture setup). Produces: scoped finalize/media contract.

## 5. Do-not, reasons and exceptions

- Do not change unbound behavior in either doc (every unbound path stays as written). Reason: shared procedures serve all flows. Exception: none.
- Do not touch the gate, deploy-core, reservation, or other fixtures. Reason: independent picks. Exception: none.
- Do not weaken existing fixture assertions. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `content-extraction-finalize.md` for criterion 1: `offer_slug` input + bound section + checklist line.
2. `media-asset-integration.md` for criterion 2: `offer_slug` input + bound section + checklist line.
3. Fixture for criteria 3-4: media-bearing case red before the doc edits (doc-contract fails), green after; existing cases green.
4. Run section 7 command.

Advisory size: about 4 files and under 18 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# kit-chrome Final-Shape Check 2 — Slot C

Two defects in the correction:

1. **Line 3 (`1a offices`) — `gbp-profiles.yaml` `phone` is nullable and non-E.164, and the file is absent on non-local sites.**
   - *Evidence:* `admin-add-business-records/scripts/business-facts.ts:104-106` allows `phone: string | null` with no E.164 enforcement; Buffalo `facts/gbp-profiles.yaml` stores hyphenated strings (`+1716-800-2847`), whereas Buffalo `footer.json:9,20,31` uses `tel:+17168002847`. Furthermore, `admin-add-business-records/scripts/check-business-facts.ts:7` requires `facts/gbp-profiles.yaml` only for `--scope local` (non-local sites have none; `shared-data-prepass.md:240` treats zero-hit as empty `contact`).
   - *Consequence:* Copying `gbp.phone` verbatim into `phoneHref` breaks on `null` or emits hyphenated `tel:` links unless non-`[+\d]` characters are stripped and `null`/blank omits `phoneHref`; requiring `gbp-profiles.yaml` unconditionally breaks non-local walks unless absent `gbp-profiles.yaml` cleanly emits empty `contact.offices` (or skips the join).

2. **Line 6 (`2a hero`) — standalone `comp-hero` bypasses `requiresConsumesShape`.**
   - *Evidence:* Both `verify-mockup-fidelity.js:93-95` and `scan-section-shape-alignment.ts:202` check only `comp-section-*` and `comp-block-*`, while `design-create-compositions/subroutines/build/template-composition.md:214` and `design-create-components/subroutines/phases/whole-skill-default.md:261` allow standalone `comp-hero` (without `comp-section-`).
   - *Consequence:* A library naming its hero `comp-hero` passes component validation without `consumes_shape: ["hero"]` and then halts late at composition finalize unless the unified `requiresConsumesShape` also covers `category === 'heroes-banners'` / `comp-hero*` (or hero components require the `comp-section-` prefix).

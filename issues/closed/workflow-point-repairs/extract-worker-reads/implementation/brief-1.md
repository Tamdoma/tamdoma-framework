# Sub-brief U1: manifest `context_paths` in compute-content-batch-assignments

## 1. Goal

Implement plan D1/D2: `prep/compute-content-batch-assignments` Step 4.5 writes `context_paths` on every manifest unit so `dev-extract-batch` workers can read the page's composition map and the shared meta lookup. Doc-only change.

## 2. Numbered acceptance criteria

1. Step 4.5 contains a rule assigning `context_paths: <list of repo-relative paths>` to every manifest unit, including units whose list would be empty.
2. The rule states, verbatim in effect:
   - a `custom` unit's entry names `<composition_maps_path>/custom/<page_id>.json`
   - a `family` representative (`review_only`) unit's entry names `<composition_maps_path>/templates/<family>.json`
   - a `secondary` unit gets no composition entry
   - every unit whose site produced the meta lookup additionally names `<output_path>/src/data/shared/meta-lookup.json`; under a bound `offer_slug` the path is `<output_path>/src/offers/<slug>/data/meta-lookup.json`
   - the meta-lookup entry is written only when that file exists on disk at manifest-write time (prepass wrote it only when `meta_mapping_path` was provided — conditional write, conditional listing)
3. The Step 4.5 YAML example carries `context_paths:` lines matching each unit's class.
4. The offer-scoped section notes the offer data-root resolution for `context_paths` entries.
5. The Validation Checklist gains one item covering `context_paths` on every unit.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` — the file you edit; Steps 4.5, offer-scoped section, Validation Checklist
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` :188, :195 — conditional `meta-lookup.json` write
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` :156 — how the lookup is consumed
- `.claude/skills/dev-extract-batch/SKILL.md` — the `reads` declaration that will consume these keys
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` only.

- Manifest unit shape gains `context_paths: string[]` of repo-relative paths, same convention as `spec_path` (paths as they were supplied by inputs; consumer resolves them against the repo root).
- `context_paths` must be present on every unit even when empty (`context_paths: []`) because `check-batch-reads` fails a unit missing a declared key.

Must land first: nothing. Consumed by: `dev-extract-batch` reads declaration (sibling unit), `batch-lane create` passthrough (already spreads whole units).

## 5. Do-not, reasons and exceptions

- Do not edit `spec_path` resolution or any other Step — out of scope; exception: none.
- Do not make `meta-lookup.json` unconditional — it is written only when `meta_mapping_path` was provided, so unconditional listing would fail `check-batch-reads` on sites without it; exception: none.
- Do not touch `check-batch-reads.ts`, `batch-lane.ts`, `batch-size-fit.ts` — list-valued entries and passthrough already work; exception: return a mismatch if live code contradicts.
- Do not add a new subroutine file or schema — the manifest shape is doc-driven; exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read the subroutine doc end to end (230 lines). Note the offer-scoped section and Step 4.5.
2. Edit Step 4.5: add the `context_paths` paragraph after the `spec_path` paragraph, covering criteria 1-2.
3. Update the Step 4.5 YAML example: one `context_paths:` line per unit consistent with its class (homepage = custom map + meta-lookup; `services-plumbing` representative = `templates/services.json` + meta-lookup; etc.).
4. Add the offer-scoped bullet: `context_paths` meta entry resolves under `src/offers/<slug>/data/meta-lookup.json` when `offer_slug` is bound.
5. Add the Validation Checklist item.
6. Run the Commands section; commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Doc renders the contract above; commands pass. This is a doc edit — no behavior test exists; criterion proof is the U4 test file landing later plus the U5 live run.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

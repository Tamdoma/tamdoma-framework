# Review B: isolated-variant-workers (check.review)

Base: `15e2c8d1606893a8acaddf89889e115f0f70b4e2`
Head: `f64e29c70da1be15c380ee111b319632c036e618` (48 files, +1142/−2258)
Scope: whole initial diff vs plan D1–D12/A1–A19, design exclusions, report. Blind; peer review not read.

## Verification evidence (independent, at head)

- `--render meta-batch-slot-2` on `fixture__mockups-r1-b2.json`: exit 0, own marker ×1, sibling markers ×0, `## Unit brief: variant-02` ×1, `## Subroutine: build/variant-builder` ×1.
- Repair handoff render: exit 0, `## Contracts` + `## Subroutine:` present, zero `^## Unit brief` sections, zero `## Library:` — inject skip correct.
- `check-batch-reads.ts design-variant-batch` on keyless item: exit 1, `unit v mode create missing required key tokens_path`.
- New tests: `variant-builder-no-browser.test.ts` + `direct-variant-route.test.ts` → 12 pass, 0 fail. No mocks/stubs/spies in either file.
- Deleted-name grep over both skill dirs: empty. Builder required strings present (`data-section`, `animation-timeline`, `prefers-reduced-motion`, `font-delivery`, `access.status: missing`); banned strings absent.
- Exclusions held: `repairs:`/`reads.repair`/model/effort untouched; assembler diff is Step 2 only; `one_of` byte-identical; audit `repairs_with` block untouched; `landing-variants` untouched.
- Full-suite evidence adopted from report (same head, no code change since): hooks:verify/skills:scan/sections:scan/contracts green; framework:verify blocked only by 2 base-reproduced pre-existing failures.
- No `AREA.md` in diff. Changed-behavior doc pages opened: skills `AREA.md` inject-context line (see N1), hooks `AREA.md` rules line (new rule follows one-file-per-rule; no doc change needed). All `AREA.md` paths referenced exist; no missing-path Fix.

## Findings

### F1 (Fix): repair worker instructions deleted from `design-variant-batch` Work

Base Work told repair units: read the existing artifact at `path`, change only what `repair.items` flags. Head Turn 1 reads only `batch.reads.create` keys with no mode branch, and the subroutine carries a single subordinate clause ("where `path` names the existing file to fix"). A repair unit dispatched via `repairs_with: design-variant-batch` (sibling flow merged at base) is never instructed to read its existing artifact, so minimal repair is left to improvisation. Reproducible defect and broken contract; the design excludes repairs from this leaf precisely so that behavior keeps working.

Prescription (minimal, compatible with A1): make Turn 1 mode-aware — `repair` field present reads the `batch.reads.repair` keys, else the `create` keys — and restore one Turn 2 sentence: for a repair unit, read the existing artifact at `path`, change only what `repair.items` flags, write to `output_path`.

### N1 (Nit): skills `AREA.md` inject-context parenthetical omits unit briefs

`.claude/skills/AREA.md` describes inject-context output as "(principles, kit, route-mapped libraries, route subroutines)". Batch workers now also receive `## Unit brief:` sections. The claim is not wrong (no "only"), but one phrase ("unit briefs") would keep the index accurate after this behavior change.

### N2 (Nit): fixture manifest `blueprint:` value is intentionally unresolvable

`batch-fixtures/manifest.yaml` points `blueprint:` at the 2-line `blueprint.yaml` stub, which `findBlueprintFile` could never resolve; only key presence matters to the generator, and all renders use the batch path or explicit routes. Harmless, but a one-line YAML comment saying so would prevent future confusion.

## Verdict

`fix` — one blocking finding (F1); two nits.

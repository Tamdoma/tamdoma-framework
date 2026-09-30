# Brief U6: Offer-scoped build docs plus chain fixture

## 1. Goal

Scope dev-build-astro data, component, and content outputs per offer without touching shared dirs. Covers plan D9 (data/component/content/font/finalize parts) and AC5 chain half.

## 2. Numbered acceptance criteria

1. With `offer_slug` bound: `prep/shared-data-prepass` writes navigation, chrome, datasets to `src/offers/<slug>/data/` and leaves `src/data/shared/` unchanged (read-only).
2. `prep/compute-content-batch-assignments` points every offer batch output and read at `src/offers/<slug>/data/`.
3. `phases/component-build`, `phases/content-extraction`, `phases/font-setup` write only under `src/offers/<slug>/` and `public/offers/<slug>/`; fonts and tokens scope under `[data-offer="<slug>"]`. Unbound runs keep today's paths.
4. `finalize/page-assembly-finalize` collects per-offer form entries for the offer run without dropping other offers.
5. New fixture dir `.claude/skills/dev-build-astro/test/offer-scoping/` runs a real two-offer chain (reservation then prepass then batch assignment) and asserts: each offer's files only in its own folders, `src/data/shared/` byte-identical after offer two, scoped tokens present.
6. Unbound runs produce zero diff from today (existing fixtures pass).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` (outputs l.29-44)
- `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (path section to copy)
- U5 `scripts/reserve-offer.ts` (offers.yaml shape, folders)

## 4. Change list and needed interfaces

Prerequisites: U5 landed (offers.yaml, folders, routes).
Owns: the 6 docs (shared-data-prepass, compute-content-batch-assignments, component-build, content-extraction, font-setup, page-assembly-finalize) plus `test/offer-scoping/`. Does not own `phases/page-assembly.md` (U7 owns it) or `test/offer-reservation/` (U5) or `test/offer-forms/`, `test/offer-privacy/` (U7).
Consumes: U5 folders/routes. Produces: scoped-output contract U7 page assembly relies on.

Interfaces:
- Offer data root: `src/offers/<slug>/data/`; public root: `public/offers/<slug>/`.
- Scope attribute: `[data-offer="<slug>"]` on offer root; tokens and font faces nest under it.
- Batch assignment outputs carry `output_dir` per offer batch.

## 5. Do-not, reasons and exceptions

- Do not edit `phases/page-assembly.md`; U7 owns it. Reason: avoid same-file conflict. Exception: none.
- Do not change unbound paths. Reason: create flow must stay identical. Exception: none.
- Do not write privacy-split or forms fixtures; U7 owns them. Reason: distinct dirs. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `shared-data-prepass.md` for criterion 1: offer-bound outputs section.
2. `compute-content-batch-assignments.md` for criterion 2: offer batch paths.
3. `component-build.md`, `content-extraction.md`, `font-setup.md` for criterion 3: one scoped-paths paragraph each plus scoping rule in font-setup.
4. `page-assembly-finalize.md` for criterion 4: per-offer collection note.
5. Fixture for criterion 5: two-offer chain asserting isolation and shared-dir identical. Derive assertions before doc edits where possible; show red then green.
6. Run section 7 command; report existing fixture suite result for criterion 6.

Advisory size: about 7 files and under 24 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Review A: font-variables

Base: `96edc7a12` · Reviewed head: `29e133e6d` (commits `252be5c3f` test, `c54cadcdf` resolver, `29e133e6d` halt literals). Verdict: **nits**.

## What was checked

- Full diff `origin/main...HEAD`: resolver (`collectProps`, `closeParen`, `splitArgs`, `substitute`, `resolveValue`, `scanFamilies`, `htmlBodies`), 5 synthetic fixtures, `recording` key in `SelfTestCase`, two halt-list lines.
- Done-criteria 1–5 traced to proofs: 18/18 self-test rows green, both recording `--dir` runs exit 0, halt literal present at `variant-assembler.md:195` and `publish.md:79`, `akrogon verify` green (`verify leaf 29e133e6d: green`).
- Resolver semantics read against locked decisions: union over all declarations of a property (criterion 3 case present and green), nested fallback recursion, undeclared-with-fallback passing, bare undeclared emitting `FONT_VAR_UNRESOLVED` naming the property, generic-only passing, `!important` stripped on property values, CSS-wide keywords contributing no family, cycle termination via `seen`.
- Trace of resolver edge cases against the code: `var()` at real function boundary only (leading-word-char skip), fallback split at first top-level comma, dead names emitted per-declaration first-occurrence via `touched`, file-level dedup.
- Docs: `grep -rn` for other `FONT_`/font-delivery doc surfaces — only `variant-assembler.md` and `publish.md` list halt literals; `whole-skill-mockup-refine.md:174` names only `FONT_NOTE_STALE` as the stale-note consequence (unchanged, correct); `variant-builder.md:127` authoring guidance unchanged. No documented behavior changed beyond the new literal. No `AREA.md` in the diff.

## Findings

### N1 (Nit): declared property resolving to nothing is silently dropped

Reproduction (handcrafted fixture, run 2026-10-17): `--empty: "";` plus `font-family: var(--empty)` as the file's only family path → exit 0, no line. In CSS this declaration is invalid at computed-value time (guaranteed-invalid `var()`). The code records dead names only for undeclared or cyclic properties, so a declared-but-empty property makes `var()` vanish instead of halting, and it also swallows the reference's fallback (`var(--empty, "A")` yields nothing, not `A` — though CSS-faithful, since a declared property never falls back).

Why deferred: no realistic source observed — it needs a producer to emit a custom property whose value carries no usable family (e.g. an empty-string family through the note), and under criterion 5 ("no font declarations still passes") a zero-family file passing is defensible; the note/gate checks still run. Evidence that would promote it: a recorded or generated variant emitting a consumed property that resolves to nothing while the file has no other family path.

## Notes on scope items verified clean

- `Sneaky Sans` correctly stale via the inactive `@media` declaration (union, not cascade) — criterion 3.
- `var(--x, fallback)` fallback split at the first top-level comma, so a fallback list `var(--x, "A", serif)` stays one argument; paren matching verified in code.
- `touched` order emits `FONT_VAR_UNRESOLVED` per first occurrence of each dead name per file.
- `Test-Change` trailer present on the frozen `check-font-delivery.ts` path (its blob changed since the plan.synthesis record).
- Fixture dirs have no `assets/` — consistent with `empty-fonts` precedent; no local-source fonts in synthetic notes, so `assets_root` is never joined.

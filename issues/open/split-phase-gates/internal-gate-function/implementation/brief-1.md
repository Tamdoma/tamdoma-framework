# Brief 1: fidelity gate — function over form (leaf internal-gate-function, U1)

## 1. Goal

Make the dev-build-astro mockup fidelity gate halt on missing sections, content or bindings only, and record form differences as non-blocking review findings. Implements plan.md D1, D2, D5. Owned paths:

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (only :771-778 checklist block and the :1291 `component_fidelity` row)

No shared test resource, no upstream unit. Landed first: nothing.

## 2. Acceptance criteria

1. A component whose `data-section` key matches a mockup section but whose `class` attribute holds the same tokens in different order produces exit 0 plus one `[FINDING]` line naming the section key. Same for a class set differing in tokens. Same for a component present but absent from the mockup (non-strict and strict alike).
2. A component missing entirely for a mockup `data-section` still exits 1 naming the key. An `id` mismatch and a `tag` mismatch still exit 1 (id is anchor binding, tag is section shape — both functional per plan D1).
3. `fidelity-gate.md` no longer instructs halting on class order, attribute order, element order, tag shape or meaning-preserving paraphrase; it blocks only on a missing mockup section, missing content, or missing interactive/data binding, and says findings go to the `fidelity_report` output non-blocking.
4. `whole-skill-default.md` :771-778 mirrors the same split and :1291's row reads as fidelity passing with form differences recorded as findings. No other line of that file changes.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (whole file; the checks to demote live in the mockup→component loop, the extras loop, and the library cross-reference block)
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (:50-65)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (:770-783, :1285-1295)
- `issues/open/split-phase-gates/internal-gate-function/plan.md` (D1, D2, D5, concrete scenario)
- `.pi/agent/skills/implement-issue/ponytail.md` in this repo? No — read `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**`verify-mockup-fidelity.js`:**
- Header comment: `0 = pass (findings may exist)` wording.
- Add class token multiset normalization: after `stripSectionPadding`, compare `cls.split(/\s+/).sort().join(' ')`, so token order never fails.
- Class mismatch (mockup↔component) and library-authority class mismatch: `errors.push` → `findings.push`.
- Tag mismatch and `id` mismatch: keep `errors.push` (blocking).
- Extras loop (`Component has data-section=... but mockup does not`): `strict` errors → `findings.push`; non-strict warnings → also findings (one category).
- Library unmatched comp (`Library comp-* ... has no matching data-section component`): strict errors → `findings.push`; non-strict warnings → findings.
- `_component-map.json` validation (`$schema`, status, source, category, `needs-creation`, `consumes_shape`, `COMPONENT_SHAPE_UNDECLARED`): unchanged — structural contract, stays errors/warnings as-is.
- Multiple markers per component, duplicate keys, `__INVALID_DYNAMIC__`, missing mockup/components dir, duplicate mockup keys: unchanged errors.
- Report: new `[FINDING]` section printed after `[WARN]`, before `[FAIL]`; `[PASS]` line still prints when errors is empty. Exit code semantics unchanged.

**`fidelity-gate.md` :54-60:** replace checklist + "If mismatch" paragraph with:
- Blocking checklist: every mockup `data-section` exists as a component; each section's content (headings, copy, list items) is present in the component or its data; each interactive element and data binding the mockup declares exists.
- Non-blocking: "Form differences — class string order, attribute order, element order, tag choice on non-section elements, paraphrase preserving meaning — are recorded as review findings in `fidelity_report`, not fixed and not halted."
- Blocking failure wording: "names the component file and the missing section, content or binding."

**`whole-skill-default.md`:** :771-778 rewritten to the same blocking/finding split (section/content/binding blocks; class order, attribute order, element order, paraphrase are findings). :778 sentence "Fidelity means matching, not improving." is removed or restated as covering functional match only — pick restatement, keep it short. :1291 row: `**Phase 7B fidelity check passes (missing sections/content/bindings block; form diffs recorded as findings)**` or equivalent.

## 5. Do-not, reasons and exceptions

- Do not touch `verify-composition-coverage.js`, `verify-astro-architecture.js`, `pre-page-gate.md` — owned by unit 2 (pre-page gate, sibling unit running in parallel). Exception: none; return a mismatch instead.
- Do not add content-diff checking inside the script (inner HTML comparison) — the plan keeps content judgment at prompt level; the script checks opening-tag markers only. Exception: a revised brief.
- Do not demote id/tag mismatches to findings — they are the kept functional block. Exception: a revised brief.
- Do not change the CLI flags, exit-code contract, or `[FAIL]`/`[WARN]`/`[PASS]` labels; `[FINDING]` is the only new output section. Exception: a revised brief.
- Do not edit files under `issues/` — leaf artifacts live in the registered checkout, not the worktree.
- Reasons restated: scope boundaries prevent two parallel workers colliding; interface stability keeps downstream consumers (`verify-astro-architecture.js` render-report path, verification-gates.json harness) working. Return a mismatch naming the conflict and smallest correction instead of widening scope.

## 6. Ordered steps

1. Edit `verify-mockup-fidelity.js` (AC1, AC2). Smoke both directions before committing: craft under `mktemp -d` a mockup `mockup.html` with two `data-section` blocks and a project `src/components/` with components whose class strings are reordered (`pass`) and with one section file removed (`fail`). Run `bun <worktree>/.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js <proj> --mockup-path <mock> --strict`; expect exit 0 with `[FINDING]` lines, then exit 1 naming the missing key. Also craft an `id`-mismatch case: exit 1. Record these runs for the report.
2. Edit `fidelity-gate.md` (AC3).
3. Edit `whole-skill-default.md` (AC4) — only the two named regions.
4. Run the section-7 command; commit all three files in one commit.

Size: ~3 files, under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=8f3ec3d53ab524c3430375eff6b5cc972f269eda bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. `bun install` first if `node_modules` is absent.

## 8. Done-when, evidence and report

- AC1-AC4 hold with the step-1 smoke outputs pasted.
- The section-7 command exits 0 (paste tail).
- Commit ID on top of the worktree HEAD, message `feat(internal-gate-function): fidelity gate checks function, records form as findings` or similar.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

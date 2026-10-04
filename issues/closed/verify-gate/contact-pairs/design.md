# Design: contact-pairs

## Binding decisions, verbatim

### Satellite size cap (chart verify-gate, forks/satellite-size.md)
Operator 2026-10-03, verbatim: "1a |" (after a simpler restatement on request, "eli, keep response structure")

- Q1 1a: add 5 contact field profiles to `CONTACT_FIELD_PROFILES`, for 8 profiles × 2 layouts = 16 pairs, covering the 15-site package. Each new profile differs in its field set, not only labels. A check fails when the largest package `size` exceeds the contact pair count or the editorial identity count. The site-nav e2e network returns to a real package size (10). Package sizes stay 5, 10, 15, and no-replacement allocation stays. Reason: profiles are data the renderer already draws. Foreclosed: 1b drop 10 and 15, 1c reuse pairs.

### Leaf criteria (chart verify-gate, 2026-10-03)
Dissolved by evidence, no operator question: akrogon `skills/chart-issues/assets/shapes.md:134` (af8d363) bars `merge_checks` commands from done-criteria, so no brief names `framework:verify`. `framework:verify:fast` is a `checks` command and stays nameable.

### Excluded here
- Gate composition: owned by verify-aliases.
- Reporting and main runs: owned by verify-aliases (Q1). Q2 needs no code.
- Area selection: owned by area-selector.
- Outcome inventory: owned by the six test-cleanup-* leaves, one folder group each.

### Off route (chart verify-gate)
- Fixing the 9 red steps of #115 (already fixed on main).
- Editing `issues/config.yaml` in a leaf. After the leaves merge, the operator points `checks` at `framework:verify:fast` and `test_changed` at `test:changed` on main.


### Locked: contact allocation (issues/closed/publisher-identity-contact/contact-page/design.md:8)
"QU-O1: every site type has a contact page with a renderer-owned form that submits to that site's own thank-you page. Fields carry no name, so nothing is sent. No Formspark, no keys, no inbox. The (field profile, layout) pair is allocated per site without replacement, read-only peers reserved first."

## Standing design

Standing design: `/home/ivan/Work/infra/akrogon/skills/chart-issues/assets/standing-design.md`

- Group-size rule: tested at real target size (15) with the real pool (must pass) and with a too-small pool (must get `CONTACT_PAIRS_EXHAUSTED`).
- Expected pair counts come from the schema and pool files, never from the allocator under test.
- No auth, secrets, backend mutations or outside calls are involved.

## Leaf architecture

- Owned: `satellite-vocabulary.ts` profiles, the size-fits check and its test, `dev-render-satellite/test/site-nav-e2e-run.ts` fixture size (now 5 affected sites plus read-only peer `site-7`), and any enum registration `test:satellite-vocabulary-enums` needs for the new profile ids.
- Unchanged: `network-plan.ts:703-705` halt, renderer layouts (`render-page.ts:406-430` draws profiles from data), package sizes, allocation without replacement.
- Exclusions: satellite test verdicts (test-cleanup-satellite), gate aliases (verify-aliases).

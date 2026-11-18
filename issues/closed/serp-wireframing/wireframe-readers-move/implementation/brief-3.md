# Brief 3: dev section root id and architecture rule pack (unit U3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/wireframe-readers-move-u3`. The repo root is that path, and all paths below are relative to it.

## 1. Goal

Each dev section container root renders `id={sectionId}`, the composition consumer id, so lock fragments land on a real element. The mockup fidelity gate accepts that dynamic root id and still refuses a literal mismatch. The architecture audit rule pack follows the live wireframe contract. Plan decisions: D11, D15 (rule pack part).

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 4'` passes (`[c4-build]`, `[c4-fidelity]`). These are planned tests, committed already, and you do not edit them.
2. Existing fidelity users stay green: `bun test ./.claude/hooks/tests/internal-gate-function.test.ts`.
3. `component-build.md` and `page-assembly.md` state the root id rule, and `architecture.md` no longer requires "Section Order (fixed)", "Section Contracts" or Required/Optional for arch-create-wireframe output.

## 3. Read first

- `.claude/hooks/tests/wireframe-readers-move.test.ts` (criterion 4 block: how the pattern is copied to `src/components/SectionContainer.astro` and rendered as `<SectionContainer sectionId={id}><p>{id}</p></SectionContainer>`, and the fidelity fixture)
- `.claude/skills/dev-build-astro/kit/pattern-component-template.astro` (kit pattern style and header comments)
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md:84-130` (section container props already include `sectionId`; Step 4 item 6 adds `data-section`)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:212-360` (section spreads; atom-mode wrapper ~357)
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (the root id compare ~262) and `scripts/lib/comp-section-scan.js` (`attrValue` reads only quoted values, so `id={sectionId}` reads as null today)
- `.claude/skills/dev-build-astro/kit/contracts.md` (the sectionId rows at lines 17, 32 and 73: consumer id = writer section id for single-source, `<source>--<slug>` for slices, or a `consumer` override)
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md:61-96` and the live contract it should match, `.claude/skills/arch-create-wireframe/kit/contracts.md` (a `## Sections` numbered kebab-id stem list, briefs under `wireframes/briefs/`, checked by the section-contract hook and the traceability gate)
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths:

- `.claude/skills/dev-build-astro/kit/pattern-section-container.astro` (new)
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (and `scripts/lib/comp-section-scan.js` only if the change belongs there)
- `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md`

There are no prerequisites. The shared resource is the repo `node_modules/astro`, read-only.

1. **New `kit/pattern-section-container.astro`.**
   - Props are `sectionId: string` and `className?: string`, with a default slot.
   - The root is `<section data-section="<root-name>" id={sectionId} class=...><slot /></section>`.
   - The header comments say:
     - `data-section` is the static component root name (component-build Step 4.6, which `verify-mockup-fidelity.js` needs as a static value)
     - `id` is the consumer id that page-assembly passes
   - It must build with the repo Astro in the test's tmp project.
2. **`component-build.md` Step 4:** a section container root renders `id={sectionId}` (copy the root from the pattern), replacing any literal mockup root id. Name the pattern in the checklist (~173).
3. **`page-assembly.md`:** each section container gets `sectionId=<the section's consumer id>` (the extracted `sectionId` key), including the atom-mode wrapper (~357) and the examples.
4. **`verify-mockup-fidelity.js`:**
   - A component root whose id attribute is the expression `{sectionId}` matches the mockup root id.
   - A literal id still must equal the mockup id (the `id mismatch for "<key>"` error, exit 1).
   - An absent component id against a mockup id stays an error.
   - Keep the change minimal at the root-id compare, or in `attrValue`'s caller if that is where the expression is read.
5. **`architecture.md` 61-96:** replace the arch-create-wireframe rules with the live contract:
   - each stem list is a numbered `## Sections` list of kebab-case ids with no metadata
   - stem and page briefs exist under `wireframes/briefs/`
   - checks are the section-contract hook and the traceability gate

   Keep the file's rule format.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture. Planned tests are A's, and a wrong or red planned test is a mismatch returned to A. The exception is none.
- Do not make `data-section` dynamic. The fidelity gate identifies components by a static `data-section`.
- Do not touch EmDash files (`kit/emdash/*`), which are out of scope (plan L3).
- Do not touch `skill-dependencies.yaml`, write-content or design-create-compositions. A and other units own them. The exception is a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface. The exception is a revised brief from A.

Restated: tests are A's (exception none); `data-section` stays static for the gate; EmDash is out of scope; other paths belong to other units (exception a revised brief); mismatches go to A.

## 6. Ordered steps

1. Install with `bun install --frozen-lockfile --backend=copyfile`. Run criterion 1 red.
2. Add the pattern. Run `[c4-build]` green.
3. Edit fidelity. Run `[c4-fidelity]` green, then criterion 2.
4. Edit `component-build.md`, `page-assembly.md` and `architecture.md`.
5. Commit once.

Advisory size: 5 files, under 25 turns.

## 7. Commands

- `akrogon run-check --name u3-c4 -- bun test ./.claude/hooks/tests/wireframe-readers-move.test.ts -t 'criterion 4'`
- `akrogon run-check --name u3-gate -- bun test ./.claude/hooks/tests/internal-gate-function.test.ts`

## 8. Done-when, evidence and report

All criteria are green, with the cited `check <label>: <exit> <path>` lines, and one commit is on the worktree's detached HEAD. The commit message has no co-author line. This unit changes no existing test file, so it needs no `Test-Change` trailer. Return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

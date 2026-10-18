# Plan: gate-anchors-labels

Gate 12 resolves `#frag` targets against the ids in the composition unit's bound
approved mockup (in addition to writer heading slugs), and its writer inventory
treats landing-copy structural labels as structure instead of required copy.

## Decisions

- D1. `check-candidate-bindings.js` gains optional flag `--mockup <html>` valid
  only for single-page (`composition-v1`) compositions; with a `pages[]`
  template composition it halts `INVALID_INPUT` (a bound mockup never covers
  member pages). When passed, quoted `id="…"` values in the markup join
  `fragments[ownRoute]` — the same anchor list writer heading slugs already
  fill, the "in addition to" merge the locked design takes (option b). A
  missing or unreadable file halts `INVALID_INPUT`; flag absent is the shipped
  no-binding case and keeps current behavior (the artifact is bound by the
  flag, never guessed from the filesystem).
- D2. `candidate-binding.js` becomes role-aware per the landing copy contract:
  - `isLandingCopyMarkdown(text)` (new export): true when the file opens the
    contract's H1 `Landing Page Copy:` (`^#\s+Landing Page Copy:`), the shape
    `landing-page-copy.template.md` declares and real output uses.
  - Section/field label levels are read from that contract file once per
    process (its `^#{1,6}` heading levels: `{2,3}` today); a heading unit at a
    label level inside a `landingCopy` source gets `role: 'label'`. Labels stay
    real units (resolvable, claimable, valid containers) — only their required-
    copy standing changes. Contract unreadable → no label roles (current
    behavior, never a halt inside a check).
  - `unbound-unit` in `checkBinding` skips `role: 'label'` units; every other
    unit — display-heading bodies, bridge lines, `**Button:**`/`**Click
    Trigger:**` notes — stays required. Non-landing sources are unchanged, so
    H2s elsewhere still report (the rejected "ignore all H2s" path is not
    taken).
  - `check-extracted-entries.js` reads the same inventory: it computes
    `isLandingCopyMarkdown` on the writer file, passes `landingCopy` into
    `buildInventory`, and its `auditCoverage` skips `role: 'label'` units —
    shared owner D2, criterion 6.
- D3. `composition-validator.md`: Gates 12 and 13 invocations gain `[--mockup
  <file>]` with one line binding the value to `manifest.yaml`
  `units[].mockup_path` of the unit whose `path` equals this composition's
  path relative to `output_path` (null/absent → omit; template units always
  null). Plus one line that landing-copy H2/H3 labels are structure, not
  required units. The CLI header comment gains the flag and the line on label
  units.
- D4. Design's open questions answered: the bound mockup artifact is the
  output manifest's `units[].mockup_path` (set by `prep/page-planner` from the
  skill's `mockup_path` input); the image-ref branch stays without fragments
  (noted, out of scope).

## Read-first

- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
  — flag parser, `fragments` map build (lines ~240-252), ownRoute per page
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
  — `parseSourceUnits`, `buildInventory`, `unbound-unit` loop, exports
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  writer parse + `auditCoverage` (lines ~411-435, ~545-555)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
  — Gate 12/13 invocations
- `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md`
  — manifest `mockup_path` semantics
- `.claude/skills/write-draft-landing-copy/kit/landing-page-copy.template.md`
  — the role contract (H1, `##` section labels, `###` field labels)
- `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md`
  — real `write-draft-landing-copy` output (the real case)
- `.claude/hooks/tests/composition-spine.test.ts` — stage 5/9 Gate-12 surfaces
- `.claude/skills/design-create-compositions/test/action-check-fixtures/` +
  `test/verify-action-check-fixtures.js` — CLI fixture runner
- `.claude/skills/dev-build-astro/test/check-extracted-entries/` +
  `scripts/verify-check-extracted-entries-fixtures.ts` — the other fixture runner
- `learnings/LESSONS.md` — leaf-worktree needs `bun install` (done this pass)

## Interfaces

- `isLandingCopyMarkdown(text: string) -> boolean` (new export)
- `buildInventory` accepts `{id, markdown, landingCopy?}`; heading units may
  carry `role: 'label'`
- CLI flag `--mockup <html>` on `check-candidate-bindings.js`
- `verify-action-check-fixtures.js` forwards `case.json` `flags.mockup` as a
  case-relative `--mockup` path
- `check-extracted-entries.js`: same `landingCopy` detection + label-aware
  `auditCoverage`

## Waves

### Wave 1 — role-aware inventory, mockup fragments, both check callers, docs

Paths owned:
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`
- `.claude/skills/design-create-compositions/kit/contracts.md` (one line:
  mockup ids count for CUSTOM-page fragments)

Wave 1 is the only wave (serial-solo: one unit → A implements the plan).
The committed test/fixture files change only if the reds expose a mismatch.

## Done-criteria proofs

| # | Criterion | Test | Command | Observation |
|---|-----------|------|---------|-------------|
| 1 | Landing page with mockup-id CTAs passes, labels not flagged | New case `action-check-fixtures/cases/landing-anchors-labels`: real month-end-review copy (markers+frontmatter added), synthetic mockup with `id="month-end-review-form"`, composition binding all copy, `ctaHref: '#month-end-review-form'`; `expectExit:0`, no findings | `akrogon run-check --name criterion-1 -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` | today `unknown flag --mockup` HALT; after: exit 0, no `unresolved-ref` on the CTA, no `unbound-unit` on `##`/`###` label units |
| 2 | Dropped mockup id still fails | New case `landing-missing-anchor`: same inputs, mockup id removed; expects `unresolved-ref ctaHref=#month-end-review-form` | same runner | today: HALT on flag; after: exactly the `unresolved-ref` finding, exit 1 |
| 3 | Removed display heading still fails | New case `landing-dropped-heading`: writer file minus the `### Headline` body paragraph; expects `unresolved-ref hero#paragraph-2` | same runner | today: expected line emitted but drowned in `unbound-unit` label noise (exact-match red); after: exactly one finding |
| 4 | Bridge and note bodies still required | New cases `landing-dropped-note` (writer file minus the Founder Note signature paragraph; expects `unresolved-ref social-proof#paragraph-7`) and `landing-dropped-bridge` (writer file minus the `**Button:**`/`**Click Trigger:**` paragraph under `### Primary CTA`; expects `unresolved-ref hero#paragraph-4`) | same runner | same red shape as C3; after: exactly one finding each |
| 5 | Recorded composition still passes | Existing spine tests: stage-5 `unmodified recording produces zero findings` and stage-9 `flagged Gate 12/13 CLI emits no findings` | `akrogon run-check --name criterion-5 -- bun test ./.claude/hooks/tests/composition-spine.test.ts` | green today and after — the merge and label flag leave service-family inventory and no-flag CLI runs unchanged |
| 6 | Extracted-entries reads the same inventory | New fixture `check-extracted-entries/landing-labels`: landing-shaped writer file, composition binding both marker sections, entries matching copy values; expect pass | `akrogon run-check --name criterion-6 -- bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` | today: `unbound-unit` on `hero#hero-section` etc. via `auditCoverage`; after: exit 0 |

Each command is an existing runner at AKROGON_BASE; no new proof machinery.

## Verification

- `akrogon run-check --name criterion-1 -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`
  (also covers criteria 2, 3, 4 and the existing 21 cases)
- `akrogon run-check --name criterion-5 -- bun test ./.claude/hooks/tests/composition-spine.test.ts`
- `akrogon run-check --name criterion-6 -- bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`

Rerun triggers: any edit under `design-create-compositions/scripts/` or
`dev-build-astro/scripts/check-extracted-entries.js` → criteria 1-6; edits to
`write-draft-landing-copy/kit/landing-page-copy.template.md` → criteria 1, 4.
Sizes: seconds each.

## Doc impact

- `composition-validator.md` (agent doc): `--mockup` on both gate invocations +
  the manifest binding line + the label line.
- `kit/contracts.md` (agent doc): one line that mockup ids count for CUSTOM-page
  fragments.
- `check-candidate-bindings.js` header comment (code doc): flag + label units.
- No human doc is affected.

## Open limitations

- Landing detection binds the contract's H1 `Landing Page Copy:`; copy that
  drops or rewrites the title gets no label roles (current behavior — labels
  still demand binding). Writer files from older output shapes (e.g. Buffalo
  `# <Name> Landing Page Copy`) are outside the contract shape and stay
  role-less.
- `--mockup` binds one file to one custom composition; multi-mockup
  composition mapping is out of scope, matching `page-planner`'s single-
  mockup contract.

## Red evidence (plan.synthesis, before implementation)

Run this pass, worktree, before implementation:

- criterion-1: `[FAIL] landing-anchors-labels exit=1 want 0 stderr=HALT:
  INVALID_INPUT: unknown flag --mockup`.
- criterion-2: `[FAIL] landing-missing-anchor findings=[] want
  [unresolved-ref ctaHref=#month-end-review-form]` — flag halt precedes
  findings.
- criterion-3: `[FAIL] landing-dropped-heading findings=[] want
  [unresolved-ref hero#paragraph-4]` — same halt.
- criterion-4: `[FAIL] landing-dropped-note findings=[] want
  [unresolved-ref social-proof#paragraph-7]` and `[FAIL]
  landing-dropped-bridge findings=[] want [unresolved-ref
  hero#paragraph-4]` — same halt.
- criterion-6: `[FAIL] landing-labels ... expected exit 0, got 1:
  landing hero unbound-unit hero#hero-section / landing form unbound-unit
  form#sitter-form` — the two `##` label units are the whole delta; the
  `###` field labels need no exemption to pass (their children collapse
  under the parent in `auditCoverage`), but the role marks every
  contract-label level.
- criterion-5 stays green throughout (regression guard, not a red).
- All 21 pre-existing action-check cases and the remaining
  extracted-entries fixtures pass unchanged.

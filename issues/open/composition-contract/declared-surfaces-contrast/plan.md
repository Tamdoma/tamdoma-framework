# Plan: declared-surfaces-contrast

Debate off (`debate: "no"`): synthesized directly from brief, design, and live surfaces.
Sources: leaf brief/design, surveys `survey-design.md`, `survey-build.md`, `survey-infra.md` in this folder, `learnings/LESSONS.md`.

## Decisions

- **D1 — Declared-background class naming.** A declared background `<name>` emits CSS class `bg-surface-<name>` binding background plus all five role variables (`--role-body|heading|muted|link|inverse`); `text-role-*` utilities are unchanged. Legacy `bg-surface-base|card|elevated` composition values resolve by name match to declared backgrounds `base|card|elevated`; an unmatched value is a validation error, no migration. This is what makes criterion 2's "existing `bg-surface-*` values build as the class of the matching declared background" literal, and it keeps kit `.astro` templates, `generate-status-pages.mjs`, satellite renderers, and composition-spine recordings valid without edits.
- **D2 — Three-state `background` contract.** `background` in composition-v1 / template-composition-v1 is: omitted or empty = inherit; `"<declared-name>"` = named declared background; `{"component_owned": {"component": "<comp-*>", "variant": "<variant>"}}` = the named component paints its own surface and the build adds no background class. String values must resolve to a declared background name; `component_owned.component` must be a valid `comp-*` ID from `_component-map.json`. `bodyBackground` accepts only a declared name (page body has no component owner). The component-ownership concept aligns with the existing atom-mode "wrapper owns spacing, background" language (contracts.md:216-222) but is a new field — no prior field distinguishes component-painted surfaces.
- **D3 — Removal surface.** Delete: rule 20 (contracts.md:322), Gate 6 item 1 HALT + checklist item (composition-validator.md:147, :339; Gate 6 keeps its heading for warnings 2-3), Check 16's Check 3 block only (composition-checks.js:221-233 — per-branch comment numbering, no renumbering needed), `validateBackgroundParity` + its loop + `BACKGROUND_PARITY` docs-code entries (verify-composition-rules-fixtures.js:146-157,190-194,228; verify-canonical-section-coherence-fixtures.js:179), alternation instructions (quickref.md:36-42, page-composition.md:100-106 + :207 checklist, template-composition.md:242, SKILL.md:232/241/254 examples, component-construction.md:187, section-extraction.md:113, whole-skill-default.md:280/361, components contracts.md:466, mockup-to-components-guide.md:195). `content-separation-patterns.md:394-430` transitional-background subsection rules become guidance (form preference), not mandates — same class as other form judgments per the 3a lens.
- **D4 — Own website reader in verify-token-contrast.ts.** Replace the `parseContrastTokens` import (:10) with a reader in the same file: accepts any declared background names under `surface_foreground` plus the legacy `base|card|elevated` shape (satellite stamps via `stampTokensFile` and `verification-gates.test.ts:60-90` assert legacy acceptance — both preserved). Keep numeric helpers imported from `contrast-core.ts` (parseColor/compositeColor/relativeLuminance/contrastRatio/isLargeText). Verify completeness and resolvability of every declared pair plus WCAG AA on the pairs the design uses; drop the universal cross-product ratio check and `assertExactKeys` on surface names. `stampTokensFile`, `runCases`, `--verify/--stamp/--self-test` CLI unchanged; rewrite self-test fixture strings to the declared-names shape, keep one legacy-shape fixture.
- **D5 — Contrast measurement as a test-verify subroutine + Playwright script.** New `test-verify/subroutines/verify/text-contrast-measurement.md` (contract doc: inputs `phase_handoff_path` required, `dist_root` optional-per-subroutine but required by this leaf's usage, `coverage_basis` line, findings via gate-repairs.ts kind `failing_checks`) invoking new `test-verify/scripts/measure-text-contrast.ts`. The script uses `parseDistRoot`/`assertDistRoot` from `dev-build-astro/scripts/lib/dist-dir.js` (cross-skill lib import is established: verify-token-contrast.ts:10 already imports a satellite lib), enumerates routes from the published inventory (`routes` in the build-origin record, else dist HTML walk), serves dist via `_shared/libraries/static-http.mjs` `serveStatic`, and measures with Playwright `chromium` (headless, `--trace=on`, no video) per design. Collector is a `page.evaluate` DOM function extending `page-measure.mjs` `EXPR_CONTRAST`: text on element-with-children parents counted, no 60-element cap, alpha-composited and root backgrounds resolved, font size/weight recorded, link/button text held to the 4.5:1 text threshold (3:1 only ≥18pt or ≥14pt bold). Background over image/gradient/opacity/pseudo-element → `unresolved`, never a pass. Viewports 360 and 1440; schemes enumerated from emitted CSS `prefers-color-scheme` presence plus light (always). Finding shape: `{route, viewport, scheme, selector, ratio, threshold, state: fail|unresolved, producer}` where producer resolves from the page's composition record component, else `dev-build-astro` (assembly produced the wrapper).
- **D6 — Recordings in a new fixture, not the spine.** New `.claude/hooks/tests/fixtures/declared-surfaces/` with three recordings (design-system on a four-background brief; composer producing all three states; components producing a component-owned background) in spine recording shape (meta.json with stage/skill/captured_at/claude_version/revision_hint/launch, session.json, handoff.json, transcript-child.jsonl, captures/, output/, inputs/) plus adapted `scripts/capture.ts` and replay test `.claude/hooks/tests/declared-surfaces.test.ts`. Spine is NOT re-recorded: its `bg-surface-*` outputs stay valid under D1's name-match rule. Consumer: `createAcceptanceConsumer({root: <worktree>})` after the wave-1/2 instruction edits are committed (DirtyWorktreeError otherwise); launch `claude-sonnet-5-5`/`medium`/`skipPermissions:false`; `checkChildTier` asserted against each skill's SKILL.md frontmatter pin (all three pin `claude-opus-5-5`/`medium` today).
- **D7 — Fixture site seeded from recordings, built in-test.** New `dev-build-astro/test/declared-surfaces/` Astro fixture (mpa-navigation precedent): `bun install`, `bunx astro build`, build-origin integration writing `.build-origin.json`/`.build-published.json`, a planted decoy `dist/` proving `--dist-root` wins. Its tokens.yaml, compositions, and component sources are COPIED from the recordings' `output/` by a seed script asserting provenance (hash manifest written at seed time) — never hand-written (criterion 9). Playwright spec runs the measure script against the built dist: covers custom + template + secondary + 404 + thank-you + form-error pages at both viewports in each scheme; one template page carries a low-contrast pair (fail names page + producer), then the spec applies the fix and re-runs to pass; one image-backed section asserts `unresolved`; negative `dist_root` cases (missing/empty/file/foreign-build) assert named errors with no rebuild.
- **D8 — Blueprint wiring.** One coverage row per blueprint carrying `development-render-verify` (local-business-website.md, ecommerce-website.md, national-brand-website.md, advertising-landing-page.md): `test-verify | verification-phase | development-render-verify | <new failure_code> | .claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md`. test-verify SKILL.md route lists gain `verify/text-contrast-measurement` in `default`, `render`, and `render-minimal` (the routes development-render-verify uses).

## Resolved interpretations (notes for review)

- Brief/design "(Sonnet 5.5)" names the launch model for `launchSkillSession`; child skill models keep their SKILL.md pins and are verified by `checkChildTier` against those pins (spine precedent: sonnet-5-5 launch, opus-5-5 child, replay green). No skill frontmatter repins — repinning production skills is not a design surface.
- Design mandates Playwright for the end-to-end contrast proof; the production script uses the same Playwright collector so proof and production exercise identical code, at the cost of a heavier consumer dependency than blepsis.
- Rule 20 deletion leaves rules numbered 1-19 in contracts.md; no renumbering (deleted tail entry).
- Conflicts between brief and design: none found. Design line hints drifted (color-system.md is under `subroutines/tokens/`, rule 20 is :322, Check 3 lives in dev-build-astro) — actual paths above are authoritative.

## Read-first paths

- `.claude/skills/design-create-design-system/subroutines/tokens/color-system.md` (surface section :31-64), `kit/pattern-tokens-template.yaml:136-186`, `scripts/verify-token-contrast.ts` (whole file)
- `.claude/skills/design-create-compositions/kit/contracts.md:40-100,310-330`, `subroutines/finalize/composition-validator.md:140-160`, `scripts/verify-composition-rules-fixtures.js`
- `.claude/skills/design-create-components/kit/contracts.md:430-470`, `libraries/tailwind-rule.md`
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:184-200`, `libraries/tailwind-integration.md:45-128`, `scripts/lib/architecture/composition-checks.js:200-255`, `scripts/lib/dist-dir.js`
- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (subroutine contract shape), `_shared/libraries/page-measure.mjs`, `_shared/libraries/static-http.mjs`, `_shared/scripts/gate-repairs.ts`
- `.claude/hooks/tests/fixtures/composition-spine/` (recording shape), `.claude/hooks/tests/composition-spine.test.ts`, `.claude/workflow/scripts/lib/session-trace.ts`, `context-acceptance-consumer.ts`
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (in-test Astro build precedent), `kit/pattern-build-origin.cjs`
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` (numeric helpers only — do not edit), `audit-core.ts:1083` (measured-evidence precedent)

## Interfaces

- `tokens.yaml`: `semantic.colors.<scheme>.surface_foreground` becomes a map keyed by declared background names, each mapping the five foreground roles; legacy `base|card|elevated` keys remain valid input.
- Section `background`: `undefined | "" | "<declared-name>" | {component_owned: {component: string, variant: string}}`.
- `measure-text-contrast.ts` CLI: `<project-path> --dist-root <abs-path>` → JSON report `{findings: [{route, viewport, scheme, selector, ratio, threshold, state, producer}], coverage_basis}`; exits nonzero on any `fail` (not on `unresolved` alone — findings route to producer, per the no-HALT lens the agent reports them); named `DIST_ROOT_*` errors reuse dist-dir.js codes.
- Recording `meta.json` shape per spine; replay asserts one dispatch of the named skill, argv contains model/effort/`--allowedTools Skill`, `checkChildTier` vs live SKILL.md pin.

## File/criterion checklist by wave

### Wave 1

**U1 — design-system declared backgrounds** (criteria 1, 8a)
- `.claude/skills/design-create-design-system/SKILL.md:257`
- `subroutines/tokens/color-system.md:31-79` (declared names, link/button text threshold fix :61-62, declared-pair verification)
- `kit/pattern-tokens-template.yaml:136-186`, `kit/design-system-template.md:51-57,108-120`, `kit/quickref.md:43-45`
- `libraries/tailwind-colors.md:98-126,137-157,183-193` (remove accent-on-every-surface :145 and accent/white :151-153 rules), `libraries/wcag-contrast.md:111-112`
- `scripts/verify-token-contrast.ts` (own reader per D4) + self-test fixture strings
- Proof: `bun run test:token-contrast`

**U2 — composition three-state contract + parity removal** (criteria 2, 3)
- `.claude/skills/design-create-compositions/kit/contracts.md` (:45,:61,:80, examples :96-158, :177, rule 20 :322)
- `kit/quickref.md:36-42`, `SKILL.md:194,222-258` examples
- `subroutines/build/page-composition.md:100-106,186,207`, `subroutines/build/template-composition.md:242`
- `subroutines/finalize/composition-validator.md:144-151,:339`
- `scripts/verify-composition-rules-fixtures.js` (delete parity fn/loop/docs-entry), `scripts/verify-canonical-section-coherence-fixtures.js:179`
- `kit/fixtures/composition-rules/*.json` — all 13 rewritten to three-state values; `background-parity-negative.json` → pass case; add a `component_owned` positive + an undeclared-name negative
- Proof: `bun run test:composition-rules test:canonical-section-coherence`

**U3 — components surfaces** (criteria 2, 8c)
- `.claude/skills/design-create-components/kit/contracts.md` (:184, :430-445, :451, :462, :466)
- `libraries/tailwind-rule.md:26-27`, `subroutines/phases/whole-skill-default.md:152,280,308,345-361`
- `subroutines/analysis/section-extraction.md:92,113`, `subroutines/build/component-construction.md:187`
- `libraries/canonical-sections/client-gallery.md:63`, `service-area-grid.md:83`
- Proof: `bun run test:local-business-coverage test:ecommerce-coverage` (canonical-section fixtures)

### Wave 2

**U4 — dev-build-astro consumption + check removal** (criteria 2, 3)
- `libraries/tailwind-integration.md:45-128` (declared-name utility emission), `libraries/tailwind-integration-reference.md:41-126`
- `subroutines/phases/page-assembly.md:194,218,240,340,397` (three-state resolution incl. component_owned → no class)
- `subroutines/phases/whole-skill-default.md:293-297,885`, `libraries/content-separation-patterns.md:394-430` (D3 guidance), `libraries/mockup-to-components-guide.md:195`
- `scripts/lib/architecture/composition-checks.js:221-233` (delete Check 3 block)
- `kit/contracts.md:120-141,195-196`; kit `.astro` templates + `scripts/generate-status-pages.mjs` need no text change under D1 (class names identical); verify each emits declared-name classes from tokens
- Proof: `bun run test:sb-arch-selftests` (architecture gate self-tests)

**U5 — contrast measurement script + wiring** (criteria 4, 6)
- new `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md`
- new `.claude/skills/test-verify/scripts/measure-text-contrast.ts` + `--self-test` mode with dist_root negative fixtures (missing/empty/file/foreign — dist-dir fixture precedent)
- `.claude/skills/test-verify/SKILL.md` route lists + subroutine table
- 4 blueprint coverage rows (D8)
- Proof: script `--self-test` + `bun run contracts:verify`

### Wave 3

**U6 — three recorded runs** (criterion 8)
- new `.claude/hooks/tests/fixtures/declared-surfaces/` (capture script, handoffs, recordings)
- new `.claude/hooks/tests/declared-surfaces.test.ts` (offline replay)
- Prereq: U1-U3 committed; runs `createAcceptanceConsumer({root: worktree})`
- Shared resource: `.temp/proof-34b/consumer` (flocked rebuild; sequential within the unit)
- Proof: `bun test --isolate ./.claude/hooks/tests/declared-surfaces.test.ts` (replays)

### Wave 4

**U7 — built fixture site + e2e proof** (criteria 4, 5, 6, 7, 9)
- new `.claude/skills/dev-build-astro/test/declared-surfaces/` (Astro project, seed-from-recordings script + hash manifest, playwright spec)
- package.json `test:e2e:declared-surfaces` entry; opt-in `framework:verify:core` decision: leave OUT (slow e2e, matches other `test:e2e:*` being selective — only `test:e2e:emdash-kit` is in core; new entry goes alongside, callable directly). Reconsider at check: brief names `checks` = parity/contracts/test only, so e2e stays a named leaf proof, not a merge_check.
- regenerate `.claude/hooks/checksums.json` LAST (new .ts test file; lesson 2026-10-07: regen must follow the final hook-tree edit)
- Proof: `bun run test:e2e:declared-surfaces`

Restart boundaries (slow leaf): per-recording capture is independent (rerun one stage without others); fixture-site seed → build → measure are separately rerunnable; e2e spec caches the built dist between measure assertions.

## Done-criterion proofs

| # | Proof command / artifact | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun run test:token-contrast` + emitted-CSS assertion in U7 e2e (built CSS contains `.bg-surface-<name>` per declared background) | closed vocabulary residue; reader rejecting declared names; broken stamps | seconds | any U1 or tokens change |
| 2 | `bun run test:composition-rules` (new three-state fixtures) + U7 build output inspection (component-owned section has no bg class) | validator not recognizing states; build injecting background on component-owned | seconds / minutes | any contract or assembly change |
| 3 | `bun run test:composition-rules` (rewritten parity-negative passes) | parity gate residue | seconds | validator/fixture change |
| 4 | U7 playwright spec asserting every inventory page × 2 viewports × emitted schemes measured; report `coverage_basis` | missed pages/viewports/schemes; wrong thresholds | minutes | script or fixture change |
| 5 | U7 spec staged assertions: fail run names page+producer → fix → pass run; image-section `unresolved` | silent pass on low contrast; unresolved reported as pass | minutes | script change |
| 6 | `measure-text-contrast.ts --self-test` + spec negative cases (decoy dist) | fallback/rebuild instead of named error | seconds | script change |
| 7 | `bun run test:satellite-tokens test:render-satellite test:renderer-colour test:audit-satellite-network test:satellite-fixture-network` + legacy-stamp assertion in `test:token-contrast` | satellite palette/carrier/renderer drift from shared-helper edits | minutes | any contrast-core-adjacent change |
| 8 | `bun run hooks:selftest` replaying `declared-surfaces.test.ts`; meta.json carries source/revision/date/capture command; `checkChildTier` per recording | unrecorded or unreplayable instruction runs; missing effort fields | minutes | recording or skill change |
| 9 | seed script hash manifest + `bun run test:e2e:declared-surfaces` | hand-patched fixture inputs | minutes | seed or recording change |

Checks (leaf scope): `bun run hooks:parity && bun run contracts:verify` plus the criterion commands. No `merge_checks` additions beyond configured `framework:verify` at merge.

## Docs affected

- Agent docs: all files listed per unit above (skill instruction surfaces).
- Human docs: none — `grep -rln "bg-surface" .claude/docs/ .claude/agents/` returns no hits.

## Implementation notes

- 2026-10-07: AKROGON_BASE for `test_changed` is `148482e13f14200191a612a986f774c62574cf7c` (merge-base of the leaf branch and main). Worker worktrees live at `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/declared-surfaces-contrast-u<N>` (config `worktree_store`).
- 2026-10-07: `test_changed` resolves to `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`; each worker installs dependencies (`bun install`) in its own worktree before running it (lesson 2026-10-05).
- 2026-10-07: the contrast script file is `.ts` (`test-verify/scripts/measure-text-contrast.ts`) run by bun in the subroutine, matching test-verify TS scripts (verify-spec-contracts.ts); it imports `dist-dir.js` via `createRequire` since that lib is CJS.
- 2026-10-07: recording stages are named `design-system`, `composer`, `components` under `fixtures/declared-surfaces/recordings/`.

## Open limitation preserved

Sections over images, gradients, opacity, or pseudo-elements report `unresolved` forever — the agent's W3C G18 pixel-evidence step is a repair path the subroutine documents, not a scripted pass.

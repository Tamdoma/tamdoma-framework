# Brief 1 — test-verify `substrate-coverage` route, subroutine, injector test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/substrate-verify-route-u1` (detached, you own it; commit there)

## 1. Goal

`test-verify` gains a `substrate-coverage` route delivering one new subroutine `verify/substrate-coverage` plus its two shared method libraries, proven by one new injector test (plan D1, D2, D3, D6, D7). The blueprint phase `r0-substrate-verify` already carries `scope: substrate-coverage` but no route, so today it gets the whole default route (render/image/meta/nav checks that cannot verify a substrate).

## 2. Acceptance criteria

1. `test-verify/SKILL.md` frontmatter `routes:` contains `substrate-coverage:` with exactly `- verify/substrate-coverage`.
2. `test-verify/SKILL.md` gains `libraries.required` entries for `../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` and `../_shared/libraries/r0-intel-method/input-distillation.md` (with `purpose:` lines, matching other skills' style), plus `context_loading: { mode: conditional, always: { libraries: [] }, targets: { subroutines: {…} } }` listing every `verify/*` token with `libraries: []` except `verify/substrate-coverage`, which lists the two shared paths above. Adding `libraries.required` without this full map fails `library-target-uncovered` in `.claude/hooks/tests/scan-context-loading.ts`.
3. `.claude/skills/test-verify/subroutines/verify/substrate-coverage.md` exists, frontmatter `name: substrate-coverage`, `parent_skill: test-verify`, `inputs.required: phase_handoff_path`, `inputs.optional: previous_phase_handoff_path`, `outputs:` carrying the standard `repairs` key (`description: "Repairs envelope at dirname(outputs.log_path)/repairs.json. Emit procedure and findings schema: the test-verify SKILL.md Step 4 Repairs epilogue (every route)."`), mirroring `component-coverage.md`'s shape. Body encodes the locked X1 content in the Change list; census coverage, no exact-word checks, no diffusion-curve output.
4. The `## Subroutines` table in `test-verify/SKILL.md` gains a `verify/substrate-coverage` row (keep alphabetical order; key input `phase_handoff_path`; key output `verdict`).
5. One new test in `.claude/hooks/tests/inject-context.test.ts` (add a case to the existing file; reuse its helpers `mkSpecRoot`, `writeBlueprintState`, `writeBlueprintHandoff`, `run`, `sectionTitles`): spec root state `strategy/journey-strategy-audit`; blueprint handoff `phase: 'r0-substrate-verify'`, `skill: 'test-verify'`, no route field; run `['test-verify', handoff]`; assert exit 0, `## Subroutine: verify/substrate-coverage` present, `## Library: ../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md` and `## Library: ../_shared/libraries/r0-intel-method/input-distillation.md` present, and `verify/render-coverage` absent. Section-title checks only.
6. `bun .claude/hooks/tests/scan-context-loading.ts` exits 0 and regenerates `.claude/hooks/tests/context-loading-coverage.md`; commit the regenerated file (test-verify row becomes `conditional`).

## 3. Read-first list

- `.claude/skills/test-verify/SKILL.md` (routes map ~:42-74, subroutine table near end, injector `!` line ~:77)
- `.claude/skills/test-verify/subroutines/verify/component-coverage.md` — frontmatter/outputs shape to mirror
- `.claude/skills/test-audit-journey-strategy/subroutines/r0/synthesize-substrate.md` — producer checklist :46-51, diffusion field names, `SOURCE_CHOICE_MISSING`
- `.claude/skills/test-audit-journey-strategy/SKILL.md:53-83` — `libraries.required` + `context_loading` house style with `../_shared/` paths
- `.claude/hooks/tests/inject-context.test.ts:28-190` — helpers and placement (insert near the other blueprint-phase tests ~:160)
- `.claude/hooks/tests/scan-context-loading.ts` — the rules `libraries.required`+`context_loading` must satisfy
- `/home/ivan/Work/infra/tamdoma/website/.spec/workspaces/strategy/logs/test/test-verify/2026-07-07-r0-substrate-verify.md` — the real July run whose five checks the subroutine encodes (evidence of shape, not text to copy)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files owned (no other paths): `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/substrate-coverage.md` (new), `.claude/hooks/tests/inject-context.test.ts`, `.claude/hooks/tests/context-loading-coverage.md` (regenerated). No dependency on other units.

Subroutine body, locked content (X1): the verifier reads `phase_handoff_path` (the `r0-substrate` producer handoff; the run directory is the directory containing `substrate.md` under the strategy run path — state this derivation), the substrate `substrate.md`, the five upstream parts `intake.md`, `harvest.md`, `recon.md`, `sweep.md`, `keywords.md`, and `source-choice.json` at the run path, plus the two injected libraries for the slot list and ontology. Checks:

- A. Slot coverage: all 16 input-distillation slots (geography, culture, psychology, jtbd, brand-job, tone, brand-OCEAN, audience-OCEAN, archetype, category-codes, whitespace, awareness, demand, channel-presence, trust-ledger, values) populated or explicitly gap-labeled; psychology ordered old→limbic→new.
- B. Provenance: every quoted claim located in its cited upstream part — census, not a sample.
- C. Measured-data integrity: every figure copied from upstream (esp. `keywords.md`) matches the source value, arithmetic rechecked.
- D. Labeling discipline: VOC vs inference labels preserved; measured vs analyst read preserved; no fabricated OCEAN scores (`not scorable` honored); secondhand stats stay labeled.
- E. Fork-seed consumption: fork seeds from `keywords.md`/`sweep.md` appear in the substrate body and its 7R feed.
- F. Source gate: `source-choice.json` exists (missing = FAIL, matching producer `SOURCE_CHOICE_MISSING`), and upstream `kind`/`source`/`date` provenance plus the `## Capabilities` record are carried into the substrate unchanged.
- G. Six diffusion fields `diffusion_category_stage`, `diffusion_offer_stage`, `diffusion_bridge_mechanism`, `diffusion_locale_segment_sequence`, `diffusion_evidence_basis`, `diffusion_honesty_label` present and labeled directional unless measured adoption data exists.

Explicit: coverage is every quoted claim and figure (census), never a sample; no exact-word/string-equality checks; the measured `diffusion-curve.md` part is out of scope (absence is not a failure). End with `coverage_basis: scope=census; surface=<slots, quoted claims, figures, fork seeds, source-choice, Capabilities, diffusion fields across substrate + five upstream parts>; renditions=substrate.md` per the test-verify SKILL.md verdict contract.

Injector test shape (adapt to helpers' actual signatures):

```ts
test('r0-substrate-verify resolves the substrate-coverage route', () => {
  const root = mkSpecRoot('substrate');
  writeBlueprintState(root, 'strategy/journey-strategy-audit');
  const handoff = writeBlueprintHandoff(root, {
    blueprint: 'strategy/journey-strategy-audit',
    phase: 'r0-substrate-verify',
    skill: 'test-verify',
  });
  const r = run(['test-verify', handoff], { specRoot: root });
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const titles = sectionTitles(r.stdout);
  expect(titles.includes('## Subroutine: verify/substrate-coverage'), 'missing substrate-coverage subroutine').toBeTruthy();
  expect(titles.includes('## Library: ../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md'), 'missing substrate ontology library').toBeTruthy();
  expect(titles.includes('## Library: ../_shared/libraries/r0-intel-method/input-distillation.md'), 'missing input-distillation library').toBeTruthy();
  expect(!titles.includes('## Subroutine: verify/render-coverage'), 'default route leaked into substrate-coverage').toBeTruthy();
});
```

## 5. Do-not, reasons and exceptions

- Do not edit `inject-context.ts`, `handoff-route.ts`, `phase-actor.ts`, validators, or schemas — route resolution is already wired; this unit only declares the route. Reason: sibling leaf `route-required` owns those files; exception is a revised brief from A.
- Do not edit `journey-strategy-audit.md` or `test-audit-journey-strategy/SKILL.md` — owned by unit 2; exception: revised brief.
- Do not add fixture scripts, spec-contract checks, or `verify-spec-contracts.ts` entries — not requested; the subroutine is model instructions judged at review (design: "no exact-word checks").
- Do not write a handoff route override in the test — the point is the blueprint phase record's `route:` resolving. That blueprint field is unit 2's file, so your new test is expected to fail in your worktree until A cherry-picks unit 2; write it exactly as specced and record its red-until-merged status in Known limitations. Do not weaken it to `handoff.route` to make it pass locally — that would test the override, not the phase binding.
- Mismatch return: if any fact above conflicts with the live file (e.g., helper signatures, routes layout), return a mismatch with the conflicting requirement, the actual code, and the smallest correction — do not improvise scope.

## 6. Ordered steps

1. Read `test-verify/SKILL.md` fully; add `substrate-coverage` route entry (alphabetical under `routes:`), `libraries.required`, `context_loading` (all 15 `verify/*` tokens; only `verify/substrate-coverage` non-empty), and the subroutine-table row. [AC1, AC2, AC4]
2. Write `subroutines/verify/substrate-coverage.md` per the X1 change list. [AC3]
3. Add the injector test; run `bun test ./.claude/hooks/tests/inject-context.test.ts`. Existing tests must stay green; the new test is expected red until the blueprint `route:` lands (see Do-not). [AC5]
4. Run `bun .claude/hooks/tests/scan-context-loading.ts`; it must exit 0; commit the regenerated `context-loading-coverage.md`. [AC6]
5. Run the Commands section; fix failures inside owned paths only.
6. Commit(s) on top of HEAD in your worktree. The commit changing `.claude/hooks/tests/inject-context.test.ts` and `.claude/hooks/tests/context-loading-coverage.md` ends with trailers: `Test-Change: .claude/hooks/tests/inject-context.test.ts added r0-substrate-verify route-resolution case; no existing expectation changed` and `Test-Change: .claude/hooks/tests/context-loading-coverage.md regenerated by scan-context-loading for the new test-verify conditional mapping` (both paths match the `tests/` segment rule).

Advisory size: 4 files, under 30 turns.

## 7. Commands

```bash
AKROGON_BASE=debdc6494c03d745c040ae63c22228400b524bb5 bash -c 'bun run hooks:parity && bun run contracts:verify'
```

(run from the worktree root)

## 8. Done-when, evidence and report

Done when AC1–AC6 hold, existing inject-context tests and the Commands step pass, and the new injector test's result is honestly reported (red-until-unit-2-lands is expected per section 5). Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

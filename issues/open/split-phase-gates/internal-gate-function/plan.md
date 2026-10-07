# Plan: internal-gate-function (synthesis, slot A, debate off)

Direct synthesis from brief + locked design (`debate: "no"`, no positions or rebuttals exist).
Brief vs design: no conflict found.

Credentials: none. The design names no env variable; the live runs ride `launchSkillSession` on the Claude subscription. `akrogon status` shows no `Missing:` lines.

## Read-first

- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (:50-65 gate text to change)
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (check 8 at :69 to change)
- `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (full file; strict-form semantics to split)
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (CUSTOM structured-entry contract + `COMPOSITION_IGNORED`; the code behind check 8)
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` (`validateRequiredSectionFields`, `validateSectionContentPurity`)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (:708-732 render-coverage report consumer; blocking order)
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (:771-778 duplicated fidelity checklist; :831-836 old pre-page table without check 8; :1291 completion contract row)
- `.claude/skills/dev-build-astro/scripts/verify-section-required-fields-fixtures.js` + `.claude/skills/dev-build-astro/test/section-required-fields/*/fixture.json` (materialize-spawn-assert pattern)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `SkillLaunch`, `checkChildTier`), `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`, `DirtyWorktreeError`, `ConsumerTrustError`)
- `.claude/workflow/scripts/check-context-acceptance.ts` (:652-717 `--record` recorder pattern), `.claude/hooks/tests/context-delivery-recordings.test.ts` (replay-test pattern, `meta.json` shape, `recordings.json` index)
- `.claude/workflow/scripts/run-lookup-tools-proof.ts` (live driver precedent: consumer rebuild, launch, evidence dir)
- `learnings/LESSONS.md`; applied: leaf artifacts go to the authoritative checkout `issues/` tree (2026-09-13); surgical checksum update for new hooks test files (2026-09-26); no hardcoded foreign leaf paths in scripts (2026-09-23); `bun test` needs `./` prefix and `--isolate` is the authoritative signal (2026-09-13, 2026-09-26); grep changed claims across sibling docs (2026-09-26: `whole-skill-default.md` carries a second copy of the fidelity checklist); leaf worktree needs `bun install` before dependency-importing checks (2026-10-05).

## Concrete scenario

Mockup declares `data-section="hero"` with `class="flex items-center py-8"` and `id="home-hero"`. The built `Hero.astro` emits `class="items-center flex py-8"`, attributes reordered, content and `data-section` intact. Old behavior: HALT on exact class string. New behavior: `verify-mockup-fidelity.js --strict` exit 0, one `[FINDING]` line for the class order, the agent's report lists it as a review finding, build proceeds. A second component missing `data-section="footer"` still blocks with `Missing component for mockup data-section="footer"`.

A CUSTOM composition declares sections `hero` and `services`. The data file `src/data/pages/home.json` carries `sections.hero` and `sections.services` entries holding real content fields (`items`, `heading`, `body`) but no `sectionId`, `parseStatus`, `component`, or `blocks[]`. Old behavior: `COMPOSITION_IGNORED` violation. New behavior: `verify-composition-coverage.js` exit 0 with one warning per missing marker field. Deleting `sections.services` blocks with `content_source "services" → expected key "services" not found in data file`.

## Decisions

- D1: Function/form split for `verify-mockup-fidelity.js`. Blocking (exit 1) stays for: missing component for a mockup `data-section` key, `id` mismatch (anchor binding), tag mismatch, dynamic `data-section`, multiple markers per component, duplicate keys, unparsed inputs. Findings (`[FINDING]` section, exit unchanged at 0): class-string equality (multiset compare after `stripSectionPadding`, so token order is normalized), extra components absent from the mockup, and library authority tag/class diffs. Header comment updated: `0 = pass (findings may exist)`. The script never compares inner content or attribute order; those are prompt-level agent judgment.
- D2: `fidelity-gate.md` :54-60 rewritten. Blocking: mockup section absent from components, a section's content missing or bound differently, interactive/data binding missing. Findings: class string order, attribute order, element order, tag shape, paraphrase that preserves meaning. Line :60 becomes "blocking failures name the component and the missing section, content or binding; form differences are recorded as review findings in the fidelity_report output and do not HALT." The `:62` automated command stays `--strict`.
- D3: `pre-page-gate.md` check 8 (:69) rewritten. Functional check: for each composition-driven page, every composition-declared section has a data entry carrying content; blocking failure names the page and missing section. Marker fields (`sectionId`, `parseStatus`, `component`, `blocks[]`) absent are recorded as review findings, not HALT. Report line becomes "N sections present per page, M marker findings." The composition's declared sections are read through the composition JSON, same source `verify-composition-coverage.js` reads.
- D4: `verify-composition-coverage.js` CUSTOM lane: the `COMPOSITION_IGNORED` zero-structured HALT is deleted (its function is already carried by the expected-key presence check). Missing `sectionId`, missing `parseStatus`, `parseStatus !== 'structured'`, missing `component`, and missing `blocks[]` on CUSTOM entries become warnings; `component` *mismatch* against the composition stays a violation (wrong binding is functional). Template lane is unchanged (already warnings). `perPageDiagnostics` telemetry stays.
- D5: `whole-skill-default.md` :771-778 gets the same form/function split (it is a second copy of the fidelity checklist, per the 2026-09-26 sibling-claim lesson) and the :1291 `component_fidelity` row is restated as "fidelity check passes with form differences recorded as findings." Its pre-page table has no check 8, so nothing is added there.
- D6: Fixtures. New fixture root `.claude/skills/dev-build-astro/test/internal-gate-function/` with `fixture.json` descriptors per leaf convention. Composition fixtures (replayed through `verify-composition-coverage.js`): `pass-custom-sections-no-markers` (criterion 3 surface), `fail-custom-missing-declared-section` (criterion 4), `warn-custom-marker-fields-absent` (marker demotion). Fidelity fixtures (replayed through `verify-mockup-fidelity.js --strict`): `pass-class-order-finding`, `pass-attribute-order-finding`, `fail-missing-section`, `fail-id-mismatch`. Fixture materialization lives inside the selftest file, same `mkdtempSync` shape as the sibling runners.
- D7: Replay test `.claude/hooks/tests/internal-gate-function.test.ts`, picked up by `bun run hooks:selftest`. Three lanes: (a) every static fixture dir under `test/internal-gate-function/` materialized to `mkdtempSync` and run through the real verifier via `spawnSync(process.execPath, ...)`, asserting exit status and one required output substring per fixture; (b) every committed recording under `.claude/hooks/tests/fixtures/internal-gate-function/recordings/` replayed through the real verifier on the recorded project, asserting the recorded non-blocking verdict (exit 0) and at least one finding/warning line; (c) drift check: `meta.json` carries `gate_text_sha256` of the gate file the recording ran under and `source_revision`; the test fails when either gate file's live hash differs. Empty or missing recordings index fails (context-delivery precedent). Pure replay: no spawn of `claude`, no network.
- D8: Live recorder `.claude/workflow/scripts/run-internal-gate-function-proof.ts`. Rebuilds the trusted consumer via `createAcceptanceConsumer` (trust check unchanged), seeds fixture inputs under `.temp/internal-gate-function-proof/<run-id>/`, and launches two sessions via `launchSkillSession` with `skipPermissions: false`, cwd `CONSUMER_ROOT`, model `claude-sonnet-5-5` at `effort: 'high'`:
  - Run F (component-build route): one `Skill(dev-build-astro, handoff)` whose inputs carry a two-section mockup that differs from canonical component output only in class-token and attribute order. Records the produced component tree, mockup, gate report text, session id, source revision, model, date, capture command.
  - Run P (page-assembly-prep route): one `Skill(dev-build-astro, handoff)` whose staged project data carries every composition-declared section but no marker fields. Same capture set.
  The driver writes recordings under the hooks fixtures dir on `--record` only when both runs produced the non-blocking verdict; it exits nonzero on any launch failure or HALT evidence, never worked around. No env var or secret is consumed.
- D9: Recordings live at `.claude/hooks/tests/fixtures/internal-gate-function/recordings/<run>/` with `meta.json` (`capture_command`, `claude_version`, `captured_at`, `model`, `effort`, `source_revision`, `gate_text_sha256`, `expected_verdict: "non-blocking"`, `recording_kind: "fidelity" | "pre-page"`), the recorded project tree (component + mockup, or data files + composition maps), and `gate_report.txt`. `recordings.json` indexes them. A gate-text change requires re-record.
- D10: `.claude/hooks/checksums.json` gains the new test file entry via surgical `generateChecksum` update (2026-09-26 lesson), not full regen. No `package.json` script is added; the leaf's own checks (`parity`, `contracts`, `selftest`) cover every artifact.

## Needed interfaces

No new public interfaces. Recording `meta.json` shape (D9) is the contract between recorder and replay test. Verifier output sections stay `[WARN]` / `[FAIL]` / `[PASS]` with a new `[FINDING]` section in `verify-mockup-fidelity.js`; exit codes unchanged (0 pass, 1 blocking mismatch, usage errors exit 1/2 as today).

## Acceptance criteria (before tests are derived)

- C1: reordering a class string or attribute order in a fixture component yields exit 0 plus a `[FINDING]` line naming the section key (criteria 1).
- C2: removing a component for a mockup `data-section` yields exit 1 naming the key; removing the `id` match yields exit 1 (criterion 2).
- C3: a CUSTOM data file with all declared sections present and no marker fields yields `verify-composition-coverage.js` exit 0 with marker warnings (criterion 3).
- C4: deleting one declared section's data entry yields exit 1 naming page and section (criterion 4).
- C5: two real `claude -p` runs at the pinned model/effort each finish their gate with a non-blocking finding; recordings replay to the same verdict in `bun run hooks:selftest` (criterion 5).
- C6: `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` pass on the leaf worktree after `bun install`.

## Ordered checklist (waves)

### Wave 1

- U1 (fidelity prompt + script): `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js`, `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (:771-778, :1291 only). No shared test resource; no dependencies.
- U2 (pre-page prompt + script + fixture descriptors): `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (CUSTOM lane only), `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (check 8 only), `.claude/skills/dev-build-astro/test/internal-gate-function/**` (all static fixture descriptors, fidelity + composition). No shared test resource; no dependencies.

U1 and U2 have disjoint owned paths and no dependency; they share wave 1.

### Wave 2

- U3 (live recorder): `.claude/workflow/scripts/run-internal-gate-function-proof.ts`. Depends on U1 and U2: recordings must capture the changed gate text (`gate_text_sha256` pins it). Shared test resource: the trusted consumer `CONSUMER_ROOT` (mutex-locked by `createAcceptanceConsumer`) and the Claude subscription for two real `claude -p` sessions.
- U4 (replay test + recordings): `.claude/hooks/tests/internal-gate-function.test.ts`, `.claude/hooks/tests/fixtures/internal-gate-function/**`, `.claude/hooks/checksums.json` (surgical entry). Depends on U1, U2 (verifiers under replay) and U3 (recordings exist). Same consumer lock applies to `--record` runs it drives.

U3 must land before U4's replay lane can pass with committed recordings; they share wave 2 only if U3's recording run completes within the wave. To keep the dependency honest: U3 lands, then U4 lands and runs `--record` once before asserting replay. If wave limits require, split U3 (wave 2) / U4 (wave 3).

Restart boundary for the slow run: consumer build → Run F → Run P → `--record` export are the resumable stages; each stage checks for its committed output artifact before rerunning.

## Done-criterion → proof mapping

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 form-only component passes + finding | `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts` (fixtures `pass-class-order-finding`, `pass-attribute-order-finding`) | blocking form check surviving in script or prompt | seconds | verifier or gate text changed |
| 2 missing section/content/binding fails named | same file (`fail-missing-section`, `fail-id-mismatch`) | demotion gone too far (real loss no longer blocks, or unnamed) | seconds | verifier changed |
| 3 declared sections present without markers passes + finding | same file (`pass-custom-sections-no-markers`, `warn-custom-marker-fields-absent`) | marker contract still blocking in CUSTOM lane | seconds | composition verifier or check-8 text changed |
| 4 missing declared section fails named | same file (`fail-custom-missing-declared-section`) | presence check weakened | seconds | composition verifier changed |
| 5 two real runs recorded and replayed | `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` once at final HEAD, then `bun run hooks:selftest` | prompt text not actually followed; replay verdict drift; gate-text drift after recording | hours (live runs); seconds (replay) | gate text hash drift (`gate_text_sha256` mismatch), consumer rebuild |
| repo checks | `bun run hooks:parity && bun run contracts:verify` | contract/hook parity regressions | minutes | any change |

No `merge_checks` additions; merge keeps the configured `verify: bun run framework:verify`.

## Affected docs

Agent docs: `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` (gate text), `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` (check 8), `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (fidelity checklist copy + completion row), `.claude/skills/dev-build-astro/SKILL.md` (one-line description touch-ups only if the gate wording there quotes the old halt semantics — implementer greps "HALT", "fidelity" in SKILL.md and edits only stale lines). Human docs: none (grep `docs/` for fidelity-gate/pre-page/check 8 confirms no coverage; if a hit appears, one line edit each).

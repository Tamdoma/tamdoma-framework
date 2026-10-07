# Plan: selection-active-set

Synthesized by slot A from the locked design (`design.md`, S1–S6 + correction) and live surfaces. `debate: no` — no positions or rebuttals ran. The design's binding decisions are accepted verbatim; where brief wording and design disagree, design wins (S3 import shape; S5 guard ordering).

## Decisions

- **D1 — Active-set reader (single definition).** One shared module `.claude/skills/_shared/scripts/active-set.ts` exports the mockup active set for a project walk: an ordered list of `{ path, hash, provenance: 'planned'|'operator', missing: boolean }` plus the raw selection record. With no selection it returns every entry of `variants[]` in `_variant-assignments.yaml` order resolved against the mockups deliverable dir, `missing: true` when the planned file is absent and `hash: null`. With a selection it returns only the selected artifact. It never reads a directory census. Every consumer below imports this module; a consumer keeping its own census is a defect.
- **D2 — Selection record fields.** Workspace runtime `state.md` frontmatter gains `selected_artifact_path`, `selected_artifact_hash`, `selection_log[]` of `{words, date, source}` (one writer). Schema declarations in `.claude/schemas/state-workspace.schema.yaml`, seeds in `.claude/workflow/templates/workspace-state-template.md`. Blueprint re-entry clears them by adding `['selected_artifact_path','null']`, `['selected_artifact_hash','null']`, `['selection_log','[]']` to `managedFields` in `hook-state-checkpoint.ts:761-777`, same mechanism as the extension fields.
- **D3 — One writer, two gates.** `.claude/workflow/scripts/select-mockup.ts` is the only writer of the D2 fields (uses `withProgression` upserts like `enter-blueprint.ts`). Guard `.claude/hooks/validation/validate-selection-fields.ts` refuses Write/Edit that changes those keys on `orchestrator/state.md` for every caller, modeled on `validate-progression-tuple.ts:87-90`, wired in `preWriteValidation` (`index.ts:140-157`) **before** `validateOrchestratorWork` — `isOrchestratorOwnedPath` allows `orchestrator/state.md` outright, so the guard must run first. Bash writes stay outside the Write/Edit guard exactly as the progression tuple is (trusted-runner `.claude/` scripts are the sanctioned Bash writers).
- **D4 — Forked-caller refusal.** A forked caller invoking `select-mockup.ts` is refused at the Bash pretool gate: `pretool-bash-astro-init.ts` blocks a Bash command resolving to `select-mockup.ts` when `stdinResult.data.agentId` is non-empty (the same parsed field `hook-logger.ts:152-155` supplies). Proven end-to-end through `bun run hooks:selftest` with a hook-level invocation fixture, satisfying "the script refuses a forked caller (agent_id present)".
- **D5 — Import of an outside-path design.** `select-mockup.ts import <path>` copies the HTML plus its full local dependency closure — `src|href|poster|action`, `srcset` (per-candidate URL with `?`/`#` kept), `url()` in HTML and in copied CSS, and static `import`/`src` in copied `.js`/`.mjs` — resolving relative refs against the source dir and root-absolute refs against the stated source root, into a staging dir under the mockups dir, then atomically renames the complete snapshot into place (mkdtemp+rename, the `stage-publish-set.ts:116-127` pattern). One unresolved required local file aborts the import, removes the staging dir, and leaves the previous selection and assets byte-identical. The snapshot directory then flows through the normal admission branch.
- **D6 — Operator-artifact admission.** `select-mockup.ts admit <path> --words "<verbatim>"` for a design already under the mockups directory: verifies the artifact and its local dependency set, computes hashes, writes `selected_artifact_path`/`selected_artifact_hash` and one `selection_log` row (`{words, date, source: 'operator'}`), and is accepted as a refine source. No `skill_dispatches`/`slot_dispatches` entry is written — provenance `operator` discharges the generation inventory.
- **D7 — Free count (S1).** Default stays 3. `verify-variant-plan.ts` drops `expected 3` halts for `variants[]`/`units[]` and instead requires count >= 1 with variants/units cardinality agreement; `check-review-summary.ts` drops `list.length !== 3` in favor of requiring >= 1 and the active-set cardinality; `pairing.ts:20` accepts `/^variant-\d+-.*\.html$/` so `variant-100` resolves (three-digit names); subroutine docs state N. `variant-*-*.html` glob patterns in `skill-dependencies.yaml` stay — they bound resolver *candidates* only.
- **D8 — Single-candidate distinctness (S2/P2).** `check-review-summary.ts` accepts `p2: 'not_applicable'` and requires it exactly when the active set holds one artifact; `accepted` requires `p1: pass` and (`distinct` or `not_applicable`). The review subroutine records `not_applicable` for a one-artifact set and skips the cross-variant comparison.
- **D9 — Consumer switch.** Review (`review-variants.mjs`), content pairing (`coverage-core.ts`/`pairing.ts`), finalize (`variant-assembler.md` contract), repairs (review findings emit only active-set units), publication (`generate-gallery.ts`, `stage-publish-set.ts`, `check-review-evidence.ts` round 1), and refine input resolution (`handoff-resolver.ts` `resolveChosenVariant`) each take the D1 active set. With a selection, gallery and staged set contain only the selected artifact; `resolveChosenVariant` resolves `selected_artifact_path` before glob candidates.
- **D10 — Evidence freshness (S4).** Reuse the existing evidence set: summary `files[]` (HTML plus local assets via `localFiles`/`localAssetRefs`). `check-review-evidence.ts` gains a re-hash of the selected artifact's live bytes plus its local assets against `selected_artifact_hash` and summary `files[]`; a change voids the evidence (`REVIEW_EVIDENCE_STALE`) and the next admission requires a fresh review. Loop-round (`final.html`) behavior and the refine-round review exemption are unchanged.
- **D11 — No vacuous operator review.** A single-artifact review whose plan carries no `section_ids` and no `hard_requirements` fails in `review-variants.mjs` (`PLAN_REQUIREMENTS_MISSING`), so an operator artifact never passes a requirement-free review.
- **D12 — No-selection path (S6).** The reader's full-plan mode already judges every planned variant; the `lens-client-review` route repair is owned by `lens-review-hub-publish` and stays untouched here.

## Read-first

- `.claude/hooks/validation/validate-progression-tuple.ts` — diff-and-block guard pattern to mirror.
- `.claude/hooks/index.ts` (`preWriteValidation`, lines 140–230) — validator ordering and caller plumbing.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `isOrchestratorOwnedPath` allowance the guard must precede.
- `.claude/hooks/infrastructure/hook-logger.ts:152-155` — `agent_id` on hook stdin.
- `.claude/hooks/pretool/pretool-bash-astro-init.ts:130-165` — where `agentId` meets the Bash command.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `withProgression`, `upsertProgressionField`, `managedFields` (~761-777).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` — `localFiles()` (HTML/local-asset hashing, lines ~75-97) and `planFields()`.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `localAssetRefs` and mkdtemp+rename staging.
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — evidence-set comparison to extend.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{pairing.ts,coverage-core.ts,types.ts}` — pairing census to replace.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — library contract doc.
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` — every hardcoded "3" (Steps 8-13) and the `_variant-assignments.yaml` schema the reader parses.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — consumer contract for review/repairs.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` — glob census at Step ~83.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — `resolveChosenVariant` (~385-466).
- `.claude/workflow/skill-dependencies.yaml` — `chosen_variant_path` glob.
- `.claude/workspaces/website/blueprints/local-business-website.md` — checkpoint contract lines ~776-880 (selection relay, refine input).
- `.claude/schemas/state-workspace.schema.yaml`, `.claude/workflow/templates/workspace-state-template.md` — field declarations/seeds.
- `learnings/LESSONS.md` — relevant: leaf artifacts go to the registered checkout's `issues/` tree, never the worktree (`2026-09-13-leaf-artifacts-authoritative-checkout.md`); checksums regeneration must be the last write to the hook tree (`2026-09-13`); gate inserted before an existing gate pushes its results entry only on block (`2026-09-26`); `.mjs` importing `.ts` precedent exists (`design-bootstrap-image-slots/scripts/load-model.mjs`).

## Interfaces

```ts
// .claude/skills/_shared/scripts/active-set.ts
export type ActiveProvenance = 'planned' | 'operator';
export interface ActiveArtifact {
  path: string;              // repo-relative artifact path
  hash: string | null;       // sha256 of HTML bytes; null when missing
  provenance: ActiveProvenance;
  missing: boolean;
}
export interface SelectionRecord {
  selected_artifact_path: string;
  selected_artifact_hash: string;
  selection_log: Array<{ words: string; date: string; source: string }>;
}
export interface ActiveSetResult { selection: SelectionRecord | null; artifacts: ActiveArtifact[]; }
export function readActiveSet(args: {
  variantsDir: string;        // resolved mockups deliverable dir
  assignmentsPath?: string;   // _variant-assignments.yaml; absent => empty plan
  statePath?: string;         // workspace state.md; absent => no selection
}): ActiveSetResult;
export function selectedArtifactDeps(variantsDir: string, artifactPath: string): Array<{ path: string; sha256: string }>;
// CLI: bun active-set.ts --variants-dir <dir> [--assignments <yaml>] [--state <state.md>] — prints the JSON set.
```

```text
// .claude/workflow/scripts/select-mockup.ts
select-mockup.ts admit <artifact-path> --words "<verbatim>" --source <batch|operator>
select-mockup.ts import <outside-path> --source-root <dir> --words "<verbatim>"
Exit 0 on recorded selection; 1 with SELECT_MOCKUP_* refusal; 2 usage.
```

## Waves

`D` = decision(s) the unit lands. Each unit owns the listed paths. No shared live fixture or external account is needed; all fixtures are hermetic on disk under `.temp` or `test/`.

### Wave 1 (parallel, disjoint owned paths)

- **U1 — Reader + pairing consumers [D1, D7(pairing), D9(pairing/review)]**
  Owns: `.claude/skills/_shared/scripts/active-set.ts`; `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{pairing.ts,coverage-core.ts}` and `INDEX.md`; `verify-fixtures.test.ts` plus `kit/fixtures/` additions (active-set fixture: 3 declared variants, 1 missing output, 1 stray extra `.html`; `variant-100` pairing case; selection-mode pairing case).
  Also owns `review-variants.mjs` consumer switch to the reader (active set drives the review list; per-entry `planFields` unchanged; `.ts` import allowed under bun) — kept inside U1 because both halves must agree on the interface before tests mean anything.
- **U2 — Selection writer + guards [D2, D3, D4]**
  Owns: `.claude/workflow/scripts/select-mockup.ts`; `.claude/hooks/validation/validate-selection-fields.ts`; `.claude/hooks/index.ts` wiring (guard before `validateOrchestratorWork`, results entry pushed on block only); `.claude/hooks/pretool/pretool-bash-astro-init.ts` forked-caller block for `select-mockup.ts`; `.claude/hooks/tests/selection-fields.test.ts` (selftest: Write/Edit refusal for main and forked callers, no-change writes pass, `select-mockup.ts` bash call blocked when `agent_id` present); schema + template field declarations (`.claude/schemas/state-workspace.schema.yaml`, `.claude/workflow/templates/workspace-state-template.md`).
- **U3 — Free count + single-candidate verdicts [D7(counts), D8]**
  Owns: `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` and `test/variant-plan-fixtures/` (add pass fixtures N=1 and N=12; `fail-count-2` stays red only if the rewritten gate still rejects it — reclassify as `pass-count-2` or repurpose as a >=1 rejection fixture); `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts` (>=1 cardinality, `not_applicable` enum, acceptance rule); `variant-plan-runner.test.ts` fixture-name updates.

### Wave 2 (depends on U1 reader interface + U2 writer)

- **U4 — Import + admission internals [D5, D6]**
  Owns: dependency-closure + staging module used by `select-mockup.ts` (new file `.claude/workflow/scripts/lib/mockup-import.ts` or inline module under `select-mockup`'s dir); import/admit fixture cases inside the selection selftest: full closure (nested CSS `url()`, module `import`, root-absolute refs, `?`/`#` preserved), missing-local-file abort leaving prior selection and assets byte-identical, operator admission recording `provenance: 'operator'` with no dispatch record.
  Prerequisite: U2 (writer exists to point at the snapshot).
- **U5 — Review consumers + evidence freshness [D8(review doc), D9(review/finalize/repairs), D10, D11]**
  Owns: `rendered-variant-review.md` (active-set iteration, `not_applicable` for single set, repairs emit only active-set units, no-vacuous-review rule); `variant-assembler.md` (reader over glob); `check-review-evidence.ts` (selected-artifact freshness re-hash including local assets); `review-variants.mjs` `PLAN_REQUIREMENTS_MISSING` check; check-review-summary single-candidate fixture coverage.
  Prerequisite: U1 (reader), U3 (summary rule).
- **U6 — Publication + refine resolution [D9(publish/refine)]**
  Owns: `generate-gallery.ts` and `stage-publish-set.ts` (selection-aware round-1 sets; `intendedHtmlFiles` returns `[selected]` when selected); `handoff-resolver.ts` `resolveChosenVariant` selection-first resolution + `skill-dependencies.yaml` note; connector fixture tests `verify-connector-fixtures.ts` additions; `handoff-resolver.test.ts` selection-priority cases.
  Prerequisite: U1 (reader).

### Wave 3 (depends on all above)

- **U7 — Re-entry clearing + orchestrator/blueprint docs + checksums [D2(re-entry), docs, D12 doc]**
  Owns: `hook-state-checkpoint.ts` `managedFields` additions; orchestrator docs (`state-and-modes.md`, `startup.md`, `compact-boundary-resume.md` selection-field recovery lines if they enumerate fields, `kit/input-verification-prompts.md`, `domain-routing.md` "three" wording); `local-business-website.md` Phase 4b checkpoint contract (operator states the pick in plain words → orchestrator runs `select-mockup.ts`; `chosen_variant_path` resolution via selection record; `chosen` not written to summary.json); `design-create-mockup/SKILL.md`, `kit/{contracts.md,quickref.md,orchestration.md}` count wording; `dev-lens-connector/SKILL.md`/`publish.md` staged-set wording; `.claude/hooks/checksums.json` regeneration (last write); `package.json` `test:selection-active-set` target if a dedicated fixture script exists outside `bun test` paths.
  Prerequisite: U2, U4, U5, U6 (field names and script semantics finalized; checksums regen must follow the last hook-tree edit per lesson).

## Doc surface (every affected doc, one line)

- `design-create-mockup/subroutines/prep/variant-planner.md` — Steps 8-13 and all "exactly 3"/`total_variants: 3` wording → N ≥ 1, default 3.
- `design-create-mockup/SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/orchestration.md` — count and selection wording.
- `design-create-mockup/subroutines/finalize/variant-assembler.md` — glob census → reader; assignment-driven validation.
- `design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` — `chosen_variant_path` fed by the selection record; no `chosen` writes to summary.json.
- `test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` — active-set iteration, `not_applicable`, repairs restricted to the set, single-artifact non-vacuous rule.
- `test-audit-design-impeccable/SKILL.md`, `kit/quickref.md` — "3 homepage variants" and P2 wording.
- `_shared/libraries/mockup-paragraph-coverage/INDEX.md` — pairing contract now reads the active set, not the directory.
- `dev-lens-connector/subroutines/connectors/publish.md`, `SKILL.md` — staged set = active set; evidence freshness names selection hash.
- `workflow/orchestrator/state-and-modes.md`, `startup.md`, `compact-boundary-resume.md`, `kit/input-verification-prompts.md`, `domain-routing.md` — selection-field recovery and plain-words pick instruction.
- `workflow/templates/workspace-state-template.md`, `schemas/state-workspace.schema.yaml` — new field declarations.
- `workspaces/website/blueprints/local-business-website.md` — Phase 4b/4b-r checkpoint contract (plain-words pick, script write, selection-fed refine).
- `hooks/README.md`/`AREA.md` — only if they enumerate validators; check during implementation.

## Acceptance criteria → proof map

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (N=1, N=12 plan/build/pair/finalize; `variant-100` pairing) | `bun run test:variant-plan` (new pass fixtures) + `bun test ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (`variant-100` declared active-set fixture) | Fixed-3 halts; two-digit regex rejects `variant-100` at HEAD (record the `PAIRING_UNMATCHED_FILE` pre-fix output as the failing baseline) | seconds | any change to plan gate, pairing, or reader |
| 2 (active set semantics: missing outputs, stray file excluded, consumers agree) | Same fixture test: 3 declared / 1 missing / 1 stray — reader returns declared set with `missing` flag; review/pairing/finalize/publish inputs equal the reader's list; with a recorded selection each returns only it | Consumers diverging from the single definition; stray HTML leaking into sets | seconds | reader or any consumer change |
| 3 (single-candidate `not_applicable`) | `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test` | Fabricated `distinct` on one artifact; `accepted` misuse | seconds | summary schema change |
| 4 (writer exclusivity, fork refusal) | `bun run hooks:selftest` (`selection-fields.test.ts` hook-level Write/Edit + Bash-pretool cases) | Selection fields mutable by Write/Edit; forked script call succeeding | seconds | guard, pretool, or script change |
| 5 (operator-made under mockups: admission, provenance, non-vacuous review) | Selection selftest cases + `review-variants.mjs` unit case on a fixture with empty plan fields (`PLAN_REQUIREMENTS_MISSING`) and with real requirements | Fake dispatch records; vacuous pass; missing provenance/hash | minutes | import/admit or review change |
| 6 (outside import: full closure, `?`/`#` kept, isolated, failure atomicity) | Selection selftest import cases (nested CSS `url()`, module imports, root-absolute, missing file leaves bytes identical) | Half-imported design; stale selection pointing at broken bytes | seconds | closure/staging change |
| 7 (pre-refine tamper voids evidence; round-1 summary freshness; `final.html` + exemption unchanged) | `verify-connector-fixtures.ts` selection-freshness cases + existing round-N tests stay green | Edited selected artifact publishing on stale evidence | seconds | evidence-check change |
| 8 (blueprint re-entry clears fields) | `phase-advance-replays.test.ts` selection-clearing case via `enter-blueprint.ts` CLI | Stale selection surviving a re-entry | seconds | `managedFields` change |

Leaf `checks` used for implementation verification: `bun run hooks:parity && bun run contracts:verify` (`test`), `bun run hooks:selftest` (criterion 4), plus the criterion-bound commands above. No `merge_checks` beyond the brief is added.

## Implementation notes

- 2026-10-07 — Selection CLI shape: `select-mockup.ts` exposes `select` (batch variant or already-admitted operator artifact) and `import` (outside path: staged closure copy, then admit). `admit` is the internal final step, not a third operator command. Refines D5/D6 spelling only.
- 2026-10-07 — Assignment default: `readActiveSet` resolves the declared plan from an explicit `assignmentsPath`, else `<variantsDir>/_variant-assignments.yaml`, else the workspace-derived `context/design/<project>/unit-specs/_variant-assignments.yaml` when `variantsDir` sits under `.spec/workspaces/<ws>/deliverables/design/mockups/<project>/`. Coverage fixtures seed the in-dir form. Refines D1 resolution, not the single-definition rule.
- 2026-10-07 — Missing-output semantics: the reader lists missing planned artifacts with `missing: true`; consumers that must read the file (coverage extraction, rendered review) fail that artifact with a named missing-output failure rather than skipping it. Refines D1/criterion 2.
- 2026-10-07 — Cardinality checks: `check-review-summary.ts` verifies variants array length >= 1 (the summary file itself is the only input the checker sees) and `not_applicable` is allowed only on single-entry summaries; the same limit applies to `verify-variant-plan.ts` N >= 1. Refines D7/D8 checks.

## Open limitations

- Bash redirection/`tee` writes to `orchestrator/state.md` remain outside the Write/Edit field guard — identical to the existing progression-tuple boundary; the guarded surface matches the design verbatim (Write/Edit refusal + trusted script writers).
- `variant-*-*.html` resolver globs in `skill-dependencies.yaml` keep glob semantics; the reader is the authoritative set and the resolver consults the selection record first.
- No-selection Lens route repair and excluded-obligation retirement are sibling leaves' scope (`lens-review-hub-publish`, `excluded-worker-stop`).

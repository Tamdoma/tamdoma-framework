# Implementation report: internal-gate-function

Base: `8f3ec3d53` · Head: `cdaeaf0fc` · Lane branch `internal-gate-function`, 11 commits.

## Changed files and reasons

- `841ec49c8` (worker U1) `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` — class compare now normalizes token order; class mismatch, extras and library-unmatched diffs go to a new `[FINDING]` section (exit 0); missing component, tag mismatch, `id` mismatch, dynamic/multi/duplicate markers stay blocking. `subroutines/phases/fidelity-gate.md` — checklist rewritten to blocking (missing section/content/binding) vs findings (form). `subroutines/phases/whole-skill-default.md` — same split at :771-778 and `component_fidelity` completion row restated.
- `c7c478999` (worker U2) `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — `COMPOSITION_IGNORED` zero-structured violation deleted; CUSTOM marker checks (`sectionId`, `parseStatus`, `sourceRawKey`, `component` presence, `blocks[]`) demoted to unconditional warnings; component-mismatch, expected-key presence, sections-wrapper contract stay violations. `subroutines/phases/pre-page-gate.md` — check 8 rewritten to block on missing declared sections/content, markers as findings. `test/internal-gate-function/{pass-custom-sections-no-markers,fail-custom-missing-declared-section,warn-custom-marker-fields-absent}/fixture.json` — descriptors.
- `d4012d12a` (worker U3) `.claude/workflow/scripts/run-internal-gate-function-proof.ts` — live driver: rebuilds trusted consumer, two `claude -p` `Skill(dev-build-astro)` runs (component-build + page-assembly-prep, `skipPermissions:false`, `claude-sonnet-5-5`/`high`), per-stage resume manifests, `--record` exports recordings. `package.json` — `proof:internal-gate-function` entry.
- `7a88fc89d` (A, in-lane fix) driver handoffs: `component_map` as path input, `batch` added (component-build manifest), `analytics-config.yaml` staged (page-assembly-prep required input). First live run proved the need: both sessions pretool-blocked on `handoff-schema-invalid`.
- `b651da8e6` (A) committed live recordings under `.claude/hooks/tests/fixtures/internal-gate-function/recordings/` (`fidelity`, `pre-page`, index; meta carries `source_revision`, `gate_text_sha256`, `claude_version`, pinned model/effort, replay argv).
- `01b4a0b00` (worker U4) `.claude/hooks/tests/internal-gate-function.test.ts` — three lanes: fixture replay through real verifiers, recording replay asserting non-blocking verdict + marker, gate-text drift check via `gate_text_sha256`. Plus `fidelity-pass-class-order` and `fidelity-fail-missing-section` fixture descriptors; `.claude/hooks/checksums.json` gained 4 surgical entries (test file + three `.ts` files inside recording trees the checksum walk covers).

## check.repair round (after review A fix + review B fix)

- `948cea275`, `367ee3e0c`, `cbe6817fe` (slot B, B F2) resume manifests now bind to the exercised revision; `runStageValid` rejects stale/halted cached runs; recordings export the revision actually run.
- `e42d66181` (slot B, B F4) Phase 7B instructions in `whole-skill-default.md` now require section/content/binding presence and record markup/class differences as findings instead of ordering inlining.
- `c4e7c2aeb` (slot B, A F1) post-build checklists in `post-build-gate.md` and `whole-skill-default.md` count sections present + marker findings and fail on missing declared sections, not on zero structured-entry pages.
- `d31f95d95` (slot A, B F1 + B F3) driver: `ANALYTICS_CONFIG` is a full `analytics-config-v1` file (created/project_slug/mode/api_mode/container sink/ga4/consent `none`+`denied`+`[us]`/tracking/security) and `seedAnalyticsIntegrations()` writes `/.spec/shared/business/integrations/google-analytics.yaml` (`G-IGF00PR00F`) after `canonicalState()` — consent-lifecycle, ga4-direct and apply-config now all pass in the real route. Verdict logic extracted to `runVerdict`: session-log `status` frontmatter gates the run (halted → `halted`, non-success → `failed`) regardless of transcript phrasing; `sessionLogStatus` exported. Mockup staged so hero differs only in attribute order and services only in class order. New fixtures `fidelity-pass-attr-order` (exit 0) and `fidelity-fail-id-mismatch` (exit 1, `id mismatch`). `internal-gate-proof-resume.test.ts` gained halted-log regression tests; `checksums.json` updated surgically.
- `cdaeaf0fc` (slot A) live re-record at `d31f95d95`: run-pre-page session log `status: success` — full route `layouts → consent-lifecycle → gtm (n/a) → ga4-direct → apply-config → pre-page-gate`, gate exit 0 with 8 marker findings; run-fidelity `status: success`, fidelity_report records both an attribute-order finding (hero: `data-section, class, id` vs `data-section, id, class`) and a class-order finding (services), verifier exit 0.

## Commands run (with results)

- `AKROGON_BASE=8f3ec3d53… bun run hooks:parity` → 17 pass / 0 fail (after each pick and at final HEAD).
- `bun run contracts:verify` → `contracts: ok` (two pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`, unrelated).
- `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts ./.claude/hooks/tests/internal-gate-proof-resume.test.ts` → 17 pass / 0 fail / 44 expects at repair head.
- `bun run hooks:selftest` → **2173 pass / 0 fail / 15883 expects across 148 files**, 101s wall.
- U2 sibling regression sweep (in worker): `test:section-required-fields` 18/18, `test:section-content-purity` 11/11, `test:canonical-data-sources` 15/15, `test:n1-content-source` 9/9, `test:image-prop-wiring` 14/14 — no fixture flips needed.
- Live proof re-run at `d31f95d95`: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record` → PASS. run-fidelity `non-blocking`, `session_status: success`, `class order differs for "services"` finding plus agent-logged attribute-order finding, verifier exit 0. run-pre-page `non-blocking`, `session_status: success`, all six route entries in the session log, 8 marker findings, verifier exit 0. Recordings refreshed under `recordings/` with `source_revision d31f95d95`.
- Deliberate-break evidence: `errors.push` substituted for the class-order `findings.push` at `verify-mockup-fidelity.js:256` → `fixture fidelity-pass-class-order replays through its real verifier` fails (`expected "class order differs"`, got `[ERROR]` block) and `recording fidelity replays its recorded non-blocking verdict` fails (expected exit 0, got 1). Reverted; suite back to green.
- `bun run hooks:typecheck` → clean.

## Done-criteria → proof

1. Form-only component passes + finding — fixture `fidelity-pass-class-order` (exit 0, `[FINDING] class order differs`) + live run-fidelity recording (real `claude -p` build, gate recorded finding, no HALT). ✔
2. Missing section/content/binding fails named — `fidelity-fail-missing-section` (exit 1, `Missing component for mockup data-section="services"`); `fail-custom-missing-declared-section` (exit 1, `custom/homepage: content_source "services" → expected key "services" not found`). ✔
3. All declared sections without markers passes + finding — `pass-custom-sections-no-markers` + `warn-custom-marker-fields-absent` (exit 0, marker warnings) + live run-pre-page recording. ✔
4. Missing declared section fails named — same `fail-custom-missing-declared-section` fixture. ✔
5. Two real runs finish non-blocking and replay in the blocking check — both runs at `d31f95d95` end `status: success` in the structured session log (pre-page completed all six route entries including `phases/pre-page-gate`), manifest verdict `non-blocking`, recordings committed, replay lane in `hooks:selftest` green; drift check pins gate text to `gate_text_sha256`. ✔

## Known limitations / unverified criteria

- Fidelity script compares opening-tag markers only (per plan); inner-element order diffs are prompt-level findings, not script output.
- `perPageDiagnostics` still counts `parseStatus: "structured"` entries — marker-free pages report `0 structured` telemetry while passing (intended; telemetry only).
- Driver live path was exercised end-to-end twice (`7a88fc89d` halted-run capture, `d31f95d95` full pass + `--record`); stage resume beyond `consumer-build` is covered by `internal-gate-proof-resume.test.ts`, not crash-tested.
- Attribute-order coverage is agent-level: the verifier compares tag/id/class tokens, so the attribute-order difference exists in the fidelity_report's findings section, not in verifier output.
- Recordings' `source_revision` is now `d31f95d95`; replay keys on gate-file hashes, not revision.

All worker worktrees removed; lane worktree clean.

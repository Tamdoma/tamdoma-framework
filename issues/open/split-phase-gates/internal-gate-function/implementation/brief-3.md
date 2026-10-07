# Brief 3: live proof driver (leaf internal-gate-function, U3)

## 1. Goal

Write `.claude/workflow/scripts/run-internal-gate-function-proof.ts`: the driver that rebuilds the trusted consumer, runs two real `claude -p` sessions exercising the changed gates, and exports committed recordings for the selftest replay. Implements plan.md D8, D9. Owned paths:

- `.claude/workflow/scripts/run-internal-gate-function-proof.ts` (new)
- `package.json` (one script entry `proof:internal-gate-function`: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts`)

Landed first on the lane: fidelity gate changes (`841ec49c8`) and pre-page changes (`c7c478999`) — the consumer archives lane HEAD, so your worktree must start from that HEAD (it does).

Shared test resource: the trusted consumer `CONSUMER_ROOT` and two real `claude -p` sessions. **You must NOT run the driver.** The A seat runs it after your commit lands. Your proof is typecheck + `test_changed` + a `--help` smoke that parses args without launching anything.

## 2. Acceptance criteria

1. CLI: `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts [--out-dir <dir>] [--record]`. Default out-dir `.temp/internal-gate-function-proof/` under the worktree. Unknown `--` flags reject with usage on stderr, exit 2.
2. Consumer: `createAcceptanceConsumer({ env: process.env })` (root default = worktree). On `DirtyWorktreeError` or `ConsumerTrustError` the driver prints the error and exits 1 — never worked around.
3. Run F (fidelity): stage under the consumer a mockup HTML with ≥2 `data-section` sections whose class tokens differ from the component library's canonical markup only in token ORDER (same tokens), plus `_component-library.html` (comp-* ids matching the mockup `data-section` roots per `compIdToRoot` convention) and `_component-map.json` entries with `status: "matched"`, `source: "variant"`, valid `category`, and `consumes_shape` where required. Launch `Skill(dev-build-astro, handoff)` on route `component-build` via `launchSkillSession` with `skipPermissions: false`, `model: 'claude-sonnet-5-5'`, `effort: 'high'`. Inputs wire `mockup_path`, `component_library_path`, `component_map`, `design_system_path` (minimal token file), `output_path` to a fixture project dir (e.g. `website/internal-gate-proof/` under `.spec/workspaces/`). The handoff's `outputs.log_path` is date-prefixed per the 2026-09-19 lesson.
4. Run P (pre-page): stage under the consumer a minimal Astro project (`astro.config.mjs`, `package.json` with dev/build/preview scripts, `src/data/pages/home.json`, `src/components/*.astro`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro`) whose `src/data/pages/home.json` carries `sections: { hero: {...content, no markers...}, services: {...} }` — every declared section present with content, NO `sectionId`/`parseStatus`/`component`/`blocks` fields. Stage `composition_maps_path` with `custom/homepage.json` declaring sections hero + services with `content_source: "hero"` / `"services"`. Launch `Skill(dev-build-astro, handoff)` on route `page-assembly-prep`, same launch settings.
5. After each session, the driver copies evidence from the child transcript path (`dispatch.child_transcript_path`) and the consumer: for F, the produced `src/components/*.astro` tree + mockup + any fidelity_report artifact; for P, the data files + composition maps + gate-report text. It asserts non-blocking outcome: exit of the session completed, transcript contains no `HALT` verdict for the gate, and the recorded project replays to a finding (re-run the real verifier locally as a sanity assertion: `spawnSync` `verify-mockup-fidelity.js --strict` for F expecting exit 0 + `[FINDING]`; `verify-composition-coverage.js` for P expecting exit 0 + warnings). A HALT or a clean zero-finding run fails the recording stage nonzero.
6. `--record` writes `.claude/hooks/tests/fixtures/internal-gate-function/recordings/{fidelity,pre-page}/` each holding `meta.json` (fields: `capture_command` argv array, `claude_version`, `captured_at` ISO UTC, `model`, `effort`, `source_revision` = consumer revision, `gate_text_sha256` sha256 of the gate file bytes (`subroutines/phases/fidelity-gate.md` or `pre-page-gate.md`), `expected_verdict: "non-blocking"`), plus `project/` (recorded inputs: mockup+components, or data+composition-maps), `gate_report.txt`, `child-transcript.jsonl`. Updates `recordings.json` index listing both dirs. Without `--record` nothing writes under `fixtures/`.
7. Restart boundaries: stages consumer-build → run-f → run-p → record; each resumable stage skips when its committed output artifact exists and validates (recording dir with required files, or session evidence dir), so a rerun after a crash continues mid-run.
8. `bun run hooks:typecheck` passes on the new file (it is covered by the hooks tsconfig — verify it compiles clean).

## 3. Read-first list

- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SkillLaunch`, `SessionRecord`, `SkillDispatchRecord`, `checkChildTier`; spawn sets `TAMDOMA_CAPTURE_HOOK_STDIN=1` and captures land at `<consumer>/.temp/hook-capture/`.
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — `createAcceptanceConsumer`, `CONSUMER_ROOT`, `checkConsumerTrust`, error classes.
- `.claude/workflow/scripts/run-lookup-tools-proof.ts` — driver shape to copy: `writeJson`/`writeText` helpers, `runSession` (prompt `'Invoke the Skill tool with skill "<skill>" and args "<handoffRel>". Then stop.'`), `seedSpec`/`seedHookState`/`declareProofPhase` for `.spec` seeds, `HANDOFF_DIR_REL`, handoff JSON shape (`$schema handoff-v1`, `id`, `mode: 'direct'`, `skill`, `route`, `session_run`, `objective`, `inputs`, `verified_inputs`, `outputs`, `user_confirmation: { proceed: true }`).
- `.claude/workflow/scripts/check-context-acceptance.ts` :652-717 — `--record` pattern, `recordings.json` index shape.
- `.claude/hooks/tests/context-delivery-recordings.test.ts` — meta.json validation contract your recordings must satisfy (adapted: this leaf's index lives under `fixtures/internal-gate-function/`).
- `.claude/skills/dev-build-astro/SKILL.md` — route tables: `component-build:` = phases/component-library-analysis → content-rendering-helpers → component-build → islands → fidelity-gate; `page-assembly-prep:` = plugin-dependency-setup → layouts → analytics (consent-lifecycle/gtm/ga4-direct/apply-config) → pre-page-gate → prep/compute-batch-assignments. `phases/fidelity-gate` inputs at :348; `phases/pre-page-gate` inputs at :358; `phases/component-build` inputs at :342.
- `.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md` check-8 row (as changed on your HEAD), `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (what `sections` entries now require), `.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js` (`compIdToRoot`, marker regex on header|section|footer).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

New file exports nothing; it is a CLI entry. Reuse `createAcceptanceConsumer`, `launchSkillSession`, `SkillDispatchRecord` from the libs. Do not re-implement capture parsing.

Key staging details:
- Mockup: `<header data-section="hero" class="items-center flex py-8" id="home-hero">…</header><section data-section="services" class="grid gap-4 py-8" id="services-sec">…</section>` (note token order). Library `_component-library.html` carries `comp-section-hero` / `comp-section-services` markup with the SAME tokens in canonical order (`flex items-center py-8`), so a faithful build yields `class order differs` findings via both mockup↔component and library↔component comparisons, plus the agent's own attribute-order/element-order findings at prompt level.
- `_component-map.json`: `$schema: "component-map-v1"`, components map the two ids, `status: "matched"`, `source: "variant"`, `astroComponent` set, `category: "heroes-banners"` / a valid SECTION_SHAPE_ROLES-compatible category, `consumes_shape` as required by `requiresConsumesShape` (check that function for `comp-section-*` rules — `content`/`variant` source decides).
- Pre-page project data entries: `sections.hero = { heading: "…", body: "…", items: [...] }` style content, no marker keys. Composition `custom/homepage.json` with `sections: [{order:1, component:"comp-hero", content_source:"hero"}, {order:2, component:"comp-services", content_source:"services"}]`.
- `user_confirmation: { proceed: true }` and date-prefixed `outputs.log_path` (`/…/logs/…/YYYY-MM-DD-proof-f.md`) mandatory.
- `.spec` seeds: copy `seedSpec`/`seedHookState` pattern; state `phase` should name a route-appropriate phase (check what `component-build` expects — the direct-mode dispatch may not need workspace state; mirror the lookup-tools minimal seeds and only add phase claims if the run requires).

## 5. Do-not, reasons and exceptions

- Do NOT run the driver, do NOT call `launchSkillSession`, `createAcceptanceConsumer`, or `bun install` inside the consumer for real — the trusted consumer is a shared, mutex-locked resource and live runs belong to A. Your verification is `hooks:typecheck` + arg-parse smoke (`--help` or `--bad-flag` exits 2) only.
- Do not write recordings or the selftest — unit 4 owns `.claude/hooks/tests/internal-gate-function.test.ts` and the fixtures dir is written only by `--record`.
- Do not touch `verification-gates.json`, hook code, or any gate file — siblings own those; already landed.
- Do not hardcode a leaf name in a reusable path: `.temp/internal-gate-function-proof/` and `fixtures/internal-gate-function/` are THIS leaf's own artifacts (sanctioned by plan D8/D9). The `--out-dir` flag stays the overridable default root.
- Do not add dependencies; `bun:ffi` mutex etc. stay inside the consumer lib.
- Do not write under `issues/` or commit anything but the two owned files.
- Reasons restated: live-run ownership is A's; scope boundaries keep parallel units disjoint. Return a mismatch naming the conflict and smallest correction instead of widening scope.

## 6. Ordered steps

1. Read the read-first files; write the driver (AC1-AC7). Keep it under ~500 lines: helpers for jsonl transcript scan (no `HALT` claim), spawnSync sanity re-verify, staging writers, stage manifests, `--record` export.
2. `bun run hooks:typecheck` clean (AC8); arg-parse smoke: `--bogus` → exit 2 usage (AC1).
3. Run section-7 command; commit the two files, message `feat(internal-gate-function): live gate-proof driver and recordings exporter`.

Size: 2 files, under 30 turns (the staging detail dominates; read carefully, write once).

## 7. Commands

```bash
AKROGON_BASE=8f3ec3d53ab524c3430375eff6b5cc972f269eda bun run hooks:parity && bun run contracts:verify
```

Plus `bun run hooks:typecheck` (your file is TS under `.claude/` — confirm it is in the typecheck surface or run `bunx tsc --noEmit` on it if not).

## 8. Done-when, evidence and report

- AC1-AC8 hold; paste typecheck + arg-parse outputs; no live run attempted.
- Commit ID on worktree HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

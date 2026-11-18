# Blind capture consumer (#670, #668 instance)

## Question

1. What does a capture consumer leave out so a live child cannot read what judges it?
   - 1a (recommended) One exclusion list used by both consumer builders: `issues/`, `learnings/`, `.claude/hooks/tests/`, every `*.test.*` file, and the capture-spine recording trees the drivers write; no stale test preload in the consumer's `bunfig.toml`; named couplings staged; per-driver strip lists deleted; `capture-shared.ts:49` path derived from its own root.
   - 1b Narrow: `issues/` and `.claude/hooks/tests/` only. Cost: leaves skill-kit recordings and other test files readable.
   - 1c Input-only tree (allow-list of runtime plus declared inputs). Cost: every skill read becomes a declared input, a far larger change than the proven judge set.

### Carries

Signposts 2a, 3a. Hard limit: no paid calls, so no recapture.

## Findings

- better-than-training · `satellite-replay-consumer.ts` `createReplayConsumer` archives the whole revision; `context-acceptance-consumer.ts` excludes only `issues` (A,B,C,D,E).
- measured (A, 2026-11-18) · `git archive HEAD` holds 55730 files, 38641 of them under `issues/`, `learnings/`, `.claude/hooks/tests/` or named `*.test.*`; with `':(exclude)issues' ':(exclude)learnings' ':(exclude).claude/hooks/tests' ':(exclude,glob)**/*.test.*'` it holds 17072 and none of those.
- record · committed transcripts show children reading judges or prior outputs: backlink-audit-spine `analysis-second`, `analysis-v1-prior`; client-voice-spine `ecommerce/omit-fact/01-prep`; composition-spine `stage-2` (C).
- better-than-training · couplings: `init-preload.ts` preloaded from a skill `test/` dir (A,C); backlink `seedTechPack` runs parent-side (B,C R3); composition-spine stage-6 fixture paths inside the consumer (C); `bunfig.toml` test preload under `hooks/tests/harness` exits 1 with `preload not found` when missing (D, E R4 probe).
- better-than-training · production scripts read `fixtures/` at runtime (`test-verify/scripts/measure-text-contrast.ts`, `design-create-components/scripts/verify-stem-sampling.ts`) (D R1) · rules out a name strip of `fixtures/`.
- better-than-training · `capture-shared.ts:49` absolute path into `issues/chart/client-voice-writing/fixtures/landing`, `ROOT` already computed at `:48` (A,D,E R8).

## Taken

A's pick under full autopilot, not operator words: 1a, narrowed to the judge set. Decided by signpost 2a and 3a (remove the judges at the one builder, delete the per-driver copies), and by recorded children reading judges (C).

Binding decisions:
1. One exclusion list, defined once and used by both `createReplayConsumer` and `createAcceptanceConsumer`, holds what judges or answers a capture: `issues/`, `learnings/`, every `*.test.*` file, `.claude/hooks/tests/fixtures/`, `.claude/workflow/scripts/fixtures/`, `.claude/workflow/scripts/recordings/`, `.claude/workspaces/seo/satellite-network/test/fixture-network/`, the skill-kit capture recordings (`test-audit-backlink-portfolio/kit/fixtures/recordings/`, `test-audit-technical-seo/kit/fixtures/recordings/`), and every entry of today's per-driver lists, including `TRIAL_MACHINERY` and `CAPTURE_MACHINERY` (C). The plan names each path's reason.
2. Kept in the consumer: `.claude/hooks/tests/harness/`, plain scripts under `.claude/hooks/tests/` that skill text or package scripts run, skill `test/` and `fixtures/` trees that production scripts read (D R1, D X6). `bunfig.toml` stays valid because its preload file stays.
3. Couplings staged, not kept: `offlineLedgerInitSpawn` preload, backlink `seedTechPack` run from the framework root, composition-spine stage-6 inputs, `seedFixtureNetwork` from `FRAMEWORK_ROOT`.
4. A builder refuses a destination that already holds files, so a retry cannot leave an excluded judge on disk (B).
5. Per-driver strip lists are deleted once their entries are in the shared list; `run-satellite-cadence-capture.test.ts` follows (C).
6. #668 instance: the landing inputs `capture-shared.ts:49` reads move into `.claude/hooks/tests/fixtures/client-voice-spine/` and resolve from the file's own root; no permanent script names a chart folder (B, E R8).
7. Depends on `client-skill-verify`: after it lands, no skill text tells a session to run a test file the consumer no longer holds (D X7).
8. Contaminated committed recordings are not recaptured (no paid calls); recorded only.

Rejected: 1b (misses kit recordings and other judges); 1c (larger change than the proven judge set). Standing dissent: B (input-only tree).

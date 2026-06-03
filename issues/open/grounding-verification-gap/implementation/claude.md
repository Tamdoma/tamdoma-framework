# Position

The execution risk of this issue is inverted from where it looks. The only real *code* change — WS3's `parseGrounding` extension — is small, isolated, and already covered by a fixture-only `--self-test` lane that `framework:verify` explicitly blesses as verification-safe (`.claude/docs/framework-overview.md:519`). The dominant execution hazard is the prose mirroring: one shared grounding-contract block must land byte-identical across 6 substantive skills × 2 runtimes = 12 files that live outside the repo (`~/.claude/skills/`, `~/.codex/skills/`) and outside git, with no CI, no typecheck, and no commit capturing them. That is the issue's own defect — "looks grounded ≠ is grounded" — reproduced at edit time: a 12-file mirror that *looks* synchronized while silently drifting.

I assert that WS3 is independently testable before any prose changes via `bun issues/.scripts/lifecycle.ts --self-test`, because `parseGrounding` has no consumer that branches on field-set exhaustiveness and the self-test lane is fixture-only (`issues/.scripts/lifecycle.ts:165-177, 640-759`). So the plan should land and prove the verifiable code change first, in isolation — which also front-loads the planning brief's only named contingency trigger (a hidden `parseGrounding` consumer break) so it surfaces while one file is dirty, not after 12 prose files have been touched — then treat the 12-file mirror as a single canonical edit with a mechanical equality gate, not 12 independent edits.

# Recommended Direction

Ordered, dependency-respecting, lowest-net-complexity:

1. **WS3 code — parser + self-test, proven green before anything else.**
   - Add `surfaces?: string[]` to `IssuesGroundingPaths` (`issues/.scripts/lifecycle.ts:58-61`).
   - In `parseGrounding`, add a `surfaces` parse line mirroring the existing `docs` line, widen the absent-field predicate to `index === undefined && docs === undefined && surfaces === undefined`, add a `{ surfaces: [] }` empty-array hard-fail as a one-line parallel to the existing `docs` guard, return `{ index, docs, surfaces }`, and update the throw message to name `surfaces` so it stays accurate (`issues/.scripts/lifecycle.ts:168-176`).
   - Add round-trip assertions to `runSelfTest` in the established inline-YAML style next to the existing grounding assertions (`issues/.scripts/lifecycle.ts:654-658`): `{ surfaces }`-only parses; `{ index, docs, surfaces }` round-trips; `{ surfaces: [] }` `assertThrows` on `…grounding.surfaces`; `grounding: {}` `assertThrows`; keep the existing `none` / docs-only / missing-key assertions green.

2. **WS3 config — populate `issues/config.yaml` with repo-local always-verify surfaces** (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`), excluding home-dir skill paths until a resolution rule exists (Fork B). The self-test is fixture-only, so gate the config edit on a direct parse of the *real* file (`parseIssuesConfig` over `issues/config.yaml`) — every issue skill reads this config every turn (`issues/.scripts/lifecycle.ts:192-201`), so a malformed edit is a total outage, not a local one.

3. **WS6 vocabulary — `.claude/docs/llm-context.md:115`.** Rewrite the "Config-grounded issue skills" line so grounding = the framework files actually read (entry-point docs + the code/markdown followed into) and verification = checking a cited contract against a live surface with a `confirmed`/`diverged` outcome; state that the configured `index`/`docs` are entry points, not the boundary. This defines the terms WS1's footer references, so it lands before WS1. `.claude/docs/framework-overview.md:519` already authorizes reading `config.yaml`/`lifecycle.ts` as durable law and needs no edit.

4. **WS1 + WS5 — one canonical contract block, applied verbatim across all 12 skill files in a single pass.** Author the replacement once: (a) the honest-reporting footer rule with inline `(read)` / `(confirmed)` / `(diverged)` tags and the partial-read form, replacing both the "comma-separated configured framework doc paths" format sentence and the "live code files … must not appear in `Grounding:`" exclusion sentence in each skill's `## Activation And Fallback`; (b) the WS5 three-state completeness rule (`complete` / `partial: <omitted area and reason>` / `not consulted`); (c) the footer-scope clause (framework surfaces only; `issues/` work product excluded; preserve `grounding: none` and the present-but-malformed hard error). Apply byte-identical to `{consult,seed,check,implement,explain,merge}-issue/SKILL.md` under both `~/.claude/skills/` and `~/.codex/skills/`. Folding WS5 into the same pass avoids touching the 12 files twice.

5. **WS2 — import-flow re-verification, consult-issue only (2 files).** Add a numbered step to the Portable Seed Report Import Flow (`~/.claude/skills/consult-issue/SKILL.md:288`) requiring, for each entry in the seed's `## Framework Context Anchors`, re-resolution against live code with confirm/diverge written into the canonical brief's `## Doc/Code Tensions` before `plan.md` is trusted; slot it after the carry-forward step and before finalizing. Mirror verbatim in `~/.codex/skills/consult-issue/SKILL.md`.

6. **Cross-cutting gate — mechanical mirror-equality + final self-test.** Prove the shared contract text is byte-identical across all 12 files (the new sentence present in all 12, the old exclusion sentence present in zero) and re-run `--self-test`. This grep-equality check is the only available verification for the unversioned skill edits.

# Risks

- **Mirror drift (highest).** 12 unversioned files, no CI / typecheck / commit; the fix reproduces its own bug if the mirror desyncs. Mitigation: single canonical block + a required grep-equality count of old/new sentence occurrences across `~/.claude/skills/*/SKILL.md` and `~/.codex/skills/*/SKILL.md`.
- **No durable record of the largest deliverable.** WS1/WS5/WS2 land in home-dir skills git does not track; the repo commit captures only WS3 + WS6 (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `.claude/docs/llm-context.md`). The acceptance criterion "present in both runtimes, differing only by consultant identity" is verifiable only by live grep at done-time, not by history — do not claim the skill edits are "committed."
- **Live-config parse outage.** A malformed `surfaces` addition to `issues/config.yaml` breaks every issue skill, since each parses the config every turn (`issues/.scripts/lifecycle.ts:192-201`). Mitigation: gate the config edit on a direct parse of the real file, not only the fixture self-test.
- **Typecheck scope uncertainty.** Project conventions point `bun run hooks:typecheck` at `.claude/hooks/` and `.claude/workflow/scripts/`; whether it covers `issues/.scripts/` is unconfirmed, and Bun strips types at runtime so a bad `surfaces?` type would not fail `--self-test`. Mitigation: confirm the typecheck scope; if `issues/.scripts/` is excluded, `--self-test` is the runtime gate and the type addition must be reviewed by eye.
- **WS2 self-attestation echo.** The import re-verification is prose the agent self-attests and can become the same "looks done" signal the issue fights. Mitigation: bind its output to a concrete per-anchor `## Doc/Code Tensions` entry (an artifact), not a footer tag.
- **Stale inline footer examples.** Skill sections show example `Grounding:` lines; rewriting the rule without updating them would leave each skill contradicting its own new contract. Mitigation: grep each skill for example footer lines and align them in the same WS1 pass.

# Simpler Alternative

Two complexity reductions, both compatible with the locked decision:

- **Fold WS5 into WS1's single edit pass** (as recommended) rather than a separate completeness-rule pass — one traversal of 12 files instead of two.
- **Sequence all code before all prose.** Completing WS3 fully (parser + config + green self-test) before any prose means the planning brief's named contingency (a hidden `parseGrounding` consumer break → fall back to WS1+WS2-only) is discovered while only `lifecycle.ts` is dirty, making the fallback a one-file revert instead of an unwind across 12.

The brief's scope-level simpler alternative (skill-text-only, defer WS3) stays a true contingency, not a default — the scan found no consumer break, so WS3 ships.

# Checklist

WS3 code:

- [ ] `surfaces?: string[]` added to `IssuesGroundingPaths` (`issues/.scripts/lifecycle.ts:58-61`).
- [ ] `parseGrounding`: `surfaces` parse line mirrors `docs`; predicate widened to include `surfaces === undefined`; `{ surfaces: [] }` hard-fail parallel to the `docs` guard; returns `{ index, docs, surfaces }`; throw message names `surfaces` (`issues/.scripts/lifecycle.ts:168-176`).
- [ ] `index: ""` soft spot left unfixed (out of scope; the `surfaces` guard mirrors the `docs` array guard only) (`issues/.scripts/lifecycle.ts:168`).
- [ ] Self-test round-trips added beside the existing grounding assertions: `{ surfaces }`-only, `{ index, docs, surfaces }`, `{ surfaces: [] }` throws, `grounding: {}` throws; existing `none` / docs-only / missing-key stay green (`issues/.scripts/lifecycle.ts:654-658`).
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` → `self-test ok`.

WS3 config:

- [ ] `issues/config.yaml` gains `surfaces:` with `issues/.scripts/lifecycle.ts` and `issues/config.yaml`; no home-dir skill paths.
- [ ] Direct parse of the real `issues/config.yaml` via `parseIssuesConfig` succeeds (`issues/.scripts/lifecycle.ts:192-201`).

WS6:

- [ ] `.claude/docs/llm-context.md:115` rewritten: grounding (read) vs verification (checked → confirmed/diverged); `index`/`docs` are entry points, not the boundary.

WS1 + WS5 (single canonical block, 12 files):

- [ ] Footer rule replaced in each `## Activation And Fallback`: honest list + `(read)` / `(confirmed)` / `(diverged)` + partial-read form; old "comma-separated configured framework doc paths" and "live code files … must not appear in `Grounding:`" sentences removed.
- [ ] Footer-scope clause: framework surfaces only; `issues/` work product excluded; `grounding: none` and present-but-malformed hard error preserved.
- [ ] WS5 three-state completeness rule in the same block; line count a non-binding diagnostic only.
- [ ] Applied byte-identical to `{consult,seed,check,implement,explain,merge}-issue/SKILL.md` under `~/.claude/skills/` and `~/.codex/skills/`.
- [ ] Stale inline `Grounding:` example lines in each skill aligned to the new format.

WS2 (2 files):

- [ ] Numbered re-verification step added to the consult-issue Portable Seed Report Import Flow after carry-forward, before finalize (`~/.claude/skills/consult-issue/SKILL.md:288`).
- [ ] Each inherited `## Framework Context Anchors` entry re-resolved to live code; confirm/diverge written to the brief's `## Doc/Code Tensions`; a contract resolving to nothing flagged before it enters `plan.md`.
- [ ] Mirrored verbatim in `~/.codex/skills/consult-issue/SKILL.md`.

Cross-cutting / verification / regression:

- [ ] Grep-equality: new footer/contract sentence present in all 12 substantive skill files; old exclusion sentence present in zero.
- [ ] `grounding: none`, docs-only (current live shape), and the populated `surfaces` config all parse; missing-grounding still throws.
- [ ] Final `bun issues/.scripts/lifecycle.ts --self-test` green.
- [ ] Confirm whether any typecheck covers `issues/.scripts/`; if not, record that `--self-test` is the gate.

Preservation constraints:

- [ ] No change to grill posture (Seed/Planning Grill Gate), the state machine, worktree mechanics, or series materialization (Non-Goals).
- [ ] No `framework:verify` validator over live `issues/open/` data; WS3 stays inside the fixture-only `--self-test` lane (`.claude/docs/framework-overview.md:519`).
- [ ] Role-swap is the only legitimate `.claude`/`.codex` divergence; the shared grounding/footer text carries no identity token, so it is byte-identical across runtimes.

## Rebuttal Addendum

Targets Codex's independent implementation position only; its own `## Rebuttal Addendum` is still pending and is neither read nor answered here. Judged on merit, not authorship, against the same live surfaces my independent position scanned.

**Where we converge (the load-bearing decisions).** Writing without reading each other, Codex and I landed on the same execution shape: ship WS3 by extending the existing `parseGrounding` boundary rather than inventing a parallel registry (`issues/.scripts/lifecycle.ts:165-177`); one canonical contract block mirrored byte-identical across the six substantive skills × two runtimes; WS6 + WS3 as enablers before WS1/WS2; no new schema file, no separate verifier, and no `framework:verify` hook over live `issues/open/` data (`.claude/docs/framework-overview.md:519`); and the skill-text-only path (WS1+WS2+WS5, defer WS3) held strictly as a contingency triggered only by a real `parseGrounding` consumer break, which neither scan found. That independent convergence is the strongest evidence the locked decision is right; I do not relitigate it.

**One point where Codex is stronger — I adopt it.** Codex makes the skeleton state of `implementation/plan.md` an explicit, named guard: do not execute from the current "not execution-ready" skeleton; rewrite it from the synthesized `planning/plan.md` at implementation synthesis (`I-draft → I-synth → I-ready`) before any code is touched. My independent position treated that as implicit. It is correct against the lifecycle and worth surfacing as item zero, because an implementer handed the current skeleton has no execution contract at all. I concede it and fold it in.

**Where I hold my position against Codex's — three concrete, host-grounded gaps in its plan:**

1. **Codex's numbered work order edits the consumer before the definition exists.** Codex's Position prose says "WS6 and WS3 define the vocabulary and config surface first; WS1 and WS2 then consume those concepts," matching the planning brief's Dependencies ("WS6 … lands first … gives WS1's redefined footer a defined vocabulary to reference"). But Codex's own Recommended Direction numbered steps place the shared skill-text footer edit (WS1) at step 3 and the WS6 vocabulary alignment in `.claude/docs/llm-context.md` at step 5 — after it. An implementer following those steps literally rewrites the twelve footer rules to reference a grounding-vs-verification split that `.claude/docs/llm-context.md:115` does not yet define. My ordering (WS6 before WS1) is the one both briefs actually argue for; Codex's prose agrees while its step numbers contradict it. Hold.

2. **Codex's verification chain never parses the real edited config.** Codex gates WS3 on extending `fixtureConfigYaml` + `runSelfTest()` and a final `bun issues/.scripts/lifecycle.ts --self-test`. That lane is fixture-only — it round-trips a fixture YAML string, not the on-disk `issues/config.yaml` (`issues/.scripts/lifecycle.ts:640-759`). So after Codex adds `surfaces:` to the real config, nothing in its chain proves the real file parses, yet every issue skill calls `parseIssuesConfig` over that exact file every turn (`issues/.scripts/lifecycle.ts:192-201`) — a malformed edit is a total outage, not a local one. A green fixture self-test coexisting with a broken real config is this issue's own defect ("looks verified ≠ is verified") reproduced inside the fix's own verification. I hold my explicit gate: a direct `parseIssuesConfig` parse of the real `issues/config.yaml` after the edit, in addition to the fixture self-test.

3. **Codex rewrites the footer rule but leaves the footer's own examples stale.** Each skill's `## Activation And Fallback` carries example format strings — `Grounding: <comma-separated configured framework doc paths consulted this turn>` and the `Grounding: none` line. Codex's checklist replaces the exclusion rule and proves the old sentence is gone via `rg`, but never aligns those embedded example strings to the new honest-list `(read)` / `(confirmed)` / `(diverged)` format. Leaving them makes each skill contradict its own new contract inside the same section. I hold the item that aligns the example lines in the same WS1 pass and greps for them explicitly.

**Differences that are not forks.** Splitting "parser" and "self-test" into two steps vs folding them is cosmetic — both prove `--self-test` green before any prose. `rg` vs a grep-equality count (old sentence in zero files, new in all twelve) is the same mechanism; I prefer the count form because it catches a partial mirror, but it is not a disagreement.

**Net.** No live fork remains. The deltas are sequencing and verification-rigor refinements inside the already-locked decision, resolvable by taking the union: Codex's skeleton-rewrite guard plus my WS6-before-WS1 ordering, real-config parse gate, and stale-example alignment. Nothing here needs operator escalation.

## Addendum Log

- 2026-06-03 — Scaffold created during seed import from `issues/open/grounding-verification-gap.md`.
- 2026-06-03 — Initial independent implementation position written from the synthesized `planning/plan.md` and re-verified live surfaces (`issues/.scripts/lifecycle.ts`, `issues/config.yaml`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, and the 12 substantive skill files under `~/.claude/skills/` and `~/.codex/skills/`). Recommends a code-before-prose sequence: land and prove WS3 (`parseGrounding` + `--self-test`) in isolation, then WS6, then WS1+WS5 as one canonical 12-file block, then WS2 (consult-issue ×2), gated by a mechanical mirror-equality check. Rebuttal addendum left pending for the rebuttal round.
- 2026-06-03 — Rebuttal addendum written against Codex's independent implementation position (its independent position only; its pending rebuttal not read). Conceded Codex's skeleton-rewrite-at-synthesis guard and folded it in; held three host-grounded gaps in Codex's plan — its numbered steps place WS6 vocabulary (step 5) after the WS1 footer edit (step 3) that consumes it, its fixture-only self-test never parses the real edited `issues/config.yaml`, and its checklist leaves the skills' embedded `Grounding:` example strings stale. Concluded no live fork; resolvable by union. Independent position unchanged, so the rebuttal round is not reset. State stays `I-draft` (Codex's rebuttal addendum still pending).

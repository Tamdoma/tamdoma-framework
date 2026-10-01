# Implementation report: media-manifest-relocation

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`. Head: `5a6fe1b0c9948bf840da3aae19f23c510dc570f6` (4 commits, lane clean, no `issues/` paths on branch).

## Changed files and reasons

- `.claude/skills/dev-build-astro/SKILL.md` — added schema-minimum `produces` (`media_manifest_path` + new `output_path_pattern`; D1). Trimed to 3 lines in repair round to hold the 500-line skill-shape gate.
- `.claude/workflow/skill-dependencies.yaml` — regenerated: `producer_skill: dev-build-astro`, new-pattern `output_path_pattern`/`canonical_paths`; manual notes rewritten to the subagent producer (D2, D3 no-op confirmed).
- `.claude/skills/_shared/schemas/media-manifest.md` — canonical path + creator to new pattern / `dev-build-astro` subagent; photo sources unchanged (D7).
- `.claude/skills/_shared/subroutines/media/resolve-assets.md` — Phase C / Output / Validation paths to resolved new path (D5).
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — Step 1A sets resolved new path + `deliverable_dir` precondition + main-denied note (D4, D5).
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — media Glob to new pattern, Producer to `dev-build-astro`.
- `.claude/hooks/tests/declared-output-window.test.ts` — C1 matrix (worker admitted; main null/empty denied with `caller=main`; sibling denied; old path unmatched) + live-registry no-old-producer assertions.
- `.claude/hooks/tests/handoff-resolver.test.ts` — C2 live-registry placeholder + `acme` resolution with `canonical_path` source.
- `.claude/hooks/tests/media-manifest-relocation.test.ts` (new) — C3 `.claude/` stale-literal scan, literal concatenated.
- `.claude/hooks/checksums.json` — surgical 3-entry update for the touched/new test files (D9); pre-existing drift elsewhere left alone.

No hook source, AREA.md, or human doc changed. Worker-noted corrections folded in: directory-root windows use the no-trailing-slash form (production `buildDeclaredOutputAuthority` strips it; trailing form fails `windowCoversPath`); brief read-first item `ponytail.md` is not visible to workers (skill-folder-local) — process nit, no impact.

## Commands run with results

- `bun run generate:deps` (U1): ok, 47 entries. Evidence: `/tmp/u1-generate-deps.log` (worker worktree, removed).
- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` (U1): 40 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/declared-output-window.test.ts` (U3): 30 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` (U3+U4): 88 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/media-manifest-relocation.test.ts` (U3): 1 pass; fail-then-pass reintroduction check done.
- `bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts` (U4): 60 pass, 0 fail.
- `bun run hooks:parity` (lane, after each pick + final): 17 pass, 0 fail.
- `bun run contracts:verify` (lane, after each pick + final): `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings).
- `bun run hooks:selftest` (A, final): 1999 pass, 0 fail, 128 files. Wall: 1m27s. First run had 2 T-LIVE failures (skill-shape size 502>500 from the 5-line produces block); repaired via brief-4 (trim to 3 lines → 500), rerun green.

Done-criteria mapping: C1 → declared-output-window cases + selftest; C2 → handoff-resolver cases + selftest/contracts; C3 → scan test + selftest. No real bug fixed (greenfield relocation; the size-gate trip was caught and repaired within the pass).

## Known limitations

Plan open limitation stands: the orchestrator must dispatch the media-generating `dev-build-astro` run with `outputs.deliverable_dir` covering the media dir. No phase file hardcodes a narrower dir today.

## Unverified criteria

None. All three criteria verified by the runs above.

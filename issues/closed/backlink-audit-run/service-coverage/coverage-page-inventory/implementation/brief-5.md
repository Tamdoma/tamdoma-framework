# Brief U5: per-stage capture driver for prep/target-resolution

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u5
Leaf: coverage-page-inventory. Plan decision D9 (last bullet) + D8.

## 1. Goal

Add the leaf's per-stage recording driver `kit/fixtures/recordings/coverage-page-inventory/capture.ts`, modeled on the coverage-unavailable-guard driver. It records one real `claude -p` session dispatching `test-audit-backlink-portfolio` on route `target-resolution`, and the recording must show the stage writes `cluster_taxonomy_source` into `manifest.json`. Wave 3 runs it; this unit lands the driver (runnable, self-verifying on stage output).

## 2. Acceptance criteria

- `capture.ts` exists, follows the coverage-unavailable-guard driver structure (createReplayConsumer from committed HEAD, launchSkillSession, seed, record input/output diff, verifyStage, meta.json).
- Seed includes a `target-vocabulary.yaml` carrying `cluster_taxonomy` so the stage's `"analyst"` branch is exercised.
- `verifyStage` asserts `output/manifest.json` (the recorded post-session manifest) carries `cluster_taxonomy_source: "analyst"`.
- `package.json` `skills:typecheck` gains the driver path. A `README.md` beside it names the stage, the property proved and the rerun command.

## 3. Read-first

- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-unavailable-guard/capture.ts` — the template (copy its structure wholesale, adapt stage).
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` — stage contract (post-U3: writes `cluster_taxonomy_source` at step 10).
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/` — `manifest.json` shape for the seeded run manifest.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/coverage/robert-taxonomy.yaml` — analyst taxonomy example (or write a small slice-appropriate one).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owns:
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts` (new)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/README.md` (new)
- `package.json` (`skills:typecheck` list; if U4 already added its script there, add only your path — both units share package.json, so keep the edit to one line)

Driver specifics:
- One stage: `{ name: "target-resolution", route: "target-resolution", transcriptTokens: ["target-vocabulary.yaml"], outputsMustExist: ["manifest.json"] }`.
- Seed: pull-slice `manifest.json` + `raw/` CSVs are unnecessary — the stage only needs the manifest. Seed `seo/fixture-heating.test/target-vocabulary.yaml` at the site root (`seo/<site>/target-vocabulary.yaml` per the subroutine's resolution path) with non-empty `brand_tokens`, `service_tokens`, `body_scrape_sentinels` and a `cluster_taxonomy` mapping so the analyst branch fires.
- Handoff inputs: `manifest_path` (run-relative), `site_slug`, `run_id`; the route is `target-resolution` (U3 adds it to `routes:` — if the current SKILL.md lacks the route, the stage can't resolve; verify it's there in your worktree, else return a mismatch since U3 lands first).
- `recordStageEvidence` equivalent: input snapshot = seeded manifest + vocabulary? The vocabulary lives at `seo/<site>/target-vocabulary.yaml`, outside RUN_REL — extend the seed/record walk to cover `seo/<site>/` or copy the vocabulary into `input/` explicitly.
- `meta.json` per the template (capture_command naming `--stage target-resolution`).

## 5. Do-not

- Do not run the driver (it needs committed U1-U3 state and a live `claude -p` — wave 3).
- Do not edit SKILL.md, subroutine docs, scripts or tests.
- Do not create recordings — only the driver and README.
- package.json: one line only (your script path in `skills:typecheck`); if the key's file list is huge, append alphabetically/positionally consistent with neighbors.

## 6. Ordered steps (~3 files, ~10 turns)

1. Read the coverage-unavailable-guard capture.ts fully; note `seedStageRun`/`recordStageEvidence`/`runStage`/`main` shape and the dirty-tree guard (stageNames allowlist — yours has one stage).
2. Read `target-resolution.md` post-U3 to confirm the route input contract and the `cluster_taxonomy_source` write location.
3. Write `capture.ts` under `kit/fixtures/recordings/coverage-page-inventory/`; write `README.md` (stage, property proved, rerun command, that wave-3 commits `recordings/` output).
4. Add the driver to `skills:typecheck` in package.json; run `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --types bun <capture.ts>` — the template's imports (`session-trace`, `satellite-replay-consumer`, `frontmatter-utils`, `pull-rebuild`) resolve in-worktree.
5. Commit `feat(backlink): ...`.

## 7. Commands

- Typecheck only: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --types bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/coverage-page-inventory/capture.ts`
- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` absent.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

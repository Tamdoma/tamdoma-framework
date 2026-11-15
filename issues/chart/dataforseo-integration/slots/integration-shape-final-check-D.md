# Final-shape check: integration-shape, slot D

2026-11-14. No paid call. One free `appendix/user_data` call. Balance $42.804242, unchanged.

Result: item 5 has two defects and two wrong facts. Item 10 has no defect. One open point crosses items 1 and 5. No other item misstates its chosen option.

## Item 5 [CORRECTION] · output location

### Does it match the operator's words

Yes. The operator said "according to the framework" and "probably inside of the .spec/workspaces/website/". `outputs.deliverable_dir` is the framework's output rule (.claude/workflow/orchestrator/handoff-schema.md:222). The Buffalo Exterminators project has `.spec/workspaces/website/deliverables/architecture/ia/`, and three handoffs there carry it as `deliverable_dir`.

### Does it fit an existing pattern

Yes. Four checks, all clear.

- An integration already takes a handoff deliverable path as a flag. Lens: `--deliverable-dir "<deliverable_dir>"` (.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md:42, integrations/lens/commands/closure-proof-input.ts:84).
- A script already writes a subfolder inside `deliverable_dir` through `--out` (.claude/skills/dev-lens-connector/subroutines/connectors/publish.md:63).
- No hook inspects the command. The write check runs only for Write and Edit (.claude/hooks/index.ts:298). The only Bash hook is the lease hook (.claude/settings.json:137-141).
- Nothing rejects extra files or subfolders in a deliverable folder. Verification proves declared paths exist, "not its contents" (.claude/hooks/infrastructure/deliverable-verification.ts:11-13). Neither consumer skill promotes its folder, so the raw files do not move.

### Defects

- C1. The path form is not stated. The handoff value is marker-rooted, with a leading slash: `/.spec/...` (handoff-schema.md:182). Every integration path flag uses plain `path.resolve` (integrations/portal/commands/input.ts:28, lens/commands/closure-proof-input.ts:84). Passed as-is, `/.spec/...` means the filesystem root.
  - Fix, one sentence in the shape: the calling script resolves `deliverable_dir` with `resolveRepoPathField` (.claude/skills/_shared/libraries/repo-paths/index.ts:178) and passes a native path. Skill scripts already do this (.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts:45).
  - This keeps "the integration adds no new path rule" true. No integration imports repo-paths today.
  - It also sends skill tests to the test sandbox, because that resolver honours `TAMDOMA_TEST_SPEC_ROOT` (repo-paths/index.ts:146-149).
  - Spend risk is nil either way. "`--out` must exist before any paid call" refuses a wrong path at $0.
- C2. `manifest.json` conflicts with "never overwrites" and with item 6. A second run into the same folder must write a manifest again. That happens on every resume, and when `serp` and `content-parsing` share a folder. Overwriting loses the first run's cost rows. The later manifest shows the reused files at $0, so the money already spent leaves the record.
  - Fix: one manifest per invocation with a unique name. "Never overwrites" then holds for every file. Total spend for a folder is the sum of its manifests.

### Wrong facts

- C3. The path pattern is not `deliverables/<category>/<skill>/`. The last segment is a free name set by the handoff (.claude/hooks/infrastructure/handoff-resolver.ts:1208). `arch-create-ia` writes to `architecture/ia/`, and `arch-create-wireframe` to `architecture/wireframes/` (.claude/workspaces/website/blueprints/local-business-website.md:1274). The design does not change.
- C4. "The existing recording convention under the testing skill's `kit/fixtures/recordings`" does not describe raw API answers. This line traces to my rebuttal, where I named those two folders. I was imprecise.
  - Those two folders hold recorded `claude -p` skill sessions. One README says paid API pulls "stay excluded" (.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/README.md:8-11).
  - No document defines a general recording convention.
  - The nearest precedent for recorded tool answers is the Wrangler set under `<skill>/data/recordings/`, replayed by `.claude/skills/_shared/scripts/recording-replay.ts`.
  - `arch-create-ia` and `arch-create-wireframe` have no `kit/fixtures/` folder today.
  - Fix: keep "decided per leaf" and drop the claim that a convention exists.

### Consequence to state, not a defect

- C5. Evidence under `.spec/` is never committed. The client project ignores `.spec/` (its `.gitignore:4`, confirmed with `git check-ignore`), and step commits skip it by design (.claude/hooks/infrastructure/step-baseline.ts:20-23). Reuse at $0 (item 6) lasts only while that folder stays on that machine.

## Open point across items 1 and 5

- C6. The runner takes the folder it is run from as the root (integrations/_runner.ts:169) and reads `env_file: .env` from there (integrations/_internal/profiles.ts:56-59). Run from the client project, it reads the client project's `.env`. N1 covers the framework repository's `.env` only.
  - Not checked. I did not open the client project's `.env`. My access covers the framework one.
  - `doctor` reports a missing name for free, so the failure costs nothing. It may still be an operator action per client project.
  - I confirmed the rest of the shape's last sentence: the client project has `integrations/`, the `integration` script (its package.json:17), and a runner file identical to the framework's.

## Item 10 [OPERATOR ACTION] · daily limit

No defect.

- Matches the operator's words: "10 - $50".
- Facts check out. The limit is set in API Settings, covers 24 hours in UTC, and returns 40203 (dataforseo.com/help-center/limit-my-payments, updated 2024-07-17).
- "Pending" is accurate. The account still reports a daily limit of $1,000 (free `user_data`, 2026-11-14).
- "$50 is above today's balance" is correct, with auto-recharge still unconfirmed as the shape says.
- No conflict. Code 40203 is in the stop list of item 3 and the never-retry list of item 8.
- Done-check for the action: `doctor` shows 50.

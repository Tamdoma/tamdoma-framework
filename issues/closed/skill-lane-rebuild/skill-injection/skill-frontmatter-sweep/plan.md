# Plan: skill-frontmatter-sweep

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: 70 SKILL.md files carry `disable-model-invocation` (69 skills + `_template` + `_shared/libraries/humanizer-validator`), 57 skills pin `claude-opus-5`, 11 pin `claude-fable-5-1` (deliberate non-defaults, kept), `_template` pins `sonnet`, and every skill with non-empty `libraries.required` already carries `context_loading` — the brief's "48 skills" is stale; the existing `scan-context-loading.ts` already fails on libraries-without-table.

## Decisions

- D1: Remove `disable-model-invocation` from every `.claude/skills/*/SKILL.md` (69), `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`, `.claude/skills/_template/SKILL.md`, both `meta-create-skill/kit/*-template.md` files, and the embedded frontmatter example in `meta-create-skill/subroutines/phases/whole-skill-default.md` (it emits the flag into generated skills). No other byte in those files changes except where D2/D3 touch the same frontmatter.
- D2: `model: claude-opus-5` → `model: claude-opus-4-8` in all 57 skill SKILL.md files, the 4 `_shared/libraries/*/SKILL.md` files, `.claude/agents/_template/agent.md`, and both kit templates. `effort` stays as declared: `medium` on the 57 skills, `low` on the 4 shared-library SKILL.md files, the agent template, and the kit templates — deliberate exceptions recorded in the leaf log. The 11 `claude-fable-5-1` pins stay (deliberate non-default models, already `effort: medium`). `_template` `model: sonnet` → `model: claude-opus-4-8` plus `effort: medium` (it is the declared default for new skills).
- D3: `lane: script` on the 8 locked admin skills (admin-factory-update, admin-fetchmerge, admin-select-extensions, admin-pre-update-check, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint) and on `dev-build-redirects` — the only non-admin skill whose every subroutine is one runnable script (each of its 3 `phases/*` subroutines is a single `bun scripts/*.ts` call). Audit rejects: `dev-index-urls` (subroutines carry fetch/validate/request-build steps around the script), `test-verify` and `test-content-quality` (multi-step prose procedures), all other subroutine-bearing skills (zero-script or multi-step subroutines). On `dev-build-redirects`, drop `context: fork` and `allowed-tools` — no forked worker exists on the script lane; keep `tools`, `argument-hint`, `user-invocable` untouched where present.
- D4: Document `lane` in `_template/SKILL.md` (`lane: [script|fork]`, absent means fork, script = orchestrator runs it with no worker) and in `skill-shape-contract.md` (one field paragraph). Fix contract line 66: drop the `disable-model-invocation: true` clause, keep the `Agent`-omission posture. Add `lane` enum `[script, fork]` to `.claude/schemas/skill.schema.yaml` so the existing frontmatter validator rejects other values. Write the batch allowed-tools rule into `_template` as a comment on the `unit_execution` block: writer and composition batch skills get `allowed-tools: [Read, Write]`; extraction and assembly batch skills add `Bash`.
- D5: The blocking frontmatter check lives in `.claude/workflow/scripts/contracts-verify.ts` (the criterion's named surface, already in the leaf's check chain): new `skillFrontmatter` findings array on `ContractsReport`, collected by a `collectSkillFrontmatterFindings(root)` that walks `.claude/skills/**/SKILL.md` excluding `_template` (its bracketed placeholders cannot parse — same skip as `scan-context-loading.ts`) and fails on: unparseable frontmatter, `disable-model-invocation` present, `lane` present with a value outside `script|fork`, `lane: script` on a skill outside the audited set (9 names, one constant), `libraries.required` non-empty without `context_loading.mode: conditional`, `model` present without `effort`. `toExitCode` and `runCli` report the new array like `singularReferenceHits`. Fixture roots in `test-contracts-verify.ts` contain no SKILL.md, so existing tests are unaffected.
- D6: Test and fixture fallout, minimal edits: `test-satellite-network-blueprint.ts` drops the `frontmatter['disable-model-invocation'] !== true` clause; `design-bootstrap-image-slots/test/scaffold.test.js` drops the flag regex assertion; `test-library-injection.ts` and `test-rule-pipeline-order.ts` drop the flag line from fixture frontmatter (fixtures mirror canonical skills). Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` after hook-file edits.
- D7: Doc fallout, minimal edits: `skill-invocation-non-canonical.ts` comment reworded (harness no longer rejects flagged skills; the rule is the rejection point); `two-pass-audit.md`, `anti-ai-design-smell.md`, `anti-ai-smell.md` re-anchor the pass-2 HALT on "no runtime path enforcing the structured-output schema" instead of the removed flag; `handoff-fieldmap.md` drops the `disable_model_invocation` row; `r1-r7-execution-method.md` drops the flag from the runtime-config field list.
- D8: Leaf log at `issues/open/skill-lane-rebuild/skill-injection/skill-frontmatter-sweep/implementation/leaf-log.md` records: the script-lane audit list with per-skill verdicts, the effort-low exceptions, and the fable-pin exceptions.

## Read-first

- `.claude/skills/_template/SKILL.md` (frontmatter lines 1-56, unit_execution block ~108-121)
- `.claude/skills/dev-build-astro/SKILL.md` (`context_loading` shape, lines 159-199)
- `.claude/workflow/scripts/contracts-verify.ts` (`ContractsReport` line 54, `verifyContracts` line 563, `toExitCode`/`runCli` lines 597-640)
- `.claude/hooks/tests/scan-context-loading.ts` (walk/parse pattern, `library-mode-missing` check)
- `.claude/workflow/skill-shape-contract.md` (lines 43-69, 155-163)
- `.claude/schemas/skill.schema.yaml` (fields map, `context_loading` ~line 132)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (lines 270-281)
- `.claude/skills/meta-create-skill/kit/skill-template.md`, `partitioned-skill-template.md` (lines 1-20)
- `.claude/skills/meta-create-skill/subroutines/phases/whole-skill-default.md` (lines 125-140)
- `.claude/agents/_template/agent.md` (lines 1-12)

## Interfaces

- `extractFrontmatter(content)` / `isFrontmatterError(fm)` from `.claude/hooks/infrastructure/frontmatter-utils` — already imported by `contracts-verify.ts`.
- `lane: script | fork` frontmatter field; absent means `fork`. Script lane = orchestrator executes the skill itself, no worker spawn (runtime behavior documented by `orchestrator-docs-skill-lane`, not this leaf).
- `context_loading` shape: `mode: conditional`, `always.libraries`, `targets.full.libraries`, `targets.subroutines.<partition>/<name>.libraries` — unchanged, already satisfied repo-wide.
- `generate-checksums.ts` rewrites `.claude/hooks/checksums.json` for all `.claude/hooks/**/*.ts`.

## Ordered checklist

1. Sweep edits: remove the flag and flip `claude-opus-5` → `claude-opus-4-8` across all SKILL.md files, `_template`, `_shared` library SKILL.md files, agent template, kit templates, and the `whole-skill-default.md` embedded example → `grep -rl 'disable-model-invocation' .claude/skills/` returns only non-SKILL.md doc files pending D7; `grep -rl 'claude-opus-5' .claude/` returns nothing.
2. `lane: script` on the 9 audited skills; drop `context: fork` + `allowed-tools` on `dev-build-redirects` → frontmatter shows `lane: script` on exactly those 9.
3. `_template` + `skill-shape-contract.md` + `skill.schema.yaml` documentation edits per D4.
4. `contracts-verify.ts` frontmatter findings per D5 → `bun run contracts:verify` exits 0 on the swept tree.
5. Test/doc fallout per D6-D7 → `bun run hooks:selftest`, `bun run test:satellite-network-blueprint`, `bun run hooks:parity` exit 0.
6. Regenerate `checksums.json`; write `implementation/leaf-log.md` per D8.
7. Full verification below.

## Acceptance criteria

1. `grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md` returns nothing; no SKILL.md under `.claude/skills/` carries the flag.
2. `grep -rl 'claude-opus-5' .claude/` returns nothing; every skill pinning a model pins `claude-opus-4-8` or a leaf-log-recorded exception (the 11 fable pins).
3. `lane: script` appears on exactly the 8 admin skills plus `dev-build-redirects`; `lane` is documented in `_template` and `skill-shape-contract.md`; `skill.schema.yaml` declares the enum.
4. `bun run contracts:verify` fails when a SKILL.md has unparseable frontmatter, carries the flag, declares an invalid or unaudited `lane: script`, or has `libraries.required` without `context_loading`; exits 0 on the swept tree.
5. `_template` carries the batch allowed-tools rule comment; no skill's `allowed-tools` changes in this leaf.
6. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` all exit 0.
7. `implementation/leaf-log.md` records the audit list and exceptions.

## Verification

```text
grep -l 'disable-model-invocation' .claude/skills/*/SKILL.md .claude/skills/_template/SKILL.md
grep -rl 'claude-opus-5' .claude/
grep -l 'lane: script' .claude/skills/*/SKILL.md
bun run contracts:verify
bun .claude/hooks/tests/scan-context-loading.ts
bun run test:satellite-network-blueprint
bun run hooks:selftest
bun run hooks:parity
bun run hooks:typecheck
```

Negative probe for D5: temporarily add `lane: script` to a non-audited skill and a flag line to any SKILL.md, confirm `contracts:verify` exits 1 naming both, then revert.

## Open limitation

Orchestrator docs (`orchestrator.md`, `invoke-contract.md`, `delegation.md`) still describe harness rejection of flagged skills; that surface belongs to `orchestrator-docs-skill-lane` and goes stale between the two leaves. `scan-context-loading.ts` still silently skips unparseable frontmatter; the new contracts check covers that gap for SKILL.md.

## Dependencies

None. Runs in parallel with `injector-and-routes`; both edit SKILL.md files, which the design allows.

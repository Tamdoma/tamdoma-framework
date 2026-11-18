# Leaf review D: single-source-contracts

Slot D, 2026-11-18. Read as the implementer. Main is now at `9797fd04e6`, two commits past the brief's `7923277b28`. `git diff --stat d96cde15e4..HEAD` over the leaves' owned files is empty, so the drafts' line facts still hold. Paths are relative to the framework root. Draft paths are relative to the drafts folder.

## fidelity-role-source

**F1. The new test has no owned way to run.** `fidelity-role-source/design.md:19` puts the test "beside the dev-build-astro script tests and the package script that runs it". `package.json` is not in Owned, and I found no script that globs `.claude/skills/dev-build-astro/test` (`grep -n "skills/dev-build-astro/test[ \"']" package.json` returns nothing; the entries there name single files, for example `package.json:25`). Low confidence that no glob exists under another spelling.

Rewrite of the Owned line: "the leaf's new test in `.claude/hooks/tests/`, which `hooks:selftest` already runs by folder (`package.json:8`)". Two tests there already spawn this verifier (`internal-gate-function.test.ts:44`, `wireframe-readers-move.test.ts:33`). The alternative is to add `package.json` to Owned.

## env-example-sources

**E1. Criterion 2 claims a result its proof cannot show.** `env-example-sources/brief.md:17` says "and the message names `.env.example`", proven by `bun run test:cf-workers-deploy`. What 1 (`brief.md:5`) removes the only assertions on the hint sentence (`dev-cf-workers-deploy/test/emdash-profile.test.ts:460`, `:557`). After the leaf, the suite passes whatever the hint says.

Rewrite of criterion 2: "A missing EmDash secret or sender domain still halts preflight with its code and env var. Proof: `bun run test:cf-workers-deploy` passes on the leaf's head." Move the hint to criterion 4: "... `EMDASH_ENV_DOC_HINT` names the root `.env.example`. Proof: ... the reviewing seat reads the changed `.env.example` sections and the hint constant."

## resolver-synopsis

**R1. "The only synopsis" is ambiguous against a file the design keeps.** `resolver-synopsis/brief.md:13` asks the reviewing seat to confirm `## Resolver Command` "is the only synopsis in `.claude/workflow/orchestrator/`". `parallel.md:108` carries a resolver command line with `--overlay <that file>`, and `design.md:18` says it stays.

Rewrite: "... confirms it is the only full flag synopsis in `.claude/workflow/orchestrator/`; the worked example in `parallel.md` stays."

## skill-template-patterns

**T1. Criterion 1's grep cannot return nothing inside this leaf's owned edits.** `skill-template-patterns/brief.md:15` greps the four files for `_batch-assignments\.yaml`. `meta-create-skill/kit/partitioned-skill-template.md:102` holds that string in the catalog row's `key outputs` cell (`... | manifest_path | _batch-assignments.yaml |`). That cell belongs to `catalog-columns`, and the two leaves have no `blocked-by`.

Rewrite of the proof grep: `grep -nE "spec_path_pattern|manifest_path_pattern|batch_assignments_pattern|deliverable_path"` over the four files returns nothing. This states the same result without depending on the other leaf.

**T2. `subroutine_path` is not retired.** `brief.md:5` and `design.md:7` call it "the retired `subroutine_path` line". The field is live: six skills declare it (for example `arch-create-wireframe/SKILL.md:139`, `write-content/SKILL.md:178`) and `hooks/validation/validate-parallel-execution.ts` reads it. What is stale is the value `"subroutines/batch/"` at `whole-skill-default.md:381`. Live skills name a batch skill there.

Rewrite: "including the stale `subroutine_path: "subroutines/batch/"` value in `whole-skill-default.md`".

## satellite-command-set

**S1. Criterion 2's broken case needs machinery the leaf does not own.** `satellite-command-set/brief.md:17` says the report "runs the test against a scratch copy of the header". The test reads every file by a path relative to the working folder (`test-satellite-network-blueprint.ts:151-153`, `:267-270`) and takes no header argument. `render-network-header.ts` exports only `renderNetworkHeader` (`:22`), `operatorCommands` is not exported (`:7`), and `design.md:18` lists that file as read, not edited. A scratch header therefore means a scratch copy of the whole tree, which the draft does not say.

Rewrite of the proof: "the leaf report runs the test in the leaf's worktree with the `/satellite-republish` entry removed from `render-network-header.ts` as an uncommitted edit, shows the failure naming it, and restores the file."

## dead-variant-conditions

**V1. An exclusion is missing for recorded transcripts.** The leaf edits front matter that models read in `write-content`, `dev-build-astro`, `design-create-design-system` and `dev-lens-connector`. Committed recordings hold the old text of some of these skills (for example `hooks/tests/fixtures/apply-change-routes/recordings/write-content/child-transcript.jsonl`). `readiness.yaml` has `grants: []` and the design is silent. A reviewer may ask for re-capture, which is a paid call.

What I checked: the only text hashes pinned by recordings are `gate_file` entries for `dev-build-astro/subroutines/phases/fidelity-gate.md` and `pre-page-gate.md` (`grep -rhoE '"gate_file": *"[^"]+"' .claude/hooks/tests/fixtures --include=meta.json`), and the `design-create-components` tree pin in `check-shape-inline-trace.test.ts:29`, which is already stale and skipped by operator decision (`:229-234`, 2026-11-13, "no paid re-recording"). This leaf touches none of those files.

Rewrite, one line added to the design's exclusions: "Committed recordings keep the old front matter and are not re-captured; no recording pins a hash of the four SKILL.md files."

**V2. Small: one result is unproven for `dev-lens-connector`.** At head its `inputs:` block holds only an empty `optional:` and `variants:` (`dev-lens-connector/SKILL.md:16-18`), so What 3 removes the whole block from a handoff skill. `design.md:20` leaves this open for the plan. The answer at head is that no skill-level entry remains.

Rewrite of criterion 3's proof: add "`bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-lens-connector` exits 0 on the leaf's head."

## catalog-columns

**C1. Criterion 1's grep cannot return nothing.** `catalog-columns/brief.md:15` runs `grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude`. More than 30 recorded transcripts under `.claude/hooks/tests/fixtures/` contain those strings, for example `fixtures/internal-gate-function/recordings/fidelity/child-transcript.jsonl` and `fixtures/context-delivery/recordings/new-site/transcript.jsonl` (`grep -rliE "key inputs|key outputs|key_inputs|key_outputs" .claude | grep -v "/SKILL.md$"`). They are recordings and cannot be edited. The readiness proof did not see them because its grep was limited to `.md`, `.yaml`, `.ts`, `.js` and `.json` (`readiness.yaml:7`).

Rewrite of the proof: `grep -rniE "key inputs|key outputs|key_inputs|key_outputs" .claude --exclude-dir=fixtures` returns nothing.

**C2. The same recordings exclusion as V1 is missing, and it matters more here.** This leaf changes the model-facing catalog of about 46 skills. The check under V1 applies: no recording pins a hash of any SKILL.md except the already-skipped `design-create-components` tree pin.

Rewrite, one line added to the design: "Committed recordings keep the old catalog text and are not re-captured; `internal-gate-function` pins only the two gate files, and the `design-create-components` tree pin is already skipped by operator decision."

**C3. Cross-leaf promise.** T1 above is the other side of this leaf's overlap with `skill-template-patterns`. If T1's rewrite is taken, no owner is needed here.

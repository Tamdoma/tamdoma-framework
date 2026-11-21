# Plan: scan-kind-warning

## Change

Delete the one `emit('WARN', 'registry-argument-kind-invalid', ...)` line in `skillInfoFromFrontmatter` (`.claude/hooks/infrastructure/skill-registry.ts:242`). `argumentKind` stays `null` in the registry entry; the `handoff-schema.ts` refusal and `runSelfTest` `argument_kind_coverage` are untouched. No test or code reads the code `registry-argument-kind-invalid` (verified grep, worktree HEAD).

## Decisions

- D1 — Remove, not gate or relocate (signpost 4a, design fork O1). The emit exists only in `skillInfoFromFrontmatter`; deleting it is the whole change.
- D2 — Criterion 2 extends the existing `skill-invocation-guard.test.ts` case 'Skill with invalid argument-kind blocks with argument-kind-invalid' with the missing-key dispatch (design: "(A,D)"). No second refusal test file or case.
- D3 — Criterion 1a (Skill dispatch) sits in `pretool-skill.test.ts` as a new describe with its own temp root; the spawn asserts exit 0 and no `registry-argument-kind-invalid` on stderr. Criterion 1b (resolver draft) sits in `handoff-resolver.test.ts`, writing and removing the two folders inside the test over the file's shared temp root; asserts exit 0, JSON draft on stdout, no WARN code on stderr.
- D4 — Criterion 3 sits in `skill-registry.test.ts` on a fresh fixture root (repo skills tree copied + the two folders), spawning `bun .claude/hooks/infrastructure/skill-registry.ts selftest`; asserts exit 1, `argument_kind_coverage` FAIL naming `test-kind-missing` and `test-kind-invalid` on stdout, and no `registry-argument-kind-invalid` on stderr.
- D5 — The valid skill for the criterion-1 dispatch is `admin-project-init` (`argument-kind: positional`, no-args allowed); the valid draft is `write-content --mode direct` (no overlay/state needed; resolver exits 0 with a draft).
- D6 — Fixture folders: `test-kind-missing` (SKILL.md, no `argument-kind` key) and `test-kind-invalid` (`argument-kind: bogus`), `name:` equal to folder name so the selftest FAIL line names them.
- D7 — Criterion tests run each in a fresh spawned process (the registry has a 5 s in-process cache); `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT` point at the temp root, matching existing spawn harnesses.

## Read-first

- `.claude/hooks/infrastructure/skill-registry.ts` — `skillInfoFromFrontmatter` :242 (the emit), `runSelfTest` :536, CLI `selftest` :618.
- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` :57-63 — `argument-kind-invalid` refusal (kept).
- `.claude/hooks/infrastructure/hook-logger.ts` — `emit` (WARN format `[tamdoma][WARN][code]`), `exitAllow`/`exitBlock`, `pushBlock`.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot`, env rebind.
- `.claude/hooks/tests/skill-invocation-guard.test.ts` :122 — the case to extend; temp-root subtree list (`skills`, `schemas`, `workflow`, `workspaces`, `extensions`).
- `.claude/hooks/tests/pretool-skill.test.ts` :372-388 — `runSkill` spawn shape (env keys, stdin JSON).
- `.claude/hooks/tests/handoff-resolver.test.ts` :1202, :1851 — `spawnSync` CLI draft shape (`childEnvironment`, `cwd: sourceRoot`).
- `.claude/hooks/tests/skill-registry.test.ts` — `createFixtureRoot`/`writeSkill`/`runProbe` helpers.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` :75-87 — `CLAUDE_PROJECT_DIR` binds `repoRoot()` for the spawned hook.
- `learnings/history/2026-10-24-test-change-trailer-single-line.md` — one `Test-Change:` trailer line per touched test file.

## Needed interfaces (existing only)

- `emit` WARN format: `[tamdoma][WARN][registry-argument-kind-invalid] Skill has missing or invalid argument-kind frontmatter. path=...` on stderr.
- `pretool-skill.ts` stdin `{tool_name: 'Skill', tool_input: {skill}}`; exit 0 allow, 2 block with `[tamdoma][BLOCK][<code>]` on stderr.
- `handoff-resolver.ts` CLI: `bun <abs-path> draft <skill> --mode direct`; exit 0 prints `ResolverReport` JSON on stdout, exit 1 on parse/overlay errors.
- `skill-registry.ts` CLI: `bun <abs-path> selftest`; prints `✗ argument_kind_coverage: N skills missing argument-kind: <names>` on stdout; exit 1 when any fail.
- `runEnforcement(invocation, {phase:'pre', sessionId:null})` returns `{allowed, blocks:[{code,message,meta}]}`; block `message` is `Skill <name> has missing or invalid argument-kind frontmatter.`

## File/criterion checklist

Wave 1 — single unit, serial-solo (A implements directly; only one unit exists).

- `.claude/hooks/infrastructure/skill-registry.ts` — delete the `registry-argument-kind-invalid` emit line.
- `.claude/hooks/tests/pretool-skill.test.ts` — add describe 'scan-kind-warning' with test 'Skill dispatch of a valid skill over folders missing argument-kind prints no registry-argument-kind-invalid warning' (T1a).
- `.claude/hooks/tests/handoff-resolver.test.ts` — add test 'handoff-resolver draft over folders missing argument-kind prints no registry-argument-kind-invalid warning' (T1b).
- `.claude/hooks/tests/skill-invocation-guard.test.ts` — extend 'Skill with invalid argument-kind blocks with argument-kind-invalid' with the missing-key folder and rename to '...missing or invalid...' (T2).
- `.claude/hooks/tests/skill-registry.test.ts` — add test 'selftest over folders missing argument-kind fails argument_kind_coverage naming both folders' (T3).

Docs: no agent or human doc affected — grep shows the WARN code and the per-folder scan WARN appear in no doc; `creating-skills.md` documents `argument-kind` as a frontmatter field, not the scan WARN.

## Criterion observations

Criterion 1 — allowed dispatch + draft print no `registry-argument-kind-invalid`.
- Boundary: stderr of fresh `bun pretool-skill.ts` and `bun handoff-resolver.ts draft write-content --mode direct` processes over a temp root holding the copied skills tree + `test-kind-missing` + `test-kind-invalid`.
- Before: both print `[tamdoma][WARN][registry-argument-kind-invalid] ...` per bad folder (confirmed live: two WARN lines over a two-folder fixture). After: none; dispatch exits 0, draft exits 0 with JSON.
- Product failure caught: a re-added scan WARN would recur on every hook process.
- Proof: `bun test --timeout=30000 ./.claude/hooks/tests/pretool-skill.test.ts -t "scan-kind-warning"` and `bun test --timeout=30000 ./.claude/hooks/tests/handoff-resolver.test.ts -t "handoff-resolver draft over folders missing"`. Size: seconds each. Rerun: any change to `skillInfoFromFrontmatter`, `emit`, or hook spawn env.
- Conditions check (D1–D7): the only stated condition is "no line between registration and exit" — T1a/T1b observe the whole process stderr, so no mid-run window can hide a line; no condition case needed beyond the criterion's own red.

Criterion 2 — dispatch of the missing-key folder still refused `argument-kind-invalid` naming it.
- Boundary: `runEnforcement` over the same tree shape (`test-kind-missing` added); in-process is fine — the refusal reads `argumentKind` from the built entry, and `invalidateCache()` forces a fresh scan.
- Product failure caught: unregistering or re-defaulting `argumentKind` so the point-of-use refusal disappears.
- Proof: `bun test --timeout=30000 ./.claude/hooks/tests/skill-invocation-guard.test.ts -t "missing or invalid"`.
- Condition case: violation shown red by temporary edit `const argumentKind: SkillArgumentKind = 'handoff';` in `skillInfoFromFrontmatter` (folder registers as handoff, blocks `handoff-missing` instead) — red output recorded below; reverted before commit.

Criterion 3 — `selftest` still fails `argument_kind_coverage` naming both folders.
- Boundary: spawned `bun skill-registry.ts selftest`, `CLAUDE_PROJECT_DIR` = fixture root; reads `.claude/skills` under the temp root (skills tree copied from repo so it is the same tree plus the two folders).
- Before/after: exit 1, `✗ argument_kind_coverage: 2 skills missing argument-kind: test-kind-invalid, test-kind-missing` (confirmed live over minimal fixture).
- Product failure caught: dropping `argumentKind` from `SkillInfo` or the coverage check itself.
- Proof: `bun test --timeout=30000 ./.claude/hooks/tests/skill-registry.test.ts -t "selftest over folders missing"`.
- Condition case: same temporary edit as criterion 2 (`argumentKind` forced `'handoff'`) turns this test red (selftest passes coverage, exit 0); red output recorded below; reverted before commit.

## Verification

Red evidence (run through `akrogon run-check`, logs under `implementation/check-*.log`):

- T1a red-before, `check-scan-kind-t1a-1795274124119-2961861.log`: dispatch exits 0; stderr holds `[tamdoma][WARN][registry-argument-kind-invalid]` for `test-kind-missing` and `test-kind-invalid`; test fails on `not.toContain`.
- T1b red-before, `check-scan-kind-t1b-1795274128139-2962787.log`: draft exits 0 with JSON on stdout; same two WARN lines on stderr; test fails on `not.toContain`.
- T2 red-before PASS, `check-scan-kind-t2-1795274137097-2968173.log`: `argument-kind-invalid` blocks name `test-kind-missing` and `test-kind-invalid`.
- T3 red-before, `check-scan-kind-t3-1795274142656-2981204.log`: fails on stderr WARN lines only; stdout still holds the `argument_kind_coverage` FAIL naming both folders.
- T2 deliberate-break red, `check-scan-kind-t2-break-1795274150279-2994466.log`: temporary edit `const argumentKind: SkillArgumentKind = 'handoff';` — block becomes `handoff-missing`, `argument-kind-invalid` absent; reverted.
- T3 deliberate-break red, `check-scan-kind-t3-break-1795274154660-2999058.log`: same edit — selftest exits 0 (coverage passes); reverted.

- After the product change: all four commands green.
- Note: `bun install --frozen-lockfile --backend=copyfile` was run once in the worktree (deps absent); no product file changed.
- Test commit: `Test-Change:` trailer per touched test file (single line each).
- Commit order: tests first, product change second.

## Credentials / grants

- `akrogon status` shows `env_names: []`; no credentials, no paid or live operations. No blockers.

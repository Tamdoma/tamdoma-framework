# Brief 3 — Wave 2: batch-size-fit.test.ts move 3 cases onto the fixture

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary-u3

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Move the three write-batch-size-dependent cases in `.claude/hooks/tests/batch-size-fit.test.ts` onto the `size-fit-batch` fixture worker running inside a copied `.claude/` tree: `fit pages equal the emitted handoff slot-render page count` (~:176), `repair cuts batches at the size boundary in stable unit order` (~:317), `repair refuses a singleton oversize unit naming its unit_id` (~:339). Implements plan.md D3, D5, D6.

## 2. Acceptance criteria

1. Those three tests use `size-fit-batch` and spawn `bun <copyRoot>/.claude/skills/_shared/scripts/batch-lane.ts` (and `inject-context.ts` for page probes) with `cwd: copyRoot`; every path they pass resolves copyRoot-relative — manifests/assignments/specs/gate files/log dir are written under `<copyRoot>/.temp/...`.
2. All other tests in the file are unchanged and still run against the real tree: the WORKER_UNITS sized-pool loop, design-variant oversize/regroup/late-refuse cases, create backstop, fat-worker, line-over-page, runtime-data, batch-type scoping.
3. Premise assertions added: eq — each batch's `pages >= 2` AND `pages < PAGE_COUNT`; repair split — the 3-item candidate's slot render pages `<= PAGE_COUNT` while the 4-item candidate's `> PAGE_COUNT` (build both candidates' handoffs in-process through the copy's `buildSlotRender` + `pageBodies` or spawn the copy's `inject-context.ts --render`; pick the lighter); singleton — the big1 candidate render `> PAGE_COUNT`.
4. Assertions unchanged in meaning: eq — 2 batches emitted, paged `--render` reads produce the same non-empty page count fit printed, fingerprint last lines, reassembled bodies equal the full render; repair — files `rsz-r2-b1/b2` (or emitted equivalents) hold `r1,r2,r3` then `r4,r5`; singleton — exit 1, `reason=unit-over-limit unit=big1`, no files emitted.
5. `makeSizeFitCopy()` + `cleanup()` manage the copy; each moved test gets its own case dir under the copy's `.temp/` (or one copy for the file if state isolation allows — your call, keep it simple); env for spawned CLIs inherits `TAMDOMA_TEST_SPEC_ROOT` (preload sets it) plus `CLAUDE_PROJECT_DIR=copyRoot` set explicitly on the spawn env for determinism.
6. `bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts` passes; total `test()` count in the file unchanged vs base (23 tests); expect-call count >= base (130).
7. Commit message ends with trailer: `Test-Change: .claude/hooks/tests/batch-size-fit.test.ts <source and reason>` — cite: "brief done-criteria require the size tests off real write-batch text (leaf plan D5/D6); moved 3 size-boundary cases to fixed fixture, all other cases unchanged".

## 3. Read-first list

- `plan.md` in this leaf folder (D3, D5, D6)
- `.claude/hooks/tests/batch-size-fit.test.ts` — the file; note `run()`, `writeFixture`, `rootRef`, `rel`, `runFit`, `runCreate`, `writeGate`, `repairEntry` helpers — moved tests need copy-rooted variants (either parameterize existing helpers on a root or write small parallel helpers; keep the diff tight)
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts` — the helper (landed by wave 1; missing = mismatch)
- `.claude/skills/_shared/scripts/batch-lane.ts` — `REPO` via `git rev-parse` at :36; `absPath`/`relPath` prepend REPO to non-REPO paths; `laneCheck` uses spec root env
- `.claude/skills/_shared/scripts/batch-size-fit.ts` — `fitSlot`/`probeFit`/`batchHandoffJson` shape if you need in-process premise handoffs
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — sets `TAMDOMA_TEST_SPEC_ROOT`
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `.claude/hooks/tests/batch-size-fit.test.ts` only.
Consumes: `makeSizeFitCopy(): { copyRoot: string; cleanup(): void }`, `pinCopyEnv` if in-process premise builds need env pinning.
Prerequisite: wave 1.
Shared test resource: none.

Concrete mechanics:
- `runIn(copyRoot, cmd)` = `Bun.spawnSync(cmd, { cwd: copyRoot, env: { ...process.env, CLAUDE_PROJECT_DIR: copyRoot }, stdout: 'pipe', stderr: 'pipe' })` for all spawned calls in moved tests.
- `copyRel = (copyRoot, p) => '/' + path.relative(copyRoot, p)`; fixture writes via a `writeCopyFixture(copyRoot, relPath, content)` mirroring `writeFixture`.
- The `repair` CLI arg `<gate-handoff>` uses `rootRef`-style `/.temp/...` — keep the same shape against the copy root.
- `LOG_DIR` stays a `.spec` path (resolves through `TAMDOMA_TEST_SPEC_ROOT` as today).
- Premise handoffs for the repair/singleton cases: synthesize a direct-mode handoff `{ $schema:'handoff-v1', skill:'size-fit-batch', mode:'direct', work:{ items:[repairEntry-shaped objects] }, ... }` (copy the JSON shape `batchHandoffJson` emits — items carry `repair:{kind:'violations', items:[{note: blob(...)}x5]}`, `spec_path`, `path`, `output_path`, `unit_type:'service-page'`), write to spec root or copy temp, `buildSlotRender`/`pageBodies` from the copy's modules under `pinCopyEnv`. Cheaper alternative: spawn `inject-context.ts --render` + count non-empty pages like the eq test already does.

## 5. Do-not, reasons and exceptions

- Do NOT touch the unmoved tests' code paths — they are the unchanged-control group proving the file still exercises real workers.
- Do NOT edit the fixture tree/helper — wave 1 owns it; defects are a mismatch return.
- Do NOT change expected splits to derived values — `r1,r2,r3`/`r4,r5` are literal expectations from the partition contract.
- Do NOT write moved-test fixtures into the real `fixtureRoot` — every path in a moved test must land under the copy root or spec root.
- Do NOT drop the `pages >= 2`/over-limit assertions or weaken `unit-over-limit`/`unit=big1` specificity.
- Mismatch: helper defects or frontmatter rejections return as mismatch with evidence.

Reasons: unmoved tests pin real-worker coverage; literal splits are the acceptance contract; real-root fixture paths would re-couple to the real tree's REPO.

## 6. Ordered steps

1. Read landed helper; add `runIn`/`writeCopyFixture`/`copyRel` helpers — minimal diff.
2. Convert the eq test — AC1, AC3 (premise), AC4.
3. Convert the two repair tests — AC1, AC3, AC4.
4. `bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts` — AC6 (record test/expect totals).
5. Changed-checks (section 7).
6. Commit with `Test-Change:` trailer — AC7.

## 7. Commands

Changed-checks: `AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun test --isolate ./.claude/hooks/tests/batch-size-fit.test.ts`
Run `bun install` in your worktree first if `node_modules` is absent.

## 8. Done-when, evidence and report

Commit ID, pasted targeted run (pass count, expect total vs 130 baseline), changed-checks output, measured premise values (3-item vs 4-item page counts, singleton page count).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

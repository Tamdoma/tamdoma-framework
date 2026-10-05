# Brief 1 — Wave 1: fixture skill pair + copy helper

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/size-fixture-boundary-u1

> Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Create the fixed-size fixture skill pair and the copy helper that wave 2 tests use to run size-boundary assertions without reading real write-batch/write-content text. Implements plan.md D1, D2, D3, D4.

## 2. Acceptance criteria

1. `.claude/hooks/tests/fixtures/size-fit/` contains a `size-fit-batch` worker skill, a `size-fit-parent` parent skill, and `size-fit-copy.ts` helper, all committed.
2. Proof script (run once from the worktree, scratch, not committed): after `makeSizeFitCopy()` + `pinCopyEnv`, `git rev-parse --show-toplevel` with `cwd: copyRoot` prints `copyRoot`; the copy's `context-build` `skillBuildable('size-fit-batch')` is true; `buildSlotRender` on a direct-mode handoff with `skill: 'size-fit-batch'` and `items: []` renders a text whose `pageBodies` count is between 3 and 5 and whose length S is in [70,000, 90,000]; the same handoff with repair-shaped items (below) renders ~S + n*56,876 chars.
3. `size-pad.md` every line < 200 chars (target ~60); header comment states target S ≈ 80,000 and constraint range S ∈ (35,612, 92,488) with the note "3-then-2 repair split and singleton refusal both require this range at ~56,876 rendered chars per repair item".
4. `bun test --isolate` on the two target test files still passes (files unchanged in this unit — helper unused yet).
5. `git rev-parse` inside the copy returns the copy root because `git init -q` ran there; helper `cleanup()` removes the copy root.

## 3. Read-first list

- `plan.md` in this leaf folder (decisions D1–D4, implementation note about `context_loading`)
- `.claude/skills/write-batch/SKILL.md` — shape to mirror (frontmatter, 10 inject lines)
- `.claude/skills/write-content/SKILL.md` — parent frontmatter shape (copy its `context_loading` structure)
- `.claude/skills/_shared/scripts/context-build.ts` — root anchor `join(import.meta.dir, '..','..','..','..')` at ~:15; `batch.libraries` only render when the PARENT declares `context_loading` (~:230); subroutine files resolve at `<parent>/subroutines/<entry>.md`
- `.claude/skills/_shared/scripts/context-pages.ts` — PAGE_SIZE=28000, PAGE_USABLE=27871, PAGE_COUNT=10
- `.claude/skills/_shared/scripts/batch-lane.ts` — `REPO` via `git rev-parse --show-toplevel` at :36; `workerPoolCapacity` reads `<REPO>/.claude/skills/<skill>/SKILL.md` + `_shared/constants/batch-slot-pool.json`
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `resetRepoRootCache`, `TEST_SPEC_ROOT_ENV`
- `.claude/hooks/infrastructure/paths.ts` — `setTestSpecRoot`
- `.claude/hooks/tests/batch-size-fit.test.ts` — existing `.temp/` fixture-root convention, `lined()`/`blob()` padding helpers
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

New files (all owned by this unit):

- `.claude/hooks/tests/fixtures/size-fit/size-fit-batch/SKILL.md`
- `.claude/hooks/tests/fixtures/size-fit/size-fit-parent/SKILL.md`
- `.claude/hooks/tests/fixtures/size-fit/size-fit-parent/libraries/size-pad.md`
- `.claude/hooks/tests/fixtures/size-fit/size-fit-parent/subroutines/units/service-page.md`
- `.claude/hooks/tests/fixtures/size-fit/size-fit-parent/subroutines/targeted/violations.md`
- `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts`

Worker SKILL.md: write-batch frontmatter shape — `name: size-fit-batch`, `context: fork`, `agent: general-purpose`, `background: true`, `model: claude-sonnet-5-5`, `effort: high`, `allowed-tools: [Read, Write, Bash]`, `argument-hint: "[handoff-json-path]"`, `argument-kind: handoff`, `output-type: log`, and:

```yaml
batch:
  parent: size-fit-parent
  libraries:
    - libraries/size-pad.md
  units:
    service-page: units/service-page
  repairs:
    violations: targeted/violations
  reads:
    create: [spec_path]
    review: [spec_path, path]
    repair: [spec_path, path]
```

Body: short fixed prose (any length; the slot-render window is sized by body length minus ~1.3K for 9 dropped inject lines — a few KB is fine and mirrors write-batch), then exactly 10 lines `!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" size-fit-batch "$ARGUMENTS" --page N` for N=1..10 ascending (buildSlotRender requires exactly EXPECTED_WORKER_PAGE_LINES ordered lines).

Parent SKILL.md: minimal frontmatter `name: size-fit-parent`, `description: ...`, `argument-kind: handoff`, `output-type: log`, and `context_loading: { always: { libraries: [] } }` (REQUIRED — without it batch.libraries are skipped; see plan implementation note). No `kit`, no `docs`, no `batch`, no `routes`, no `inputs`/`manifest` keys. Body: a few lines of fixed prose.

`size-pad.md`: plain padding prose wrapped ~60 chars/line, sized so the measured empty-items slot render S lands in [70,000, 90,000]. Iterate locally: build the handoff below through the copy's context-build until S is in range, then write the measured S into the header comment. Plain text, not a contract.

Subroutines: small fixed files (~1–2K each), normal prose.

`size-fit-copy.ts` exports:

```ts
export interface SizeFitCopy { copyRoot: string; cleanup: () => void }
export function makeSizeFitCopy(): SizeFitCopy
export function pinCopyEnv(copyRoot: string, specRoot: string): () => void
```

- `makeSizeFitCopy`: `mkdtempSync(join(repoRoot, '.temp/size-fit-'))` (repoRoot = `path.resolve(import.meta.dir, '../../../..')` — the file sits at `.claude/hooks/tests/fixtures/size-fit/`), `fs.cpSync(worktreeRoot + '/.claude', copyRoot + '/.claude', { recursive: true })`, copy fixture `size-fit-batch` and `size-fit-parent` dirs into `copyRoot/.claude/skills/`, `execFileSync('git', ['init', '-q'], { cwd: copyRoot })`, assert `execFileSync('git', ['rev-parse','--show-toplevel'], {cwd: copyRoot}).trim() === copyRoot` (normalize trailing slash). `cleanup()` = `rmSync(copyRoot, {recursive:true, force:true})`.
- `pinCopyEnv`: saves `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT`, sets `CLAUDE_PROJECT_DIR=copyRoot` and `process.env.TAMDOMA_TEST_SPEC_ROOT=specRoot`, calls `resetRepoRootCache()` imported from `<copyRoot>/.claude/skills/_shared/libraries/repo-paths/index.ts`, returns a restore function (restore env vars + reset cache again).
- `.temp/` is gitignored — helper files under it never dirty the tree.

Proof the worker runs (scratch script under `$TMPDIR`, not committed): mkdtemp spec root, write a handoff `{ $schema:'handoff-v1', id, skill:'size-fit-batch', mode:'direct', inputs:{ business_data_path:'.spec/shared/business/' }, outputs:{log_path:'/.spec/fit/log.md',deliverable_dir:'/.spec/fit/d'}, work:{items:[...]}, user_confirmation:{proceed:true} }` into specRoot, `makeSizeFitCopy()`, `pinCopyEnv`, dynamic-import `<copy>/.claude/skills/_shared/scripts/context-build.ts` + `context-pages.ts`, call `buildSlotRender('meta-batch-slot-1', handoffPath)` — assert status ok, measure `text.length` and `pageBodies`. Repair-shaped item for size checks: `{ unit_id, unit_type:'service-page', spec_path:'/.temp/x.md', path:'/o/x.md', repair:{ kind:'violations', items:[{note:<56K blob>}x5] } }` ≈ +56,876 rendered chars each.

## 5. Do-not, reasons and exceptions

- Do NOT edit `slot-render-fit.test.ts` or `batch-size-fit.test.ts` — wave 2 owns them.
- Do NOT edit any production file (context-build, batch-lane, skills) — the whole point is zero production change.
- Do NOT put the copy helper in `tests/harness/` — plan D4 keeps it inside the owned fixture tree.
- Do NOT add `principles-size.md` or any `test-`-prefixed fixture — the `size-` prefix means no principles file is ever loaded.
- Do NOT write into the leaf worktree's `issues/` tree or `.env*` — artifacts belong to the registered checkout.
- Do NOT derive pad size at runtime from pager output — the pad file is committed literal bytes; measure once during authoring, then fix it.
- Mismatch: if a brief requirement conflicts with live code (e.g. frontmatter rejected), return a mismatch naming the conflict and smallest correction instead of changing scope.

Reasons: fixture isolation is the leaf's core invariant; runtime-adaptive padding would let the test pass vacuously.

## 6. Ordered steps

1. Write fixture files (worker, parent, pad, subroutines) — AC1.
2. Write `size-fit-copy.ts` — AC1, AC5.
3. Author the scratch proof script; iterate pad length until S ∈ [70,000, 90,000]; record measured S in pad header — AC2, AC3.
4. `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` — AC4 (baseline 24 tests / 133 expects must hold).
5. Run the configured changed-checks command (section 7).
6. Commit the fixture tree; the commit needs no Test-Change trailer (new files only).

## 7. Commands

Changed-checks: `AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity && bun run contracts:verify`
Targeted: `bun test --isolate ./.claude/hooks/tests/slot-render-fit.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`
Run `bun install` in your worktree first if `node_modules` is absent.

## 8. Done-when, evidence and report

Commit ID + pasted results of the AC2 proof (measured S, page count, per-item delta), the two test-file run, and changed-checks.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

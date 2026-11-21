# Plan: kit-contracts

Serial-solo run: the leaf owns one front-matter line in
`.claude/skills/dev-build-astro/SKILL.md` plus one render case in the
inject-context suite, so every wave holds one unit and A implements it
directly, no workers.

Design's "Open for the plan" is answered: with `contracts: kit/contracts.md`
applied at base 4a8ce7e31d the paging walk runs green, so no route render
needs more than PAGE_COUNT pages and no page-budget change is owed. Probe:
`bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts` on the
edited worktree, 5 pass / 0 fail / 3165 expects, 2026-11-21; edit reverted
after the probe.

## Read-first paths

- `.claude/skills/dev-build-astro/SKILL.md` — owned surface; `kit:` block at lines 113-114, `quickref: kit/quickref.md` already present
- `.claude/skills/dev-build-astro/kit/contracts.md` — the file the key points at; 19354 bytes, byte-identical to Buffalo `61909e327:.claude/skills/dev-build-astro/kit/contracts.md` (verified with `git show`, diff empty)
- `.claude/skills/_shared/scripts/context-build.ts` — render mechanism: `Frontmatter.kit.contracts` (line 37), `## Contracts` section emitted from parent `emitFm` when `emitFm.kit?.contracts` is set (lines 254-257); batch children emit parent front matter (lines 179-183)
- `.claude/skills/_shared/scripts/context-pages.ts` — PAGE_SIZE 28000, PAGE_COUNT 10, PAGE_USABLE = PAGE_SIZE - 129
- `.claude/hooks/tests/inject-context.test.ts` — owned test surface; batch-render pattern at `batch mode emits parent kit, libraries, and only present unit types` (line 403)
- `.claude/hooks/tests/context-paging-walk.test.ts` — criterion-2 proof; enumerates routes and WORKERS (`dev-assemble-batch`, `dev-extract-batch` at WORKERS lines) live from front matter, so the new key's render is counted with no roster edit
- `.claude/skills/dev-extract-batch/SKILL.md` / `.claude/skills/dev-assemble-batch/SKILL.md` — `batch.parent: dev-build-astro`; extract `reads.create: [spec_path, context_paths]`, assemble declares no `reads`
- `.claude/schemas/skill.schema.yaml` — `kit.contracts` is already a declared front-matter property (line 98), no schema work
- Buffalo `61909e327` (`git show 61909e327 -- .claude/skills/dev-build-astro/SKILL.md`) — the #746 source hunk: exactly `+  contracts: kit/contracts.md` under `kit:`

## Decisions

- **D1** Add exactly `contracts: kit/contracts.md` under `kit:` after `quickref:` in `.claude/skills/dev-build-astro/SKILL.md`, byte-matching the Buffalo `61909e327` hunk. The referenced file already exists on main (19354 bytes) and the renderer already reads the key — no other code, schema, or kit-file change. No `version:` bump: the leaf's diff carries the change and no leaf surface re-stamps versions.
- **D2** Criterion 1 gets one new case in `inject-context.test.ts` beside the existing batch-render cases: render `dev-extract-batch` and `dev-assemble-batch` through the real `inject-context.ts` CLI with a one-item `page` unit handoff, assert `## Contracts\n\n<trimmed kit/contracts.md text>` is present in each stdout; then patch `dev-build-astro/SKILL.md` removing the `contracts:` line (guarded: `expect(patched !== original)`), re-render both workers and assert `## Contracts` absent, restoring the file in `finally`. The guard keeps the removed-key arm honest: before the product change the patch is a no-op and the guard fails red with the presence arm.
- **D3** Criterion 2 needs no new test: `context-paging-walk.test.ts` already walks every `argument-kind: handoff` route case, every blueprint and extension binding, and both dev batch workers' `buildSlotRender`, all enumerated live from the edited front matter. The criterion is proven by rerunning that suite on the changed tree.
- **D4** No doc changes: grep finds no agent or human doc claiming dev-build-astro's kit contents; `contracts:verify` regenerates `skill-dependencies.yaml` from `produces`/handoff contracts, not `kit`, so no generated artifact moves.

## Interfaces

- `kit.contracts` front-matter value is a path relative to the emitting skill dir (`emitDir`); for batch children `emitDir` is the parent (`context-build.ts:179-183`), so the child's own front matter needs no key.
- Rendered section order is fixed by `context-build.ts`: Quick reference then Contracts; the test asserts presence and full text, not position.
- `batch.reads` presence check (`context-build.ts:392-401`) requires `spec_path` and `context_paths` keys on each dev-extract item; no file existence is required on the buildContext path the CLI takes.

## Checklist (waves)

### Wave 1 — test commit (before product code)

- `.claude/hooks/tests/inject-context.test.ts` — added case `dev batch workers carry the parent contracts section only when kit.contracts is declared` (D2). Commit carries `Test-Change:` trailer: added case, no existing expectation changed, cites this plan.

### Wave 2 — product code

- `.claude/skills/dev-build-astro/SKILL.md` — `contracts: kit/contracts.md` under `kit:` (D1).

No agent or human doc is otherwise affected (D4).

## Criterion proofs

1. **Rendered dev-extract-batch and dev-assemble-batch workers carry the `## Contracts` section with the kit file's text; with the key removed the section is absent.** New case in `inject-context.test.ts` (D2). Boundary: the real `inject-context.ts` CLI subprocess over the real skill front matter, the same path worker SKILL.md `!` lines invoke. Observes section text equality against `kit/contracts.md` on disk (both workers) and section absence under the removed key (both workers). Catches: a missing/renamed key, a contracts file moved or emptied, batch children emitting their own front matter instead of the parent's. Command: `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts`. Size: seconds. Rerun trigger: `SKILL.md` front matter, `context-build.ts`, `kit/contracts.md`, or the test file changes.
   - Red at planning: presence arm fails (no `## Contracts` section rendered today) and the guard fails (patch is a no-op); output recorded below.
2. **Every dev-build-astro route render and the two batch-worker renders still fit the page budget with contracts added.** Existing `context-paging-walk.test.ts` proves it with no new case (D3): route cases enumerate `dev-build-astro` routes from live front matter; `buildSlotRender` covers `dev-extract-batch`/`dev-assemble-batch`; `checkPages` fails any case over PAGE_COUNT and any injected line over PAGE_USABLE (contracts.md's longest line included via the source-line walk, which reads `emitFm.kit?.contracts` live). Command: `bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts`. Size: seconds. Rerun trigger: `kit/contracts.md` content, `SKILL.md` front matter, `context-pages.ts` budget, or subroutine/library file changes. Baseline probe with the change applied: green (above).

## Condition checks (decisions vs done-criterion)

- **Criterion 1, "with the key removed the section is absent"** — the section must come from the declared key, never unconditionally. The D2 negative arm fails if `context-build.ts` ever emits Contracts without `kit.contracts` (a real mechanism guard, verified green today at line 254 `emitFm.kit?.contracts`). A violation would make the negative arm red; shown at planning by the arm itself once the positive arm holds.
- **Criterion 1, "with the kit file's text"** — the section body must equal the file, not a copy or summary. The test reads `kit/contracts.md` at run time and asserts exact containment, so a stale or truncated section fails; a contract-file edit changes the expectation automatically (no prose pin drift).
- **Criterion 2, "every route render"** — coverage must track the live route set, not a roster. Traced: `routeCases`/`WORKERS` are enumerated from front matter at load (`context-paging-walk.test.ts` lines 162-169, WORKERS list contains both dev workers), so the new key's render is included without edits; a hardcoded roster would silently miss it — the dynamic enumeration already prevents that.
- **D2 restore discipline** — condition: the patched SKILL.md must not leak into the tree. `finally` restores the original bytes even when an assertion fails; the test runs under `spawnSync` so no in-process state carries between renders.

## Known limitations

- Real batch headroom for larger groups stays with `batch-lane.ts fit` at prep and create (brief B R1); criterion 2 makes no claim about every batch size.
- This leaf changes model-facing prompt bytes; re-recording belongs to the N1 re-record leaves (design pick 8), not here. No model stage runs in this leaf.
- `dev-build-astro` non-batch renders also gain the section (intended by the criterion's "every dev-build-astro route render"); no route was probed individually beyond the walk's own enumeration.

## Red evidence

`akrogon run-check --name kit-contracts-criterion1-red -- bun test --isolate ./.claude/hooks/tests/inject-context.test.ts` on 2026-11-21, no `contracts:` key in `dev-build-astro/SKILL.md`:

- `(fail) dev batch workers carry the parent contracts section only when kit.contracts is declared` — `error: dev-extract-batch render missing the kit contracts text` (first assertion; dev-assemble-batch and the removed-key arm fail on the same missing section).
- 46 pass / 1 fail, 185 expect() calls; all pre-existing cases stay green.
- Kept log: `implementation/check-kit-contracts-criterion1-red-1795240061553-2234034.log` (`check kit-contracts-criterion1-red: 1`).

Criterion-2 baseline, unchanged tree: `akrogon run-check --name kit-contracts-criterion2-baseline -- bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts`, 5 pass / 0 fail / 3162 expects (`check kit-contracts-criterion2-baseline: 0`, `implementation/check-kit-contracts-criterion2-baseline-1795240066158-2234934.log`). The with-change probe noted at the top of this plan ran the same suite green at 3165 expects — the three extra expects are the `kit.contracts` declarations the source-line walk then reads live.

Setup note: the worktree needed `bun install --frozen-lockfile --backend=copyfile` before the first run (missing `js-yaml`).

## Grants and env

No `grants[]`, no `produces[]`, no paid or live operation, and `akrogon status
kit-contracts` reports no `env_names` and no `Missing:` lines; nothing is
human-blocked.

# Sub-brief 3 — U3: the `--page-plan` flag chain

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Unit U3 of leaf canonical-list-binding, plan decisions D3 and D7: one optional `--page-plan <path>` flag on `extract-template-family.ts`, `derive-page-data.ts` and `build-entry.ts`, forwarded down the chain into the derivation, with the extractor parsing the plan once and passing it (plus check mode and the page's normalized route) into the derive context. When this unit lands, the leaf's criterion-3 and criterion-4 proofs pass end to end.

## 2. Numbered acceptance criteria

1. `extract-template-family.ts` accepts `--page-plan <path>` in both write and check mode. When bound, the file must exist and parse as YAML with a `routes` array, else `HALT: INVALID_INPUT` naming the input (input validation, not a criterion refusal). When absent, everything behaves exactly as before — the per-page write-mode refusal for projection-bound pages is derive.ts's misfit, never a halt here.
2. `derivePage` passes `check`, the parsed plan routes, and the page's normalized route into every `DeriveContext` it builds: `check`, `pagePlan`, `pageRoute` (undefined when the page carries no route).
3. The local `normalizeRoute` in the extractor is deleted and imported from `./lib/page-data/projections.ts` instead — the moved implementation is identical, so meta-lookup and data-route behavior cannot drift. The extractor's `propBinding` type cast gains `{ kind: 'projection'; projection: string }`.
4. `derive-page-data.ts` accepts `--page-plan` and forwards it to every `extract-template-family.ts` spawn when bound.
5. `build-entry.ts` accepts `--page-plan` and forwards it to the derivation invocation as `--page-plan` when bound. No defaults, no resolution magic anywhere: the flag is optional end to end.
6. Each of the three scripts' header usage blocks gains the `[--page-plan <path>]` line in its existing style.
7. The planned test `.claude/hooks/tests/projection-extraction.test.ts` passes fully in your worktree, and the criterion-4 describe of `.claude/hooks/tests/page-data-build-entry.test.ts` passes (commands below).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — `parseArgs`, the local `normalizeRoute` (~line 232), `derivePage` and its deriveCtx construction (~line 640), the main loop.
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts` — `parseArgs`, `runExtract`'s `shared` shape and arg assembly.
- `.claude/skills/dev-build-astro/scripts/build-entry.ts` — `parseArgs` and the website-lane deriveArgs block (step 2).
- `.claude/skills/dev-build-astro/scripts/lib/page-data/projections.ts` — U2's module, already landed on the lane your worktree starts from: `normalizeRoute`, `buildOfficeTownList`, `PROJECTION_BUILDERS`, `PlanRouteEntry`. Read it before wiring.
- `.claude/hooks/tests/projection-extraction.test.ts` and the criterion-4 describe at the bottom of `.claude/hooks/tests/page-data-build-entry.test.ts` — the planned tests; read, run, never edit.

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
- `.claude/skills/dev-build-astro/scripts/derive-page-data.ts`
- `.claude/skills/dev-build-astro/scripts/build-entry.ts`

Interfaces already landed on the lane (from U1/U2, do not re-verify by editing them):

- `DeriveContext` in derive.ts has optional `check?: boolean`, `pagePlan?: PlanRouteEntry[]`, `pageRoute?: string`.
- `projections.ts` exports `normalizeRoute(route: string): string` and `PlanRouteEntry`.
- `propBinding` returns `{ kind: 'projection', projection: string }` for the projection shape.

Concrete changes:

**extract-template-family.ts**
- `CliArgs` gains `pagePlan?: string`; `parseArgs` reads `args['page-plan']` — it is optional, no requirement logic.
- After argument parsing, when `args.pagePlan` is bound: `existsSync` else `halt('INVALID_INPUT', ...)`, `readFileSync` + `yaml.load` (the file already imports `yaml` from `js-yaml`), and the parsed value must be an object whose `routes` is an array, else the same halt naming the file. The routes pass into `derivePage` as `PlanRouteEntry[]` (cast through the type; entries are trusted per the upstream invariant).
- `derivePage` gains a `pagePlan: PlanRouteEntry[] | undefined` parameter (append it after `pageKind`); the deriveCtx construction gains `check`, `pagePlan`, and `pageRoute: page.route !== undefined ? normalizeRoute(page.route) : undefined`. The `args.kind === undefined` call site in `main` passes the parsed routes; nothing else calls derivePage.
- Delete the local `normalizeRoute` function and import it: `import { normalizeRoute, type PlanRouteEntry } from './lib/page-data/projections.ts';` — verify the file's existing import style uses the `.ts` extension (it does: see the derive.ts import).
- Extend the `propBinding` cast union with `{ kind: 'projection'; projection: string }`.
- Header usage block: add `[--page-plan <path>]` and one line describing it (stamped page plan for projection-bound props), matching the file's doc style.

**derive-page-data.ts**
- `CliArgs` + `parseArgs` gain optional `pagePlan` (`args['page-plan']`).
- `runExtract`'s `shared` parameter type gains `pagePlan?: string`; when defined, push `'--page-plan', shared.pagePlan` into the extract args (for every invocation uniformly, template/custom/secondary/status alike — the extractor ignores it where irrelevant).
- The `shared` object in `main` carries `pagePlan: args.pagePlan`.
- Header usage block gains the line.

**build-entry.ts**
- `CliArgs` + `parseArgs` gain optional `pagePlan` (`singles['page-plan']`).
- In the website-lane derivation step, when bound: `deriveArgs.push('--page-plan', args.pagePlan)` beside the other forwards.
- Header usage block gains the line.

Worktree creation commit: 4629f07b964a52f25448f235ce7ccdea74e5368d (lane tip after the wave-1 cherry-picks; projections.ts and the parser branch are present).

## 5. Do-not, reasons and exceptions

- Do not edit derive.ts, projections.ts, or binding-resolution/index.js — they landed in wave 1; a defect you find in them is a mismatch return with evidence, not an edit.
- Do not edit any test, fixture, or the ia-spine plan fixture — the planned tests are A's; a wrong or red-looking expectation returns as a mismatch.
- Do not validate individual plan entries (office/area presence, shapes) — upstream `ia-plan.ts` guarantees the stamped plan's integrity; the extractor validates only the input boundary (file exists, parses, `routes` is an array).
- Do not make `--page-plan` required anywhere, and do not halt when a projection-bound composition lacks it — the criterion's refusal is a per-page `PAGE_DATA_MISFIT` in write mode, emitted by derive.ts, because it must name the page, section and prop. A family-level halt here would break that criterion.
- Never run any `git stash` subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: wave-1 files and tests are untouchable because their behavior is the proof you integrate; entry validation stays at the input boundary because geo-entry integrity is upstream's invariant; the flag stays optional because the refusal design requires per-page misfits; no stash because it is shared; scope changes come back as mismatches.

## 6. Ordered steps

1. Read the three scripts and U2's projections.ts. Edit `extract-template-family.ts` per the change list (criteria 1-3, 6).
2. Edit `derive-page-data.ts` (criterion 4, 6) and `build-entry.ts` (criterion 5, 6).
3. Run the planned extraction test (commands) — it must pass fully now.
4. Run the criterion-4 build-entry test — it must pass. It runs real astro builds; give it time.
5. `bun run hooks:typecheck` — verify no new errors naming your three files (baseline noise pre-exists).
6. Commit your chunk in one commit.

Advisory size: 3 files, under 16 turns plus the slow test.

## 7. Commands

Install dependencies first: `bun install --frozen-lockfile --backend=copyfile`.

```bash
bun test ./.claude/hooks/tests/projection-builder.test.ts ./.claude/hooks/tests/projection-extraction.test.ts --timeout 60000
```

Expected: everything passes (the builder test passed in wave 1 and must stay green — a red here means your extractor edit broke the shared import surface).

```bash
bun test ./.claude/hooks/tests/page-data-build-entry.test.ts --timeout 280000 -t "criterion 4"
```

Expected: 1 pass, 17 filtered out. This spawns real astro builds and can take minutes; run it in the foreground with a generous timeout.

Keep command output through `akrogon run-check --name u3-extraction` / `--name u3-build-entry` and cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Both commands pass, the diff touches only the three owned files, and the commit exists. Report the commit ID, test outputs, wall time of the build-entry run, and these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Implementation report: paged-injection

Base: `debdc6494` — committed head: `155a13096` (10 commits on `paged-injection`).

## What landed

- `context-pages.ts` — sole owner of `PAGE_SIZE=28000`, `PAGE_COUNT=10`, `PAGE_USABLE` (28,000 minus the 129-char fingerprint reserve), fingerprint format, `paginate`/`pageBodies`, `checkFit`, `formatRefusal`, `EXPECTED_WORKER_PAGE_LINES=10`.
- `context-build.ts` — `buildContext` and `buildSlotRender` as pure `BuildResult` functions; plus `resolveHandoffPath`, `skillBuildable`, `buildSeesProjectDir` gates for the validator.
- `inject-context.ts` — CLI only: `--page N` (1..10, exit 2 on invalid), full build without it, `inject-context: reason=...` single-line refusals.
- `validate-handoff-schema.ts` — `handoffPath` on `HandoffValidationContext` (options arg), fit step after all checks when `errors.length === 0` and the file is present: slot invocations fit the `buildSlotRender`, others fit `buildContext`.
- All 72 inject-line SKILL.md files — ten ordered `!` page lines; `make-batch-slots.sh` emits the same.
- `.claude/settings.json` — `"Bash(bun:*)"`.
- `skill-shape-contract.md` + five docs — ten-page ordered loud-abort contract, marker rule deleted, Claude-Code-only sentence.
- Tests: `context-pages.test.ts`, `page-line-contract.test.ts`, `context-paging-walk.test.ts`, `handoff-fit.test.ts`; `slot-render.test.ts` updated to the 10-line worker shape.
- `check-batch-reads.ts` — `git rev-parse` moved lazy so hook-side imports never exec git (it crashed importing hooks on non-git cwd).
- `checksums.json` regenerated as the last hook-tree write.

## Lane fix

- `dev-build-astro` SKILL.md was exactly 500 lines; the ten page lines pushed it to 509 over the scan-skill-shape budget. Dropped the `## Sources` tail (9 lines) and one blank line to return to 500. Commits `006bfc52b`, `155a13096`.

## Commands run (final, in the leaf worktree)

| Command | Result |
|---|---|
| `bun test --isolate` (6 touched test files) | 69 pass, 0 fail |
| `bun run hooks:parity` | 17 pass, 0 fail |
| `bun run contracts:verify` | `contracts: ok` (pre-existing warnings) |
| `bun run hooks:verify` | exit 0 (typecheck + selftest 2000+ + parity + libraries + mojibake + image-prop-wiring) |
| `bun .claude/hooks/scripts/scan-skill-shape.ts` | compliant=92 failures=0 |
| Manual CLI refusal (280,121-char handoff) | exit 1, empty stdout, `inject-context: reason=handoff-over-limit skill=dev-build-astro route=default size=280121 pages_needed=18 max_pages=10` |
| Manual join proof (U1) | pages 1..10 minus fingerprints = build byte-exact; page 10 fingerprint-only; max page 27,995 chars |

## Done-criteria -> evidence

1. Join/size/line-break contract — `context-pages.test.ts` (round-trip, per-page bound, break cuts, off-by-one break) + U1 manual join on `dev-build-astro` (205,944 chars, 8 content pages).
2. Fingerprint lines — `context-pages.test.ts` (pattern, page number, shared sha256, page-past-end fingerprint-only).
3. Refusals — `context-pages.test.ts` (three reason words, ordered), `handoff-fit.test.ts` (validator `reason=handoff-over-limit`), manual CLI run (exit 1, empty stdout, one stderr line).
4. Batch slot render paged — `slot-render.test.ts` (renders via `--render` page lines; worker count refused, unordered-10 refused), `handoff-fit.test.ts` (slot render path).
5. Ten page lines per handoff skill — `page-line-contract.test.ts` (72 skills, ascending 1..10, `bun ` start, `_template` `[skill-name]`).
6. `Bash(bun:*)` in settings — `page-line-contract.test.ts` + manual grep.
7. Static walk — `context-paging-walk.test.ts`: every handoff-skill route, every dispatchable blueprint phase, extension bindings (5 real), 10 fixture batch renders, source-line length walk; 3,001 assertions, no page-10 warnings, deliberate-break verified.
8. Contract wording — `page-line-contract.test.ts` asserts marker sentence gone, no single-`!` claims, ten-page + Claude-Code sentences present.
9. Spine — new tests live under `.claude/hooks/tests/` so `bun run hooks:selftest` runs them in `hooks:verify`; constants single-copy in `context-pages.ts`.

## Known limitations

- Fit step skips when `CLAUDE_PROJECT_DIR` names a different `.claude` tree or the skill is absent at the builder anchor (production-coincident; divergence exists only in copied test roots).
- `context-build.ts` has 2 pre-existing tsc errors outside the hooks program (noted by U5; the hooks tree typechecks clean because the file sits in the skills program — `skills:typecheck` is outside `hooks:verify` scope).
- A slot render over the limit is caught by validation (D6) and by every page line; the worker-count refusal stays inside `--render`.
- `dev-build-astro` SKILL.md lost its `## Sources` tail to fit the 500-line budget — the five citations pointed at contract/boilerplate sections, not unique content.

## Unverified criteria

None. `merge_checks` (`framework:verify`) intentionally not run per skill rules — it runs at merge.

## check.fix — merge-gate repair (2026-10-05)

B's merge attempt rebased the leaf onto `d23c0807cb347bc78ac3ce02cb7631898703d241` (new AKROGON_BASE; resolved head `55aa1b343a18816ff1feef8d57f724e957c95b1d`) and ran `merge_checks` red: `framework:verify` exit 2 — `Cannot find module 'markdown-it'` in `dev-render-satellite` (skills:typecheck TS2307 plus cascading implicit-any, and five renderer test commands) and `Cannot find package 'typescript'` inside the emdash-kit cold-install fixture. `review-B.md` merge entry records failing output.

Cause: the leaf worktree had no `node_modules` at all (worktree created without an install; `node_modules/` is gitignored). Nothing in the leaf diff touches dev-render-satellite, the emdash kit, `package.json` or `bun.lock`, and both packages are declared at both base and head — red with no cause in the diff, so the Shared-context base-run rule applied.

Repair: `bun install` in the leaf worktree (leaf's installation method; 599 packages, no lockfile change, `git status` clean).

Base-run evidence (judgment-gate rule, same command, detached checkout at AKROGON_BASE `d23c0807c`, deps installed first):

- Base `bun run framework:verify`: exit 0, `framework:verify:core` Done in 1746.78s. Log: `/tmp/akrogon-1000/paged-injection-7f79cd3ffe9e/checkfix-runs/base-verify.log`.
- Leaf `bun run framework:verify` at `55aa1b343`: exit 0, `framework:verify:core` Done in 1819.30s, zero `(fail)` lines. Log: `/tmp/akrogon-1000/paged-injection-7f79cd3ffe9e/checkfix-runs/leaf-verify.log`.

Both red scenarios named by the merge findings pass green on the leaf once dependencies are installed: `skills:typecheck` (markdown-it resolves), `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:audit-satellite-network`, `test:satellite-content`, `test:emdash-kit` (typescript resolves inside the cold-install fixture). No commits: the defect was environment state, not repo content. A nit remains relevant for future leaves: `framework:verify` fails opaquely when a fresh worktree skips `bun install`; the merge seat now runs on an installed tree.

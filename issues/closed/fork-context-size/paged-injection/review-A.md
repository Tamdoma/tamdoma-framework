# Review A — paged-injection (check.review)

Base: `debdc6494c03d745c040ae63c22228400b524bb5`
Reviewed head: `155a13096` (`fix(paged-injection): drop one blank line to hit the 500-line budget`)
Diff: 93 files, +2223/−393, 11 commits.

## Verification evidence

- `bun test` on the seven touched/new test files: 359 pass, 0 fail (context-pages, page-line-contract, context-paging-walk, handoff-fit, inject-context, slot-render, validate-handoff-schema).
- `bun run hooks:parity`: 17 pass, 0 fail.
- `bun run hooks:typecheck`: clean.
- Live CLI run, `write-batch` + real handoff: full build 65,448 chars; `--page 1` = 27,871 chars body (28,308 bytes emitted); pages 1–3 carry content, pages 4–10 are fingerprint-only; every page ends `<!-- tamdoma-context page N of 10 length=65448 sha256=147301… -->` with one shared hash. `wc -c` per page: 28308/28081/9933 then 122–123 fingerprint-only.
- `settings.json` contains `Bash(bun:*)`; `_template/SKILL.md` carries the ten strict `--page N` lines; `make-batch-slots.sh` emits the strict `--render <slot>` ten-line shape.
- AREA.md path sweep from repo root: all named paths exist (inject-context, replay-injection, batch-lane, check-batch-reads, skill-shape-contract, repo-paths, _shared/subroutines/README, secret-env).
- `checksums.json` contains entries for all four new test files plus validate-handoff-schema changes; regenerated last in commit order.
- `Test-Change:` trailers present on both commits that touch existing test files (slot-render.test.ts, pretool-skill-baseline.json fixture), each citing the contract source. Trailer rule satisfied.
- `replay-injection.sh` greps `^!\`` lines and evals them — still works against the ten-line shape.
- Validator fit step: gates verified — runs only when `errors.length === 0`, `context.handoffPath` set, `buildSeesProjectDir()` true, real file exists, and `skillBuildable`; slot invocations route through `buildSlotRender` with `errors.push(reason)` verbatim; refusals are the `reason=` lines. Fixture update (spec_path added to slot work items) matches `batch.reads.create: [spec_path]` on write-batch — cited source is real.

## Done-criteria trace

1. `--page N` paging, cut-before-overflow, fingerprint, byte-exact join — `paginate`/`pageBody` + context-pages.test + live run. Met.
2. Handoff raw > 10×28,000 refuses before emit — `checkFit` on `handoffText` + handoff-fit.test oversize case. Met.
3. Refusal = one structured stderr line, exit 1, empty stdout, `reason=` + lane — `formatRefusal` + tests (context-pages, slot-render). Met.
4. Ten ordered `--page` lines in every SKILL.md — page-line-contract.test walks all skill dirs, ascending 1..10, strict shape. Met.
5. `--render <slot>` paged identically — buildSlotRender + updated slot-render.test + make-batch-slots.sh. Met.
6. Validator dispatch-time fit check — U5 block + handoff-fit.test (7 tests incl. skip gates). Met.
7. Static walk over routes/blueprints/extensions/batch fixtures — context-paging-walk.test (5 tests, all pass). Met.
8. `Bash(bun:*)` + docs reworded + `BEGIN INJECTED LIBRARIES` removed — settings + contract + orchestrator/invoke-contract/handoff-schema/AREA/kit-quickref diffs; contract test asserts the marker is gone. Met.
9. Checksums regenerated after all changes — verified entries present, committed last. Met.

## Findings

No Fixes.

### N1 — `section` helper return type lies (context-build.ts:195)

`const section = (title, file): BuildResult | null` falls through with no return, so it actually returns `undefined`. Runtime is fine (every caller truthiness-checks `r`), but `tsc --strict` reports `error TS2366` at line 194. No shipped typecheck sees it: the file is loaded only through `require()` in validate-handoff-schema, so it sits outside both `hooks:typecheck` and `skills:typecheck` programs. Deferred: zero behavior consequence today. Promotes to a Fix if context-build joins a tsc program or a caller ever distinguishes `null` from `undefined`. One-word repair: widen the annotation to `BuildResult | null | undefined` or add `return null`.

### N2 — PAGE_SIZE counts JS chars; emitted bytes can exceed 28,000

`PAGE_SIZE = 28000` bounds `page.length` (JS chars). UTF-8 bytes can exceed the budget: measured page 1 emitted 28,308 bytes. The brief specifies the platform limit as 28,000 characters per the P1/P7 probes, so the implementation matches the spec. Promotes to a Fix if the platform `!`-line limit is byte-based: then a CJK- or emoji-heavy page silently truncates and the fingerprint (which the fork never validates anyway) cannot help. Would need a real over-byte page to confirm consequence.

### N3 — `line-over-page` boundary off by one

`checkFit` measures `lineEnd - start` where `lineEnd` includes the newline; a line of exactly PAGE_USABLE (27,871) content chars + `\n` is refused even though it can occupy a full body with the newline starting the next page (identical to the test's own 27,870-char case at one char longer). Fails loud, never silent; reaching exactly the boundary with real content is implausible. Deferred as over-strict by one char. Promote if real injected content hits exactly 27,871 + `\n`.

### O1 — Observation: dev-build-astro `## Sources` tail deleted

To hold the 500-line SKILL.md budget after gaining nine page lines, the worker deleted the `## Sources` tail (five citations: Astro docs, Astro Islands, content collections, build assets, images). Contract-compliant — the alternative (a budget exemption) would have been worse — but it is real content loss inside the skill. Flagging so the checker knows it was a deliberate, reported trade (commit 006bfc52b), not an accident.

## Verdict

`nits` — all nine done-criteria verified against tests and live runs; no Fixes.

## Re-check after check.fix — 2026-10-05 (slot A)

Prior reviewed head: `155a13096`. Rebased head (merge moved AKROGON_BASE to `d23c0807c`): `55aa1b343`. Inspected only the repair range `0bdd0e8a5..55aa1b343` (F1–F4 commits) plus the check.fix repair report.

### Findings re-verified

- F1 (`deliverySkill`): `handoff-schema.ts` passes the actual `invocation.skillName` as `deliverySkill` while schema validation keeps the resolved worker identity; `validate-handoff-schema.ts` selects `buildSlotRender` whenever `fitSkill` (delivery ?? invoked ?? handoff) is a slot. Claimed and unclaimed slots both fit the delivered render; non-slot paths unchanged (fall through to `buildContext`). Other `createHandoffValidationContext` callers (validate-handoff script, fixtures) pass no `handoffPath`, so the fit step stays gated off. Correct.
- F2: page-line gate classifies by `argument-kind` frontmatter plus `_template`; `page-line-missing.test.ts` proves complete removal from write-batch turns the gate red in a child process with source restored in `finally`. Correct.
- F3: `context-page-cli.test.ts` runs the real CLI ten times for a real route (dev-build-astro) and a real slot render (write-batch): per-page size bound, exact fingerprint lines, byte-exact join. Correct.
- F4: prose wording gates removed; the fixed-reference marker absence check remains (literal string, permitted). `settings.json` and emitted-shape checks remain executable. Correct.
- My check.fix repair: merge-gate red traced to absent `node_modules` in the leaf worktree (no leaf-diff cause); base-run rule applied — `bun run framework:verify` exit 0 on detached base `d23c0807c` and exit 0 on leaf `55aa1b343`, zero `(fail)` lines. Logs: `/tmp/akrogon-1000/paged-injection-7f79cd3ffe9e/checkfix-runs/{base,leaf}-verify.log`.

### N1–N3 status

Unchanged, still deferred. N3 (boundary line of PAGE_USABLE + newline refused) has no realistic source; N2's byte-vs-char concern unproven; N1's type lie invisible to shipped typechecks. B's repairs did not touch these areas.

### Verdict

No new defects introduced by the repair diff. All recorded Fixes verified repaired with test-first commits and `Test-Change:` trailers. `ready`.

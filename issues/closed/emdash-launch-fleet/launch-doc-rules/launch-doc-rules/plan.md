# Plan: launch-doc-rules

## Decisions

- **D1 — Delete the preflight brand-file block in one piece.** `runLaunchPreflight` in `.claude/skills/dev-build-emdash/scripts/launch-core.ts` loses the whole block at :218-233 (`brandDir`, `brandFiles`, `hasLogo`, `hasFavicon`, both halts) and the `readdir` import at :30, which nothing else uses (its only use is the deleted block). Nothing replaces it: `collectConvertFitFindings` already runs after the block's old position and already owns `logo.src` under `/images/brand/` and `favicon.svg|png` (`convert-fit.ts` `brandFileFindings`).
- **D2 — The header docstring follows the deletion.** The docstring clause at :14 "halts naming the missing role and dir when public/images/brand/ lacks logo.* or favicon.*" is removed as part of the owned logo block; the same sentence's convert-fit clause already covers the surviving brand rule. No other docstring wording changes.
- **D3 — The AC1 brand test asserts convert-fit's shape.** As committed (44d39ba005): a missing `logo.src` file halts with `BRAND_FILE_MISSING` exactly once and no absolute `brandDir` path (the deleted check was the only writer of that message, so the outdated assertions change with the decision as their reason); a renamed `brandmark.svg` logo passes preflight whole; a missing favicon halts with `BRAND_FILE_MISSING` once, no `brandDir`. Test name unchanged.
- **D4 — The go-live-ready doc test drops only the catalog row assertions.** As committed (44d39ba005): the `launch/go-live-ready` row lookup, `toBeDefined`, and `registry_path` row assertions plus the now-dead `skillDoc` read are deleted; the three `go-live-ready.md` assertions stay. The test name drops "and lists it in SKILL.md" since it no longer asserts that; the criterion filter `go-live-ready doc` is untouched.
- **D5 — No doc text outside the owned surface changes.** `subroutines/launch/launch-preflight.md`'s description "Check registry keys, brand files, …" stays true (convert-fit still checks brand files inside the same run); `subroutines/convert.md`'s `BRAND_FILE_MISSING` row already documents the surviving rule. Docs checklist: no agent or human doc is affected by this leaf; the launch-core.ts docstring edit of D2 is part of the owned code surface, not a doc.
- **D6 — Preflight ordering is unchanged otherwise.** Env-name checks keep running before the fit check; the import guard keeps running first. The fit check becomes the first brand-touching validation with no reordering of the surrounding blocks.

## Read-first

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — the block to delete (:218-233), the import line (:30), the docstring (:8-27).
- `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `brandFileFindings` (:197-230): the surviving one rule; its `path` is the project-relative `src/data/shared/site-chrome.json`, its details name `public/images/brand/...` relative paths, never the absolute brand dir.
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` — AC1 brand case as committed; `setupCompleteFixture`; other cases exercise the same harness and must stay green.
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — the go-live-ready doc case as committed (:1183).
- `.claude/skills/dev-build-emdash/test/fixture/src/data/shared/site-chrome.json` and `test/fixture/public/images/brand/` — `logo.src` `/images/brand/logo.svg`, both files present.
- `.claude/skills/dev-build-emdash/subroutines/launch/go-live-ready.md` — the doc the criterion-2 test reads.
- `.claude/skills/dev-build-emdash/subroutines/launch/launch-preflight.md` — read to confirm no wording debt (D5).
- `learnings/LESSONS.md` — read at planning; no lesson's mechanism touches this leaf (the async-expect and miniflare lessons concern browser/promise and workerd machinery absent here; bun:test assertions in these files are already try/catch-shaped).

## Interfaces

No new or changed interface. `runLaunchPreflight`'s input, result and halt codes are unchanged; one halt detail string disappears with the behavior. `collectConvertFitFindings` is untouched.

## Checklist by wave

Every wave holds exactly one unit: the run is serial-solo and A implements the plan itself with no workers. Tests are already committed (44d39ba005) before any product code; implementation is the product edit only.

### Wave 1

**U1 — delete the brand-file block.** Owns: `.claude/skills/dev-build-emdash/scripts/launch-core.ts`. No shared test resource, no prerequisites.
1. Delete the block :218-233 (comment line through the `hasFavicon` halt) in `runLaunchPreflight`. → criterion 1
2. Delete `readdir` from the `node:fs/promises` import at :30. → criterion 1
3. Delete the docstring clause at :14 per D2. → criterion 1
4. Rerun the criterion proofs below; then `akrogon verify` (`cheap`) at implement end.

## Verification — criterion proofs

The brief names no whole-suite requirement; proofs are the leaf's own tests. `checks` (`cheap: bun run framework:verify:cheap`) runs through `akrogon verify` at implement end. The configured `test:emdash-launch` script exists at AKROGON_BASE 3349fa3e73 but is wired into no verify lane; the criterion proofs below are one direct invocation of the product test files each, as the brief names them.

| Criterion | Proof command | Observation: boundary, before → after, failure it catches | Size | Rerun trigger | Red evidence recorded at planning |
|---|---|---|---|---|---|
| 1 (no logo finding for renamed logo; convert-fit's finding once for missing files) | `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` | The real preflight over the copied real fixture project: before, a missing logo halts `logo file missing: <absolute brandDir> needs logo.*` inside preflight before convert-fit ever runs, and a `brandmark.svg` logo halts the same way; after, the missing logo surfaces once as convert-fit's `BRAND_FILE_MISSING` (project-relative path, no absolute brandDir), the renamed logo passes preflight whole, the missing favicon surfaces once as convert-fit's finding. Catches a reintroduced filename rule, a duplicated finding, or a broken convert-fit wire. | seconds | Any edit to `launch-core.ts` preflight flow or to `brandFileFindings` in convert-fit.ts | `red-c1-brand-base-product` exit 1 — the base product defect itself is the violation, so no temporary edit was needed or made: `LAUNCH_PREFLIGHT_FAILED: logo file missing: … needs logo.*` where `BRAND_FILE_MISSING` is required (`implementation/check-red-c1-brand-base-product-1795885562190-1183771.log`); `red-c1-favicon-mutation` exit 1 — temporary edit deleting only the logo regex halt (discarded): logo sub-cases pass, favicon sub-case fails with the old halt, proving the favicon assertions discriminate (`implementation/check-red-c1-favicon-mutation-1795885603905-1192381.log`) |
| 2 (`-t "go-live-ready doc"` passes; fails on main) | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` | The real doc file read by the real test: before, red on main because `skillDoc` holds no row containing both `launch/go-live-ready` and `project_path` since e52c065536 dropped the inputs cells; after, green with the three doc assertions only. Catches the doc losing its `registry_path` declaration or `--email-ready` run line. | seconds | Any edit to `subroutines/launch/go-live-ready.md` or the `--email-ready` CLI flag | `base-c2-goliveready-red` exit 1 on the pre-rewrite test — the #911 defect itself, `expect(received).toBeDefined() Received: undefined` at :1194 (`implementation/check-base-c2-goliveready-red-1795884923850-665218.log`); `red-c2-doc-mutation` exit 1 — temporary edit rewriting `--email-ready` to `--email-check` in the doc (discarded): the rewritten test fails, proving the surviving assertions are not vacuous (`implementation/check-red-c2-doc-mutation-1795885591846-1189679.log`); `green-c2-rewritten-on-base` exit 0 confirms the rewritten test passes on the unmodified tree as required (`implementation/check-green-c2-rewritten-on-base-1795885566668-1184613.log`) |

At implement end: rerun both proof commands green on the committed head, then `akrogon verify` (`cheap`).

## Condition audit (decision × done-criterion condition tracing)

- **D1 × C1 "raises no logo finding" for the renamed logo.** Trace: `logo.src` flows site-chrome.json → `brandFileFindings` existence check → fit findings → the single refusal. The only component that could produce a *logo* finding is convert-fit (once D1 lands, the filename information `readdir(brandDir)` no longer exists anywhere in preflight, so a second logo finding is unrepresentable). Cases: the positive renamed-logo sub-case fails under the violation — red on the base product (the defect itself) in `red-c1-brand-base-product`, run where the decision's kept state lives (the same in-process preflight invocation as the allow case).
- **D1 × C1 "convert-fit's finding and no second launch finding".** Trace: missing `logo.svg` → preflight order — with the block deleted, `brandFileFindings` is the first and only brand validation; the `BRAND_FILE_MISSING` count assertion (exactly 1) fails on any duplicated finding, and `not.toContain(brandDir)` fails on any reintroduced absolute-path halt. Red: `red-c1-brand-base-product` (base product emits exactly this violation).
- **D1 × C1 favicon sub-case.** Trace identical through `brandFileFindings`' favicon branch. The base-product red run never reaches this sub-case (it fails at the first assertion), so the violation was shown by the temporary edit deleting only the logo halt while keeping the favicon halt: the favicon sub-case failed with `needs favicon.*` where `BRAND_FILE_MISSING` is required (`red-c1-favicon-mutation`), and the edit was discarded before the test commit. A count over passing cases was not used as proof for any of the three.
- **D4 × C2 "the doc test still guards the doc".** The remaining assertions could be vacuous after the row deletion; the temporary `--email-check` edit shows the rewritten test red when the doc loses the run line (`red-c2-doc-mutation`), discarded before the test commit.
- **D2/D5/D6** state no freshness, retry or refusal condition a criterion names: no cases owed beyond the above.

## Implementation notes

- The design owns "preflight logo block and import only" for `launch-core.ts`; the header docstring clause at :14 narrates the deleted halt in the file's own contract paragraph, so it is part of the same surface and is edited with it (D2). Nothing else in the docstring changes.
- No conflict between brief and design: both delete, neither adds a check, and the brief's parenthetical instruction to change the outdated AC1 assertions is what the design's interpretation line states.

## Open limitation

- `test:emdash-launch` is wired into no `framework:verify` lane, so `akrogon verify` does not run these files; the criterion proofs must be rerun by their own commands. Wiring the lane is outside this leaf's owned surface.

## Human-only blockers

None. No credential, grant or env input is needed: `akrogon status` shows no `Missing:` lines, every proof is a local deterministic command, and the tests pin their own `TEST_EMDASH_*` env values in-process.

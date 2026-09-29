# Brief U6: land the network-spread e2e case with review fixes

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-geometry-u6`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/variant-geometry/plan.md` (see D6, N2)

## 1. Goal

Land U2's preserved fixture-network distinct-pairs case (commit `859b338d0`, in this repo's object store) with B's review fixes. Delivers the AC5 test.

## 2. Numbered acceptance criteria

- E1: The `network spread: four fixture sites render with distinct (header_nav, hero) pairs` case from `859b338d0` is applied onto `test/run-render-sites.test.ts` (`git cherry-pick -n 859b338d0` applies cleanly; the file is unchanged since base).
- E2: The `renderer_version` assertion is version-agnostic: import `RENDERER_VERSION` from `../scripts/render-sites` and compare against it instead of the hardcoded `"1.0.1"`, so the case passes both before and after the 1.0.2 freeze.
- E3: The markup smoke assertion holds for every possible spread: only variants that emit a variant class may be asserted by class (`brand-center`, `nav-minimal`, `hero-split`, `hero-plain`); `brand-left` and `hero-lede` emit none, so assert those structurally (nav present/absent for header; `.hero-side` present/absent and lede `p.lede` present/absent for hero) per the `render-page.ts` markup. Read the markup; do not guess.
- E4: `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "network spread"` passes and `-t "renders all sites"` still passes.
- E5: Only `test/run-render-sites.test.ts` is touched; no runner, source, or fixture changes.

## 3. Read-first list

- Plan D6, N2; `test/run-render-sites.test.ts` (`runChild`, `siteDir`, the neighboring `renders all sites` case)
- `scripts/render-page.ts` (`headerModule`, `heroModule` — which variants emit which classes)
- `scripts/render-sites.ts` (`RENDERER_VERSION` export)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `test/run-render-sites.test.ts` only. Chunks that must land first: U5's re-record (on lane HEAD). Shared resources: none. Consumed output: case source from object-store commit `859b338d0` (`git show 859b338d0` to inspect).

Needed interfaces: `runChild("network-spread")` result shape; assignment files at `<runRoot>/seo/satellite-network/fixture-network-2026-q1/<site>/07-build/variant-assignment.json`; dist at `.../07-build/dist/index.html`.

## 5. Do-not, reasons and exceptions

- Do not change `render-fixture-run.ts` or any source/fixture file: the case reads artifacts off the run root per N2. Exception: none.
- Do not weaken the distinct-pairs or comparison assertions. Exception: none.
- Do not touch the version bump or freeze: U7 owns them in parallel. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: the parallel freeze unit owns all version state and the runner is frozen; the only way past any exclusion is a revised brief from B.

## 6. Ordered steps

1. Inspect `859b338d0` and apply it with `git cherry-pick -n`; confirm only the owned file is staged (E1).
2. Apply the E2 version-agnostic fix and E3 structural assertion fix; verify against `render-page.ts` markup (E2, E3).
3. Run E4 gates (E4).
4. Run section 7 commands; verify `git status` shows only the owned file; commit only it.

Advisory size: 1 file, under 8 turns; the E4 gates are slow, run each once.

## 7. Commands

Run in the worktree. First `bun install`. Then with the base exported:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "network spread"
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renders all sites"
```

## 8. Done-when, evidence and report

Done when E1-E5 hold with pasted green E4 runs and the commit touches only the owned file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

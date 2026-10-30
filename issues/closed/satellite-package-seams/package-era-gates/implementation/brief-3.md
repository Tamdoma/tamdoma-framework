# Worker brief 3 — package-era-gates U3

## 1. Goal

Plan decision D3: `renderSites`' non-dev homepage-design pre-pass validates only sites whose resolved renderer is below `PACKAGE_MIN_RENDERER`; package-era sites with a legacy `05-design-system/homepage-design/` folder build past it.

## 2. Numbered acceptance criteria

1. In `renderSites` (`scripts/render-sites.ts`), inside the `if (!devSource)` homepage-design loop, the resolved version is read once at the loop top and package-era sites `continue` before `hasHomepageDesign` is consulted.
2. Pooled legs are unchanged: a site resolving below `DESIGN_MIN_RENDERER` still halts `DESIGN_VERSION_UNSUPPORTED`; a pooled site with unresolvable bindings still halts `DESIGN_BINDING_UNRESOLVED` (via `resolveHomepageDesign`, which writes `binding-repair.json`).
3. Planned test case passes: `criterion 4` in the `package-era gates` describe of `test/photo-gate.test.ts` (committed at HEAD) — package site builds audited, pooled sites halt as before.
4. The loop's ordering comment stays truthful: update it to note the pre-pass is pooled-only now.

## 3. Read-first list

- Worktree: `/home/ivan/.akrogon/worktrees/framework/package-era-gates-u3` (edit only here).
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — the `if (!devSource)` homepage-design pre-pass loop (search `hasHomepageDesign`), `PACKAGE_MIN_RENDERER`, `versionLt`, `versionBySiteId`.
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — `DESIGN_MIN_RENDERER`, `resolveHomepageDesign`, `loadDesignFacts` (reference only).
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` `describe("package-era gates")` criterion-4 test (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `scripts/render-sites.ts`. Shared test resource: none. Lands after: nothing — wave 1.

Change: the loop currently reads `const rendererVersion = versionBySiteId.get(siteId) as string;` after `hasHomepageDesign`. Move it to the loop top and add `if (!versionLt(rendererVersion, PACKAGE_MIN_RENDERER)) continue;` before the design check. One- to three-line diff.

## 5. Do-not, reasons and exceptions

- Do not edit test files — a wrong or red planned test is a mismatch returned to A.
- Do not touch `photo-gate.ts`, `favicon-assign.ts`, `site-dist.ts` — sibling units own them.
- Do not move the gate outside `!devSource` or change the site-package pre-pass that follows; `dev_source` keeps validating inside the pipeline.
- Do not delete the legacy homepage-design folder or alter `resolveHomepageDesign`.
- Do not run `akrogon verify` or `checks` — A owns those.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A.

Restated: the exceptions above are a revised brief from A and nothing else.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Make the loop-top change.
3. Run the command in section 7.
4. Commit your chunk in the worktree with a conventional message.

Advisory size: 1 file, under 15 turns.

## 7. Commands

Run in `/home/ivan/.akrogon/worktrees/framework/package-era-gates-u3`:

- `akrogon run-check --name u3-peg4 -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "ignored legacy design"`

It builds its own fixture network and runs one audited frozen-bundle render (~3-6 min). Report the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

PEG-4 green, one commit on detached HEAD; then fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief 10 (rev 2, 2026-09-28): render fixture consistency + freeze 1.1.0

Rev 2 supersedes rev 1 after the u10 mismatch: recorded weave bodies cover a
superseded page set (0.6.0 re-rolled all seeds), so rev 1's in-place re-record
is impossible without model re-authoring. Rev 2 keeps recorded fixtures
untouched and makes `buildFixtureSites` emit render-consistent inputs in the
run root only. `test:satellite-fixture-network` stays red on recorded-model
divergence (accepted limitation, follow-up re-record leaf); this unit only
reports the stage reached.

## 1. Goal

Land plan D9-freeze: consistent render inputs, `RENDERER_VERSION` 1.1.0,
frozen 1.1.0 with recorded expectations, refreshed 1.0.0 expectations, render
suites green. Prerequisites: briefs 1–9 landed.

## 2. Numbered acceptance criteria

- AC1: `fixture-ctx.ts buildFixtureSites` yields render-consistent inputs,
  run-root only (no recorded fixture touched): strip authored trailing
  `<footer>` blocks from the copied bodies; synthesize minimal deterministic
  covering bodies (valid frontmatter + link-free prose) for every sitemap slug
  lacking a page. Only `record-expectations.ts` and `render-fixture-run.ts`
  consume this builder (both render skill).
- AC2: `RENDERER_VERSION` + `modules.json` → `1.1.0`; `freeze-renderer.ts` run
  after AC1 (freeze is the last write to the render tree); `renderers/1.1.0/`
  + `test/fixtures/renderer-expectations/1.1.0.json` exist.
- AC3: `renderers/1.0.0/` byte-identical (no entry in `git status` or diff).
- AC4: `test/fixtures/renderer-expectations/1.0.0.json` refreshed via
  `bun test/record-expectations.ts --record 1.0.0` (1.0.0 bundle rendering
  current inputs; bundle bytes untouched). Rationale: expectations pin
  (inputs → outputs) per bundle; inputs moved with the 0.6.0 fixture config,
  so the golden is re-recorded with the same frozen bytes. Report old vs new
  hashes.
- AC5: all green: `bun run test:renderer-expectations` (default verify over
  both versions + both scenarios), `bun run test:render-satellite`,
  `bun run test:renderer-colour`.
- AC6: report the `test:satellite-fixture-network` stage reached with exact
  output (expected: fail at per-site-audit on recorded-model divergence).
  Do not touch workspace recorded fixtures to chase it.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`
  (`buildFixtureSites`)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts`
  (record/verify/scenario flows)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/dev-render-satellite/`):

- `test/fixture-ctx.ts` (AC1).
- `scripts/render-sites.ts` (`RENDERER_VERSION` only), `modules.json` (AC2).
- `renderers/1.1.0/` (freeze-generated, never hand-edited),
  `test/fixtures/renderer-expectations/1.1.0.json` (new) and `1.0.0.json`
  (AC4 refresh).
- Test updates the render suites need (AC5).

Render input contract per site: `03-ia/sitemap.json` (fresh, real),
`02-schema/schema.json` (fresh, real), `04-content/pages/<slug>.md` for every
sitemap slug (AC1), `04-content/link-plan.json` 0.2.0 (fresh, real),
`06-images/slot-plan.json` (fresh, real), `01-persona/persona.json` (fresh).

Chunks that must land first: briefs 1–9. Consumed by: brief-8 (e2e).

## 5. Do-not, reasons and exceptions

- Do not touch workspace recorded fixtures (`fixture-network/**`) or any
  skill outside dev-render-satellite. Exception: a revised brief from B.
- Do not hand-edit `renderers/` outputs or expectations JSON: freeze/record
  only. Exception: none.
- Do not weaken a suite assertion to green. Exception: none.
- Do not chase AC6 past reporting: fixture-network is accepted red.
  Exception: a revised brief from B.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: render skill only, generated-only outputs, no weakened
  assertions, AC6 is report-only — mismatch, not improvisation, when reality
  disagrees.

## 6. Ordered steps

1. AC1 builder change; prove consistency by rendering all 4 sites with
   current source in a temp run root.
2. Bump + freeze (AC2, AC3).
3. Refresh 1.0.0 golden (AC4); record old/new hashes.
4. Render suites (AC5); fixture-network stage probe (AC6); section 7 command.

Advisory size: about 6 files + generated trees, under 30 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus the AC5/AC6 suite runs and targeted `bun test ./…` paths. Never the full
suite.

## 8. Done-when, evidence and report

Done when AC1–AC6 hold with pasted command results and old/new golden hashes.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

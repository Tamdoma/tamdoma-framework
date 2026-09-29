# Brief-9: variant assignment implemented-modules + spread (#16)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay`. Brief path: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/brief-9.md`.

## 1. Goal

Fix blocker #16 in-branch per operator decision: variant assignment
must only draw modules the renderer implements, and must give every
site pair a distinct `(hero, columns)` combination; if the pool
cannot cover the site count, fail at plan with a clear error.

## 2. Numbered acceptance criteria

- AC1: `hero-lede` (assigned in the wild but with no render case in
  `render-page.ts`: only `hero-split`/`hero-plain` render) is either
  dropped from the drawable pool or implemented, consistently in
  assignment + renderer + module inventory. Proven by a test
  enumerating every drawable module against a render case.
- AC2: for the 4-site fixture network, assignment emits pairwise
  distinct `(hero, columns)` combos. Proven by a test running the
  real assignment over the fixture config (or the closest existing
  assignment-test seam).
- AC3: a pool/site-count combination that cannot cover all pairs
  fails at plan time with an error naming the shortage (not a
  downstream P2 surprise). Proven by a test with an exhausted pool.
- AC4: existing assignment/renderer/plan suites green.
- AC5: section-7 command passes.

## 3. Read-first list

- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`
  (`VARIANT_SLOTS`, pool tables, the draw + network-spread logic).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`
  hero cases (~line 266 `hero-split`, ~line 281 `hero-plain`; no
  `hero-lede` case) — the implemented set.
- The plan-side caller that runs assignment (slot-planner /
  network-plan) — where the AC3 failure must surface.
- Existing assignment tests (extend them; find via the module's
  test file).
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

1. Assignment module pool: reconcile drawable heroes with rendered
   heroes (drop unimplemented `hero-lede`, or implement it in
   render-page.ts + styles — worker picks the smaller honest
   option and records why; either way the module inventory, if one
   exists, stays consistent).
2. Spread rule: pairwise-distinct `(hero, columns)` per network,
   with a plan-time halt naming the shortage when uncovered
   (message must name pool size vs site count).
3. Tests for AC1-AC3 in the existing assignment test file(s).
4. If `hero-lede` is implemented (not dropped), its styles + freeze
   implications must be handled — prefer dropping unless
   implementation is clearly smaller; record the call.
5. No other files. No renderer release in this brief (brief-7 owns
   the freeze; if this brief changes rendered bytes, say so
   explicitly in the report so B orders a re-freeze).

## 5. Do-not, reasons and exceptions

- Do not recalibrate P2, touch the audit, or redesign spread
  beyond the decided rule (distinct pairs + plan-time failure).
  A better design is a mismatch with evidence. Only a revised
  brief from B authorizes a change.
- Do not freeze a renderer or hand-edit frozen dirs (brief-7 owns
  the release; flag byte changes instead). No exception.
- Do not run the live replay or any `claude -p` session. No exception.
- Restated: pool truth + spread rule + plan halt + tests. Only a
  revised brief from B authorizes a change.

## 6. Ordered steps

1. Read assignment + render cases + plan caller; reproduce the
   collision (same combo twice) and the unimplemented draw in
   tests first (red). (AC1-AC3 red)
2. Implement pool fix + spread + halt; tests green; existing
   suites green.
3. Section-7 command; paste results.

Advisory size: 3-4 files, under 20 turns. Work clearly beyond it
returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree:

```bash
AKROGON_BASE=9656ff4f29f7a5e6b7986932bbb75f18adf1c9a2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted assignment/renderer test commands for red/green
evidence. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output and a
passing section-7 run. State explicitly whether rendered bytes
changed (re-freeze needed) or not. No end-to-end artifact is owed
by this brief. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Review A: deployed-persona-keep

Base `6e35a47d87923b895ca84898d4b6f997bd4bab1c`, reviewed head `667b457d05a1ee355b8b6ea2561e56491259b1de` (two commits: red tests `10afa4bd3`, implementation `667b457d0`). Blind initial review; B's review unread.

## Verification evidence

- `akrogon verify` green on the reviewed head: `verify leaf 667b457d05a1ee355b8b6ea2561e56491259b1de: green`, `verify cheap: 0 implementation/check-cheap-1792584952459-3685405.log` — runs `test:satellite-network-plan` (43/43 incl. T1–T5) on a fresh checkout.
- Targeted proof run on head content: `check deployed-persona-keep-tests: 0 implementation/check-deployed-persona-keep-tests-1792584896958-3652953.log` (6/6 incl. the `trailing 1.1.0 peer` criterion-3 carrier).
- Diff inspected in full (`git diff 6e35a47d8..HEAD`): `network-plan.ts` +73/-12, `SKILL.md` one line, tests +131.
- Docs: `SKILL.md` sentence verified against the code (staging source, halt codes, reservation timing all accurate). Repo-wide grep for other pages describing persona redraw on update found none; `design-bootstrap-image-slots` docs consume `persona_id`, which the keep preserves. No `AREA.md` in the diff.
- Proof mapping: `implementation/report.md` runs the plan's named commands; the `./`-prefix on the bun test path matches the corrected form used at planning; no planned test skipped or filtered.

## Findings

### Fix

- **F1 — the kept-cell check ignores `temperament`.** `network-plan.ts` (kept branch, `PLAN_DRAW_MISMATCH` guard) compares `persona_id` and `brand_archetype` only, but `PersonaCell` = `{persona_id, brand_archetype, temperament}`.
  - Realistic source: an operator edits `temperament` inside a recorded/deployed persona (the whole leaf exists because recorded artifacts diverge from current draws; snapshot artifacts are operator-editable files under `deployed/<site>/revisions/`).
  - Consequence today: criterion 2's recorded-cell disagreement goes undetected — `persona_id`+`brand_archetype` still match, so the keep proceeds and the tampered `temperament` enters the config-order `blacklist`; every later affected site draws under a blacklist the preview did not use and halts `PLAN_DRAW_MISMATCH` naming itself (or the run silently completes with the divergent cell when the kept site is last). The halt lands on the wrong site or not at all.
  - Criterion hit: brief criterion 2 — the recorded persona's cell must equal the preview cell; a temperament divergence is a cell disagreement and must halt naming the kept site. The drawn-site path is unaffected by adding the field (its temperament always matches), so the fix is one condition.

### Nits

- **N1 — `personaLogPath` live fallback can `ENOENT`.** A snapshot covering `persona.json` but not `persona-log.json` falls back to the live artifact path; a site root missing the log throws a raw ENOENT. Deferred: `publishSnapshot` copies the whole site tree and every planned site writes the log, so no reachable path produces the combination today. Promote if a producer ever ships personas without logs.
- **N2 — pre-scan/preview snapshot races.** `keptPersonas` and `draw.snapshot` come from two `currentSnapshot` reads; deleting or republishing a snapshot between them gives a kept site `snapshot === null` (drift silently skipped) or a non-kept affected site drift-checked against a newer tree (still conservative). Deferred: requires an operator mutating `current.json` mid-run; outcomes stay safe.

## Verdict

`fix` — F1 is a criterion-2 scenario that passes undetected today.

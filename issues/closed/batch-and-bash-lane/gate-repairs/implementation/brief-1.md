# Brief 1: shared gate-repairs adapter module

## 1. Goal

Create `.claude/skills/_shared/scripts/gate-repairs.ts` (plan D1, D2, D4, D10): the single findings-to-envelope adapter all six gate routes use. Later briefs depend on its CLI and function shape, so match them exactly.

Route table (route key is the blueprint phase name = `handoff.phase`):

| Route key | Kinds |
|---|---|
| `content-writing-verify` | `missing_sections`, `violations` |
| `content-quality-check` | `violations` |
| `development-foundation-verify` | `missing_fields` |
| `development-render-verify` | `failing_checks` |
| `mockups-impeccable-audit` | `functional`, `distinctness` |
| `composition-maps-impeccable-audit` | `missing_slots` |

## 2. Numbered acceptance criteria

1. `emit` with a `fail` findings file writes the envelope `{blueprint, output_dir, units_per_batch, gate_handoff_id, repairs: [{unit_id, path, kind, items, ...passthrough}]}` naming exactly the failed units.
2. A `pass` verdict writes `repairs: []`; a `halt` verdict prints `HALT_NOOP`, exits 0, and leaves any prior file at the target path untouched.
3. A finding whose kind is outside its route's set exits 1, prints `UNMAPPABLE_FINDING:<route>:<code>:<unit>` on stderr naming the finding, and writes no file.
4. Ad-hoc `tsc --noEmit` on the new file is clean (it sits outside `hooks:typecheck` scope, like `batch-lane.ts`).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/batch-lane.ts` (repair envelope read, `resolveOutdir`/`resolveCap` semantics, error style; copy its CLI shape)
- `issues/open/batch-and-bash-lane/batch-lane-module/design.md` ("CLI and data contract" envelope example)
- Pattern to copy: `batch-lane.ts` `fail()` plus `main()` exit-code convention (0 ok, 1 failure, 2 usage).

## 4. Change list and needed interfaces

- New file only: `.claude/skills/_shared/scripts/gate-repairs.ts`.
- Findings input: `{gate_handoff_id: string, blueprint: string, route: string, verdict: 'pass'|'fail'|'halt', output_dir: string, units_per_batch?: number, findings: Array<{unit_id: string, kind: string, items: string[], path: string} & Record<string, unknown>>}`. Validate: non-empty `gate_handoff_id`, known route, non-empty `unit_id`/`kind`/`path` per finding, `items` a non-empty string array on fail. `code` for criterion 3 is the finding's kind value when it is the unmappable part, else the finding's `code` field when present.
- `mapFindings(route, findings)`: pure, returns the envelope object or throws `UnmappableFinding {route, code, unit_id}`. `output_dir` passes through verbatim; `units_per_batch` passes through when present.
- CLI: `gate-repairs.ts emit <findings.json> <repairs.json>`; exit 0 prints `WRITTEN <path> <unit-count>` or `HALT_NOOP`; exit 1 on unmappable/internal with the named code; exit 2 on usage. The adapter never checks disk for unit files. On fail with zero findings, treat as caller error (exit 1, no file).

## 5. Do-not, reasons and exceptions

- Do not edit `batch-lane.ts` (brief 2 owns it); reason: sequential units must not collide. Exception: none, return a mismatch instead.
- Do not write the hooks test file (brief 7 owns it); reason: one owner per file. Exception: scratch probes under `.temp/`, deleted before returning.
- Do not change scope or any interface above; reason: later briefs build on these exact shapes. Exception: return a mismatch naming the conflict, the live evidence, and the smallest correction, and wait for a revised brief.
- Restated: `batch-lane.ts` is off limits, the hooks test file is off limits, interfaces are frozen; mismatches come back to B with evidence.

## 6. Ordered steps

1. Read the §3 files; write three scratch findings fixtures in `.temp/gate-repairs-probe/` (fail with two units, pass, halt over a pre-existing target file) covering criteria 1-2.
2. Run `emit` against them to show red (module missing), then implement the module to green.
3. Probe an unmappable kind and an unknown route for criterion 3 (red first via a findings file the draft does not yet reject, if the draft initially passes it).
4. Run the ad-hoc typecheck for criterion 4.
5. Delete `.temp/gate-repairs-probe/` and run the §7 command.

Advisory size: 1 file, about 6 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for §6: the `emit` CLI probes above plus `bunx tsc --noEmit --strict --skipLibCheck <file>` (match the strictness level of `check-batch-reads.ts`; adjust flags only to reach a meaningful signal and record them).

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted probe outputs. No end-to-end artifact is required from this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

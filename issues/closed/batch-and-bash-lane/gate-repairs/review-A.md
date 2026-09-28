# Review A — gate-repairs (check.review)

Base: `c537b316dc603a61bf259a506c3009df3b5bb916`
Reviewed head: `692e717b8` (branch `gate-repairs`, clean worktree)

## Verdict: fix

## Verification evidence

- `bun test ./.claude/hooks/tests/gate-repairs-adapter.test.ts`: 12 pass, 0 fail (six labeled `adapter:` blocks, unmappable, stale/missing/halted/no-id refusals, empty acceptance).
- `bun run hooks:typecheck`: exit 0. `bun run hooks:parity`: 17/17. `bun run contracts:verify`: `contracts: ok` (pre-existing backlink-portfolio warnings only). `bun run hooks:verify`: all stages pass.
- Real-run artifacts present under `.temp/gate-repairs/<route>/` for all six routes; sampled `repairs.json` envelopes (content-quality-check, composition-maps-impeccable-audit, mockups-impeccable-audit) carry `gate_handoff_id`, correct route kind, and route passthrough keys; `dispatch-commands.txt` records each command.
- Outcome rule reuse confirmed: `repair` applies `logHasResidueCoverage` + `/HALT:/` + `/status:\s*failed/` to the gate log, matching skill-completion.ts; refusals precede `mkdirSync` and sidecar writes.
- render-variant-review reorders to measure → judge → validated summary → findings/repairs; HALT paths write nothing. Composition audit is a `default`-route branch on `handoff.phase` with no new route key, matching D7.
- parallel.md, sync-manifest.md state the three signals; no sentence equates an existing file with acceptance (checked all touched passages).
- No AREA.md in the diff; doc surfaces opened (test-verify SKILL epilogue, all seven verify subroutines, content-quality SKILL/quickref/run-content-quality, rendered-variant-review, composition-slot-audit, parallel.md, sync-manifest.md) — claims consistent with code.

## Fix findings

### F1 — Envelope boundary contract unimplemented (brief done-criterion 10, design "Envelope boundary")

`design.md` (operator-approved amendment) assigns this leaf `.claude/skills/_shared/scripts/repairs-envelope.ts` exporting `parseRepairsEnvelope`, with every envelope reader using it. The file does not exist and nothing in the tree references it. Concretely in `batch-lane.ts`:

- `const repairs = Array.isArray(envelope.repairs) ? envelope.repairs : []` — the exact coercion the design names ("reads as acceptance, so that coercion goes"). A `repairs: "oops"` envelope still produces zero handoffs, exit 0.
- Entries without `kind`, `items`, or `path` pass through: `unit.kind`/`unit.items` delete leaves no `repair` key, `path` check is `jqTruthy`-gated. Criterion 10 requires field-named rejection.
- All criterion-10 tests are absent: extra-key byte-identical passthrough, non-array `repairs`, missing `gate_handoff_id` (partially covered by GATE_HANDOFF_ID_MISSING), entry missing `kind`.

Repair scope: add `repairs-envelope.ts` per the design interface, route `batch-lane.ts` repair through `parseRepairsEnvelope` (replacing the inline parse/coercion), and add the criterion-10 boundary tests.

## Nits

- N1 — `GATE_LOG_MISSING:null` when `outputs.log_path` is absent (report acknowledges); `jqRender` prints `null`, mildly odd but consistent with the file's id handling.
- N2 — emit accepts a relative `findings.output_dir` even though the contract (D10) requires repo-absolute with a leading `/`; a relative value only produces a misplaced `resolveOutdir` base downstream. Contract laxness, not a wrong write; all emitters and fixtures use the correct form.
- N3 — adapter writes `repairs.json` by its own `writeFileSync` while batch-lane validates via the future boundary parser; fine for now, but phase-advance depends on the missing module (folds into F1).

## Notes

- Checksums diff touches only the 5 changed hooks-tree files plus the new test entry; surgical per D14.
- `run-fixtures.ts` changes are manifest/id wiring only; no assertion changes.
- `test-content-quality` SKILL.md catalog row for `phases/whole-skill-default` still omits `manifest_path` in key inputs while the runner requires it — consistent only if that route is unused for gated handoffs; flagged for B to confirm, not counted.

---

## Re-check after check.fix r1 (repair head `ab97456a5`)

Verdict: ready. F1 resolved, no defect introduced by the repair.

- `.claude/skills/_shared/scripts/repairs-envelope.ts` exists per the design interface: `RepairEntry`/`RepairsEnvelope`, `parseRepairsEnvelope` returning `{envelope, raw}`, `REPAIRS_ENVELOPE_INVALID:<field>` rejections, `resolveUnitsPerBatch` shared by `create` and `repair`.
- `batch-lane.ts` repair now reads through `parseRepairsEnvelope`; the non-array `repairs` → `[]` coercion and silent kind-less pass-through are gone. `repair:` key is always set from validated `kind`/`items`; `spec_path` and other entry keys pass through (contract change documented in parallel.md and test comment).
- Criterion-10 tests added: extra top-level key byte-identical `raw` for a failed envelope and for `repairs: []`; non-array `repairs`, missing `gate_handoff_id`, kind-less entry each rejected naming the field; end-to-end CLI refusal.
- `GATE_HANDOFF_ID_MISSING` is folded into `REPAIRS_ENVELOPE_INVALID:gate_handoff_id`; parallel.md updated to match, and adapter emit still requires non-empty `gate_handoff_id` on write, so no caller can hit the old code path.
- Also in the repair diff: `IMAGE_COVERAGE_NO_DIST` re-tabled to `unmappable` in image-coverage.md (correct — it names no page unit); `phases/whole-skill-default` catalog row now lists `manifest_path`, closing my earlier flagged note.
- Re-verified: adapter tests 15/15, batch-scripts 39/39, batch-lane-fixtures 6/6, hooks:typecheck and hooks:parity green.

Minor (not blocking): `jqRender(gateId)` still renders a non-string gate `id` to compare against the string envelope id — same semantics as before; and `parseRepairsEnvelope` errors carry no file context inside the message (field named only), adequate for the CLI stderr line.

---

## Merge evidence (slot A)

- Rebase target: `origin/main` `93c5fd906`; old base `c537b316d`; prior reviewed head `ab97456a5`; resolved head `d45be551a`. Rebase clean, no conflicts, no range-diff needed.
- `AKROGON_BASE` refreshed to `93c5fd906abe3e9763daa41ea431bbdcb9b0039d`.
- Checks on rebased head: `hooks:parity` 17/17, `contracts:verify` ok (pre-existing backlink-portfolio warnings only), `test_changed` script green, `hooks:selftest` 1779 pass / 0 fail.

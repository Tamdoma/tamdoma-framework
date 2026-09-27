# Repair brief R1: envelope boundary module and repair routing

## 1. Goal

Implement review-A F1 (design "Envelope boundary" amendment, brief criterion 10): new shared envelope parser, `batch-lane.ts repair` routed through it, boundary tests. Also repair review-B F3, which touches the same test.

## 2. Numbered acceptance criteria

1. New `.claude/skills/_shared/scripts/repairs-envelope.ts` exports `RepairEntry`, `RepairsEnvelope`, `parseRepairsEnvelope(path: string): {envelope, raw}` exactly per the design interface, plus `resolveUnitsPerBatch` (moved verbatim from `batch-lane.ts`, same error text). Rejections throw `Error('REPAIRS_ENVELOPE_INVALID:<field>')` for: non-object envelope, missing/empty `blueprint`, missing/empty `gate_handoff_id`, non-array `repairs`, and any entry missing `unit_id`/`path`/`kind` (non-empty strings) or `items` (array), naming `repairs[<i>].<field>`. `output_dir` absent or `""` normalizes to `""` (merged fallback survives); present-but-wrong-typed `output_dir`/`units_per_batch` are rejected by field. `raw` is the full parsed top-level object with every key preserved. JSON and YAML inputs both parse; an unreadable/unparseable file throws `REPAIRS_ENVELOPE_INVALID` naming the path.
2. `batch-lane.ts repair` reads its envelope only through `parseRepairsEnvelope` (the inline parse and the `Array.isArray(...) ? ... : []` coercion are gone); `GATE_HANDOFF_ID_MISSING` is retired (presence is the boundary's job) while mismatch and log checks stay; `create` uses the moved `resolveUnitsPerBatch` with identical behavior.
3. Criterion-10 tests in `.claude/hooks/tests/gate-repairs-adapter.test.ts`: an envelope with an extra top-level object key is accepted by repair (exit 0) with `raw` byte-identical (`JSON.stringify` equal) for a failed envelope and for `repairs: []`; non-array `repairs`, missing `gate_handoff_id`, and an entry missing `kind` are each rejected with the field named, including one end-to-end repair-CLI rejection proving the coercion is gone.
4. `batch-scripts.test.ts`: the `u2` repairs entry gains `spec_path` asserted to ride into `work.items` (F3 flip of the false "must not carry spec_path" claim); the kind-less `u5` full unit is converted to a kind-carrying entry (extra keys still asserted passed through, `status` still stripped), the test is renamed to match, and a new test asserts a kind-less entry is rejected with `REPAIRS_ENVELOPE_INVALID:repairs[0].kind`.
5. `bun test` on the touched suites plus the §7 command are green; ad-hoc `tsc --noEmit` on the new module is clean.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `issues/open/batch-and-bash-lane/gate-repairs/design.md` ("Envelope boundary") and `brief.md` (criterion 10) in the registered checkout
- `.claude/skills/_shared/scripts/batch-lane.ts` (repair, `resolveCap`, `resolveOutdir`, `blueprintOf`)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (error style to mirror)
- `.claude/hooks/tests/gate-repairs-adapter.test.ts` and `.claude/hooks/tests/batch-scripts.test.ts` (fixture/CLI precedent)
- Pattern to copy: `batch-lane.ts fail()` plus exit-code convention.

## 4. Change list and needed interfaces

- New `repairs-envelope.ts`: interfaces exactly as the design prints them (`group: string | null`, normalized from absent); `units_per_batch: number` always resolved (envelope, else `config.units_per_agent_per_round`, else 8) via the moved helper.
- `batch-lane.ts`: repair calls `parseRepairsEnvelope(rAbs)` first, then the unchanged run-binding checks minus the retired MISSING check (delete it and its test expectation, replaced by criterion 3's boundary expectation); `blueprintOf` stays for create only; check no test pins the old repair blueprint message (none found at brief time — re-grep).
- Tests: extend the adapter file (criterion 3); rework the mixed test per criterion 4 (rename to `repair emits repair units with extra keys passed through`; keep VALID-handoff and sidecar assertions).
- `checksums.json`: NOT in this brief — repair brief R2 runs after the last hook-tree edit... correction: this brief makes hook-tree edits (tests), and R2 makes none to `.ts` files, so surgical-checksum the touched test files at the end of THIS brief (verify scope via `git status`), since no later brief touches the hook tree.

## 5. Do-not, reasons and exceptions

- Do not edit gate skills, gate docs, `parallel.md`, or `gate-repairs.ts`; reason: other briefs own them. Exception: none.
- Do not invent phase-advance close code; reason: that leaf is unstarted and blocked by this one — the parser plus its direct tests are this leaf's deliverable for it. Exception: none.
- Do not weaken any existing assertion except the two named false claims (F3, mixed-envelope); reason: coverage must not shrink. Exception: return a mismatch with the failing output when a valid envelope is rejected.
- Do not full-regen checksums; reason: drifted base. Exception: none.
- Restated: boundary module plus repair routing plus named test changes only, no phase-advance code, no weakened asserts, surgical checksums; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files; re-grep for pins on the old blueprint message and for repair fixture entries lacking `path` (every entry needs one now — fix fixtures, not the rule).
2. Write the failing boundary tests first (red), then the module to green for criterion 1.
3. Reroute repair and move the cap helper for criterion 2; update the retired MISSING expectation.
4. Rework the mixed test and add the kind-less rejection test for criterion 4.
5. Run the touched suites, the ad-hoc typecheck, surgical checksums, and the §7 command for criterion 5.

Advisory size: about 4 files, about 16 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for §6: `bun test` on each touched suite plus `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun` on the new module.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted suite outputs and the checksums diff stat.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

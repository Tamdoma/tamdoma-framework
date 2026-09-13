# Implementation brief: wireframe-traceability-script

## 1. Goal

Extract the section traceability gate into `scripts/verify-section-traceability.ts` (the real gate, invoked by `finalize/section-traceability`), make `manifest.yaml` `units[]` authoritative with multi-stem support via multiple rows per template type, and convert the fixtures script into a feeder that spawns the gate. Plan decisions D1–D9 in `../plan.md`.

## 2. Acceptance criteria

1. `scripts/verify-section-traceability.ts` accepts `--manifest --output --research --ia [--json]`, exits 0 PASS / 1 FAIL / 2 usage-or-IO; the fixtures script contains no gate logic and only feeds it.
2. `kit/contracts.md` allows multiple stems per template type (multiple `units[]` rows) and names `manifest.yaml` authoritative; `finalize/section-traceability.md` invokes the script.
3. `bun run test:section-traceability` exits 0 covering single-stem pass, multi-stem pass, and untraceable-section failure.
4. `bun run skills:typecheck`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` exit 0.

## 3. Units

- `brief-1.md` — gate script + convert all 8 fixture manifests to `units:` rows.
- `brief-2.md` — fixtures script rewrite (spawn gate `--json`) + `fixture-multi-stem`.
- `brief-3.md` — docs (contracts.md, section-traceability.md, process-wireframing.md, compute-template-batches.md, wireframe-merge.md) + `package.json` `skills:typecheck`.

## 4. Constraints

- Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/wireframe-traceability-script`. Edit only there; issue artifacts live only in the registered checkout.
- `AKROGON_BASE=33223fd343b1b84dd0aaa1eee07ab6f09d121a3b`.
- Halt codes unchanged: `SOURCE_MAP_MISSING`, `UNBACKED_SECTION`, `INVALID_SOURCE_TIER`, `UNADDRESSED_CONSENSUS_SECTION`.
- No `templates:` fallback in the gate — `units` absent/not-array is exit 2.

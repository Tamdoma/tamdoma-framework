# Review B: planner-provider-file (check.review)

Base: `e75bc9a61`. Reviewed head: `429784e2b` (branch `planner-provider-file`, tree clean). Blind review; peer review not read. `debate: no`, so no positions/rebuttals expected.

## Scope check

19 files changed, all inside the plan checklist plus named docs; no `issues/` paths on the branch. No `AREA.md` in the diff, so the AREA path-list check does not apply. Exclusions hold: `page-mix-tables.json`, `data/slug-pools/`, `arch-create-ia`, `skill-dependencies.yaml` untouched (empty diff), and the writer block in `generate-sitemap.ts` has zero changed lines. Deleted `data/provider-pools/phoenix-az.json` matches D14; `grep -rln "provider-pools" .claude/` and `grep -rn "site-tree\.json" .claude/` both return nothing.

## Decision verification (plan D1–D15 vs diff)

- D1/D2: `providers_path` required in `GenerateInput` and `validateInput`; `loadProviderOrder` runs after `resolveCounts`, before all pool loads, review-only. Holds.
- D3: all four halt codes with the specified assignments; invariant list matches (CI uniqueness, permutation, `order[0]`, exactly-one-client, evidence coverage/finiteness, stable-sort equality, strictly-best client, null-under-criterion). Holds.
- D4: ordered slice, slug-pool skip for `provider_review` only, full `order` on `topn_list`. Holds.
- D5: schema `providers` property + conditional mirrors `provider_name`; script checks mirror. Holds.
- D6: `data/providers.schema.json` matches the design literal (`1.0.0` const, `Sourced`/`Fact`/`Ranking`/`Evidence`, date patterns, nullable rating/count); inactive shape passes. Holds.
- D7: exact `target_city === city`. Holds.
- D8: resolver derivations verbatim (lowercased niche, verbatim city, `picker_seed ?? network_id`, canonical paths); registration + usage extended; existing resolvers untouched. Holds.
- D9: `00-network/` prefix branch plus import; other branches identical. Holds.
- D10: interface gains exactly the specified fields. Holds.
- D11: map entries exact; three renames to `03-ia/sitemap.json` with no remaining readers of the old name. Holds.
- D12: three renames exact; `arch-create-ia` untouched. Holds.
- D13: fixture set exact (Phoenix 8-name + punctuated name at index 1, Scottsdale second city, 3-name undersized, inactive); all geographies independently verified invariant-clean. Holds.
- D15: no regen; `contracts:verify` green confirms.

## Docs and behavior

Changed-behavior pages opened: `SKILL.md` (six inputs, Step 5 draw, checklist), `kit/quickref.md` (invocation, Review IA, failure modes), `process.md` (sequence step 5, failure table) — all claims match the landed code. Runbook row 3 and blueprint name the planner per D12. No other doc enumerates resolver commands per phase (only rows 8/11 do for their own phases), so row 3 is not stale. One line on unchanged pages: no other documented behavior changed.

## Tests vs criteria

Acceptance `validateProviderPipeline` asserts selection, order, client-first, full-order topn, Scottsdale exclusion, punctuation slug, byte-identical repeat, and all four halts with city-naming details; mutants are real invalid files, no mocks of the unit under test. Wrapper tests assert real compose/resolve/CLI/hash behavior including decoy rejection. AC1–AC6 all have committed evidence.

## Verification evidence (rerun at reviewed head)

- `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/` → acceptance-passed line, 0 fail.
- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 16 pass, 0 fail.
- `bun run skills:typecheck` → exit 0.
- E2E CLI rerun on `.temp/planner-provider-file/handoff.json` → byte-identical to run 1 (`cmp` clean), 6 reviews, first `Copper State Air`.
- Accepted from the report (no code change since): blueprint 24/24 PASS, parity 17, contracts ok, hooks:typecheck clean, skills:scan 82 compliant.

## Findings

No Fix. Three nits:

- N1: no committed case exercises the Ajv-false branch (structurally malformed providers file); the three named mutants pass Ajv and fail TS invariants, and the false branch was only smoke-tested. Reason: the design negative case "invalid providers.json halts" is covered in substance, but the schema-reject path has no regression lock for a future schema edit.
- N2: test title `the consumer declarations are unchanged by this leaf` in `orchestrator-wrapper.test.ts` now contains a new `per-site-ia` assertion added by this leaf. Reason: title contradicts content; a rename would prevent misreading.
- N3: the same `providerOrder` array reference is attached to every `topn_list` page. Reason: shared mutable state across pages; harmless today (serialized once, no mutation path), but a per-page copy would remove the smell.

## Verdict

`nits`

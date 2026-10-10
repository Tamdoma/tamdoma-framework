# Brief 5 — U5 worker + finalize docs (leaf schema-machine-plan, wave 3)

Your worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/schema-machine-plan-u5` (leaf lane HEAD, carries reader + producers + injection + verifier). Run `bun install` first. Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/verifier-boundaries/schema-machine-plan/plan.md` — D5, D7, D8 bind you.

## 1. Goal

Assembly workers emit JSON-LD only from their unit's injected `schema_facts`; finalize verifies built output through the live verifier on `inputs.dist_root` instead of the `src/pages` grep. Doc-only unit (one small structural edit) — no new runtime code except wiring where a doc demands it.

## 2. Acceptance criteria

1. `libraries/schema-graph-rendering.md` — Selection section rewritten: the worker renders the `schema_facts` bundle attached to its `work.items[]` entry (route, `graph` template, `token_values`, `required_relationships`). "Route-to-page-type mapping supplied in that artifact" wording is gone — workers never open `schema-recommendations.md` (foreclosed: plan read outside named inputs). Token Resolution table stays (it explains value provenance), with one added line that injected `token_values` are the resolved set and an unresolved *required* token means the page is not complete — don't invent values. Emission Safety unchanged. Doc `version` bumps.
2. `dev-assemble-batch/SKILL.md` — the read stage line (:57 "Read every work.items[].spec_path and work.items[].path") gains `schema_facts` as a named unit input: when present the worker renders JSON-LD from it via `libraries/schema-graph-rendering.md`; when the repair unit carries `SCHEMA_*` failing items and `schema_facts` is absent, the worker reports `SCHEMA_FACTS_MISSING:<unit_id>` in its reply rather than guessing. Bump `version`/`skill_version` frontmatter if present.
3. `subroutines/finalize/page-assembly-finalize.md` Step 9 replaced: when `schema_recommendations_path` is bound AND `dist_root` is provided, run `node .claude/skills/dev-build-astro/scripts/verify-schema-conformance.js <output_path> --schema-recommendations-path <path> --dist-root <dist_root>`; blocking findings → the route's failure is handed to the existing test-verify → gate-repairs repair flow (name it), `SCHEMA_REVIEW:` findings are logged for review and do not block; finalize never writes a graph. The `src/pages/**` grep instruction is deleted (presence is proven on built output now). Frontmatter gains optional input `dist_root` (path, "Published built root from the completed-build record"); output `json_ld_routes` description updated to "verifier findings per planned route". Validation checklist line updated. `version` bumps.
4. If the gate handoff for assembly needs a literal edit elsewhere for `dist_root` to reach finalize, make the minimal doc line in the dispatching doc (check `phases/page-assembly.md` closing section and `dev-build-astro/SKILL.md` :408-419 dispatch text) — do not restructure.
5. Affected `AREA.md` files stay ≤40 lines with exactly Commands/Key files/Non-obvious patterns/See also sections if any are edited (probably none needed).
6. `bun run hooks:parity` + `bun run contracts:verify` green (docs are contract-checked surfaces).

## 3. Read-first list

- `libraries/schema-graph-rendering.md` (whole file, 59 lines)
- `dev-assemble-batch/SKILL.md` (whole file, ~102 lines)
- `subroutines/finalize/page-assembly-finalize.md` Step 9 (:252-258) + frontmatter inputs/outputs + validation checklist
- `verify-schema-conformance.js` CLI tail (:365-386) for the exact invocation shape
- `dev-build-astro/SKILL.md` :400-430 (assembly phase table + dispatch)
- `implement-issue/ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — least text that states the rule

## 4. Change list

Owns only: `libraries/schema-graph-rendering.md`, `dev-assemble-batch/SKILL.md`, `subroutines/finalize/page-assembly-finalize.md`, and at most a one-line touch in `phases/page-assembly.md` or `dev-build-astro/SKILL.md` if criterion 4 requires it.

## 5. Do-not, reasons, exceptions

- Do not touch the verifier, injector, producers, batch-lane, or any test/fixture — other units.
- Do not write new runtime scripts — this unit is docs; the runtime already exists.
- Do not keep the `src/pages` grep as an "extra" check — it's deleted with its reason (verify on built output), per design.
- Do not add `dist_root` as required in finalize frontmatter — repair/finalize contexts without a build keep the step skipped (optional input).
- A conflict is a mismatch return with evidence; exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`. Read all four docs fully.
2. Edit `schema-graph-rendering.md` (criterion 1).
3. Edit `dev-assemble-batch/SKILL.md` (criterion 2).
4. Edit `page-assembly-finalize.md` (criterion 3): Step 9 rewrite, frontmatter input, output line, checklist line, version bump.
5. Criterion 4 check; edit only if needed.
6. Run Commands; commit: `docs: workers emit JSON-LD from injected schema facts; finalize verifies built output`.

Advisory size: ~4 files, under ~15 turns.

## 7. Commands

```bash
export AKROGON_BASE=a1805af10e1013460b5c0891f6a5ec7373049cc8
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence, report

Criteria green, one commit, pasted outputs. End with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

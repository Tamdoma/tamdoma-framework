# check.review — slot A

Base: `debdc6494c03d745c040ae63c22228400b524bb5` (AKROGON_BASE)
Reviewed head: `404bbb718` (8 commits: W1-A split, W1-B blueprints+record, W2-C tests+regen, plus five A-side repairs landed during implement)

## Verification evidence (this pass)

- `bun test ./.claude/hooks/tests/inject-context.test.ts` — 30 pass / 0 fail (includes 5 new locked-list route assertions incl. `mockup-analysis` absence outside `default`).
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 290 pass / 0 fail after A's repairs.
- `bun run hooks:verify-libraries` — PASS, 96 skills classified; coverage doc regenerated and committed.
- `bun run hooks:parity` — 17 pass / 0 fail. `bun run contracts:verify` — ok (pre-existing warnings only).
- `bun .claude/hooks/scripts/scan-skill-shape.ts` — compliant=92, failures=0 (SKILL.md at 449 lines after flow-style context_loading targets).
- `bun run hooks:selftest` — 2049 pass / 0 fail (post-repair run).
- Byte-parity spot-checks done during implement and re-confirmed here: `setup`, `tailwind-setup` (minus sanctioned removals), `content-collections`, `content-rendering-helpers` (heading restored), `layouts` core + mount lines present, `islands`, `prohibitions.md` vs vg `:455-end` — all SAME vs base.
- Route resolution verified end-to-end: blueprint phases carry `route:` for all six dev-build-astro phases (local-business-website + `_template.md` checked; five carry `route: component-build` per criterion 4's grep — _template + 4 shipped blueprints = 5 hits).
- `verification-gates.json` untouched; hook gate scripts consume it — no dangling path.
- Catalog == filesystem: `find subroutines -name '*.md'` IDs identical to `## Subroutines` table rows.
- `kit/ownership-record.md` rows identical to catalog; evidence column cites D&R logs or "skill text" per plan table.
- Guard sentences present: `setup.md:54`, `offer-reservation.md:63`, `tailwind-setup.md:43`, `layouts.md:44`; boilerplate line `:88` in `common-boilerplate.md`.
- No AREA.md files in diff. `docs/reference-index.md` untouched and names no deleted file. `phases/whole-skill-default` references in `orchestrator/parallel.md` remain valid (file still exists).

## Test-Change trailers in debdc6494..HEAD

- `inject-context.test.ts` — cited twice (commit `d83d72ff0` with backticked path; re-cited unquoted in `404bbb718`). Source: new route assertions, matches diff. OK.
- `run-fixtures.ts` — cited in `d83d72ff0`. Source: DOC_CONTRACTS retarget to `finalize/coverage.md`. OK; asserted literals verified present in coverage.md.
- `validate-handoff-schema.test.ts` — cited in `0de178fb9`. Retargets to post-split identities; each edit verified against live manifests. OK.
- `context-loading-coverage.md` — cited in `404bbb718` (regen artifact). OK.

## Findings

### Fixes

**F1. `phases/post-build-gate.md` — `project_path` and `schema_recommendations_path` used by verbatim commands but absent from manifest and Input table.**
- Source: any `development-page-assembly-finalize` blueprint dispatch (e.g. `local-business-website`) — the route entry's own Process commands run `verify-astro-architecture.js <project-path>` (lines 133-170) and `verify-schema-conformance.js <project-path> --schema-recommendations-path <schema-recommendations-path>` (line 176); no declared input carries either value.
- Consequence today: the gate subroutine cannot fill its own command placeholders; `verify-schema-conformance` is unrunnable as documented. The prior `verification-gates.md` declared both keys (`required.project_path`, `optional.schema_recommendations_path`) — the split dropped them while keeping the verbatim commands they fed.
- Repair: re-add `project_path` and `schema_recommendations_path` as optional keys to the manifest plus matching rows in `## Input` (declarations, not moved text — editing them is sanctioned).
- Criterion: 3 (gate subroutine self-sufficiency); manifest/doc contract.

**F2. `phases/pre-page-gate.md` — `project_path` used by verbatim commands but absent from manifest and Input table.**
- Source: `development-page-assembly-prep` blueprint dispatch; Process lines 76, 79 run `verify-astro-architecture.js <project-path>`.
- Consequence today: same class as F1 — the pre-page gate cannot resolve `<project-path>` from its declared inputs; prior contract declared `required.project_path`.
- Repair: re-add `project_path` as optional in manifest and `## Input`.
- Criterion: 3.

**F3. `kit/ownership-record.md` is not referenced from SKILL.md.**
- Source: D11 states the record "is referenced from SKILL.md"; no mention exists (`grep -n "ownership" SKILL.md` → 0 hits).
- Consequence today: the deliverable is undiscoverable from the skill entrypoint; future route/catalog edits have no pointer to the ownership authority the leaf created.
- Repair: one line (e.g. a `kit/ownership-record.md` pointer next to the `kit/contracts.md` / `kit/quickref.md` references).
- Criterion: plan D11 + Doc checklist.

### Nits

- **N1.** `implementation/report.md` absent; worker reports live only in session transcripts. Not material to correctness — findings above are independently verified.
- **N2.** `plan.md` implementation note N2 says `prep/offer-reservation` "demotes all five required keys to `optional`"; A's repair re-promoted `workspace` to required because `outputs_written` `[workspace]` substitution needs a required binding (proved by `blueprint-output-declarations`). Plan text is stale vs final state; plan files are A-owned, recorded here for the record, not a repair.
- **N3.** `post-build-gate` declares `project_name` optional with no body usage found; harmless carry-over from the source manifest's required trio. No consequence today.
- **N4.** `phases/fidelity-gate` declares no `output_path`/`project_name`; its checklist text is placeholder-clean (verified `<…>` sweep). Declarations are the four keys it uses. No action.
- **N5.** `prep/offer-reservation` `slug`/`form_intake_path`/`variants`/`output_path` stay optional while the subroutine's own table marks the offer path mandatory when an offer is bound; the written self-end guard on absent `slug` covers the non-offer case (D4/D5). Accepted limitation.

## Live-surface notes

- `resolveHandoffPhaseDetailed` reads blueprint phase `route:`; `inject-context.ts:109` prefers `handoff.route` then phase `route` then `default` — both paths land on the locked lists.
- `.claude/hooks/posttool/skill-completion.ts` consumes `verification-gates.json` by skill-dir path only; the file's `$schema` and gate list unchanged.
- `docs/reference-index.md` — no references to `verification-gates.md`, `content-extraction-finalize.md`, or the new files; no documented behavior changed in docs.

## Verdict

`fix` — three small, well-scoped defects (two manifest gaps, one missing pointer) against otherwise verified verbatim moves and green checks.

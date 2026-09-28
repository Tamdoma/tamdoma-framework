# Review B: root-files (check.review)

Base: `d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7`. Reviewed head: `63d38d556` (branch `root-files`, tree clean). Blind review; peer review not read or awaited.

## Coverage checked

- Read plan (D1-D11, A1-A17, N1-N8, R5-R6), design (binding Q37-Q39, exclusions, open points), implementation report, check-issue ponytail.
- Inspected full `root-files.ts` (split, block/seed/package/lock planners, staging build), the complete `run-factory-update.ts` wiring diff (walk set, seed downgrade, clash checks, exit precedence, `--check`, N3 no-op, staging, write/add, commit body), `print-framework-block.ts`, harness and migration diffs.
- Spot-read `root-check` (exact A16 lines incl. N4 exit-2 preview and exit-1), `root-meta` (A14 probes, A15 byte-exact + blockless exit 1), `root-markerless`, transition diffs, shim shape, registry start/stop balance (equal everywhere).
- Docs: both plan-named SKILLs plus `commands.md`, `getting-started.md`, `llm-context.md`, `architecture.md#protected-root-artifacts`, retired notices. No `AREA.md` in the diff. Lesson files verified at head with matching mechanism and evidence.
- Mocks: none; every fixture runs the real updater on temp repos and judges exit codes. No wording asserts except literal commands, exit codes and fixed `shared:`/`refusal:` references.

## Verification evidence (B rerun, head `63d38d556`)

- `bun root-check.fixtures.ts` → all four cases ok (block-replaced/adopted, block-removed/seed-skipped, exit2/lock-rebuilt, exit1-refusal).
- `bun root-meta.fixtures.ts` → `meta-gitignore-ok`, `meta-project-init-ok`, `meta-print-block-ok`, `meta-print-blockless-ok`.
- Report's full-suite claim (`all 46 fixture files passed`, log `/tmp/factory-update-tests/2026-09-26T15-39-25.793Z.log`) plus the four A17 checks were produced by the implement pass on this head; spot-reruns above confirm the tree state. No rerun of the whole suite: no code changed since, evidence complete, no concern left open.
- Exclusions hold: shared set is exactly the six paths; no `tsconfig`/`biome`/`bunfig`/`akrogon.yaml`/`.gitattributes`/`.env.example` changes; root `CLAUDE.md` untouched; spec boundary untouched; refused forms scan covers the four fields plus `file:`/`link:`/`workspace:`/git specs across all dep groups; engines check is a range check with the built version recorded (no exact pin).

## Findings

No Fix. Five nits, none blocking, no repair needed:

- N1 (dead code): `MERGED_MAPS` and `CONSUMER_FIELDS` in `root-files.ts:25-26` are declared but never used (policy is implemented via start-from-HEAD plus `RUNTIME_FIELDS`/`DEP_GROUPS`). Reason: misleading to the next reader; delete both.
- N2 (unpinned error path): invalid HEAD/installed/incoming `package.json` refuses exit 1 pre-write per D5 and D10 moved that coverage to new fixtures, but no fixture pins it (zero `not valid JSON` matches in `test/`). Reason: behavior is implemented correctly, but a regression would stay green; one small case (invalid HEAD JSON → exit 1, tree/index/marker unchanged) closes it.
- N3 (doc precision): `admin-factory-update/SKILL.md` ("One command replaces every framework-owned path") and `.claude/docs/commands.md:21` ("replaces every framework-owned path with the release snapshot") are now imprecise for the six merged/kept shared paths. Reason: literally true under the owned-set vocabulary and wrong only in the safe direction (content is preserved, not clobbered), but a one-line qualification would match the new behavior.
- N4 (design-letter superset): dep keys merge per-key across all five dep fields (`optionalDependencies`, `peerDependencies`, `trustedDependencies` included) while the locked design names only `dependencies`/`devDependencies`. Reason: the superset is strictly safer (a move into `optionalDependencies` stays one move instead of losing the dep under wholesale field preservation), no criterion is affected, but the deviation should be recorded as a refinement for operator visibility.
- N5 (unpinned edge): HEAD-absent `package.json` writes incoming bytes (N7 restore) while a HEAD-absent `bun.lock` under rule-1 equality stays absent (keep-nothing), so a consumer that deleted both gets the manifest back but not the lock. Reason: each half is plan-literal, but the pair is inconsistent; the shape is pathological (deleting root `package.json`) and criterion-free, so a plan note or pin suffices.

Uncertainty accounted for: none outstanding. The staging-before-stops order follows D1 literally and can only exit pre-write, so its error precedence in untested combined states is safe by construction.

## Verdict

`nits` — implementation satisfies D1-D11, A1-A17 and the design exclusions; evidence is complete and the report is accurate. Requesting `merge`.

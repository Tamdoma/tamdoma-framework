# Review A: astro-prep-and-extraction

Base: `5ca6ba2030a1ad5a040424f2134ee8c6ee3fd2f5` · Reviewed head: `81654dd3e70ea299f2c73a290bff230a5620154c` (1 commit, 35 files, +1749/−204)

## Verification evidence

- `bun run hooks:parity`: 36 pass, 0 fail.
- `bun run contracts:verify`: ok (warnings pre-existing, `test-audit-backlink-portfolio` `outputs_written` shape).
- `bun run skills:scan`: compliant=78, failures=0.
- `bun run test:extract-template-family`: all 3 cases PASS (incl. SECTION_SHAPE_MISMATCH, SECTION_FIELD_EMPTY red cases; determinism double-run asserted).
- `test:canonical-data-sources`, `test:section-required-fields`, `test:section-content-purity`, `test:nav-closure`: all PASS.
- Live contracts verified: `inject-context.ts` resolves blueprint phase `route:` (line 110); `--subroutines` throws in `handoff-resolver.ts:929`; `unit-specs/_batch-assignments.yaml` lane exists in `validate-spec-path.ts:195`; `SECTION_SHAPE_BY_ROLE`/`SectionRole`/`ShapeKind` exports exist; `section-markers.json`/`metadata-boundary.json` shapes match the script's reads; `dev-extract-batch` maps `unit_type: page` → `phases/content-extraction` only; `js-yaml` is a declared dependency.
- No AREA.md files in the diff; the AREA.md named-path check does not apply.
- All four `scope: data-extraction` blueprint phases plus `_template.md` carry `route: data-extraction`; `data-extraction` route declared in SKILL.md `routes:`.

## Findings

### Fix

**F1 — Representative review units are unreachable; the pipeline silently drops them.** Criterion 2 requires "one representative per family for review" and the doc (Step 3, Step 4.5) creates `review_only: true`/`review_for` `page` units whose `path` is the representative's script-extracted data file. Two independent breaks:

1. `make-batch-handoffs.sh` (the only dispatch path, per `orchestrator/parallel.md` and the doc's own reference) emits a unit only when `<output_dir>/<unit.path>` does **not** exist on disk. The doc mandates running `extract-template-family.ts` per family **before** dispatching agent batches, so the representative's `path` always exists at handoff time → the unit is filtered out of `work.items` and the review never reaches an agent. The doc's claim "Both keys pass through to `work.items`" is false under its own ordering.
2. Even if a review unit were emitted (e.g., script run failed, path absent), `dev-extract-batch` injects `phases/content-extraction` for `unit_type: page`, which contains no review mode — the worker would extract the page per Mode A, not review the family's script output.

Net effect: script-extracted family data ships with no review, silently. The design needs a dispatch path that actually delivers review units (e.g., exempt `review_only` units from the disk-existence filter and give the worker a review instruction), or the review-unit concept removed.

**F2 — Step 1C brand-asset copy is unreachable on the default path.** `media-asset-integration.md` Step 1 routes `Absent/null + auto` (the default) to "Step 1A, then Step 2" and `Absent/null + skip` to "No-op" — neither mentions Step 1C, and the "Provisioning paths" list below the table omits it too. Step 1C has no manifest precondition, so the table's plain reading skips the brand copy exactly when no manifest is provided. Result on the default path: `site-chrome.json` `logo.src` points at `/images/brand/<file>` whose bytes were never copied — a dead reference, violating criterion 3. The routing table must send every non-HALT path through Step 1C.

### Nits

**N1 — `navigation.json` still carries the hardcoded `logo.src: /images/logo.svg` literal** in `shared-data-prepass.md` Step 1 (both examples) and `content-separation-patterns.md`. The resolved logo lives only in `site-chrome.json`, and the header template (`kit/typed-header-template.astro:86-90`) renders `nav.logo.src` from `navigation.json` — a path nothing copies to `public/`. The plan's "literals move to the prepass doc" was executed literally, but the prepass doc kept the literal. Consumers of `site-chrome.json` are the sibling assembly leaf's scope, so this is a seam to flag, not a blocker here.

**N2 — Report overstates fixture coverage of criterion 5.** The report claims the fixture asserts "one agent extraction unit, three review units"; `test:extract-template-family` exercises only the script — it never runs `compute-content-batch-assignments`, so unit partitioning is unasserted (and per F1, undeliverable). The CUSTOM page is covered only by `absentFiles` exclusion. Report gap material to verification of the criterion's second half.

## Notes for the record

- `common-boilerplate.md` still describes `handoff.subroutines` dispatch while the hook rejects it — staleness predates this leaf (removal is in base); SKILL.md's own prose was correctly migrated to "resolved route".
- `extract-template-family.ts` writes `.json` only, though plan D3 says `.{ts,json}` — the brief's criterion 2 does not require `.ts`; noted, not a finding.
- Debate off (`debate: 'no'`): no positions/rebuttal files, as expected.

## Verdict

**fix** — F1 and F2 are broken contracts: the review lane cannot deliver, and the brand copy is unrouted on the default path. N1/N2 non-blocking.

---

## Re-check after check.fix (round 1)

Repair diff: `81654dd3e..da116b553` (5 files, +13/−9).

### Earlier findings

- **F1 — confirmed resolved.** `make-batch-handoffs.sh` now emits `review_only: true` units regardless of disk existence (the filter exempts them explicitly, comment records why). `dev-extract-batch` Turn 2 gained a review instruction: read `path`, verify fidelity, rewrite `output_path` only on unambiguous correction, log `reviewed <unit_id>: PASS | CORRECTED | FAIL`. The assignments doc now states the emit behavior. Review units are deliverable end to end.
- **F2 — confirmed resolved.** Routing table sends `auto` through "1A, Step 1C, then Step 2" and `skip` through "Step 1C, then no-op"; the provisioning list adds "Every non-HALT path runs Step 1C"; Step 1A's early-exit guard now says Step 1C still runs. No unrouted path remains.
- **N1 — partially resolved.** Prepass examples now use `/images/brand/logo.svg`, matching the Step 1C copy target; `content-separation-patterns.md` still shows `/images/logo.svg` (unchanged, still a nit).
- **N2 — stands** (historical report wording; no code impact).

### Repair-diff inspection

- `batch-scripts.test.ts`: 8 pass, 0 fail — disk-existence filter semantics intact for normal units.
- `hooks:parity` 36/0, `contracts:verify` ok, `skills:scan` compliant=78 failures=0 — all green on repair head.
- Pass-through confirmed: the jq emit preserves `review_only`/`review_for` into `work.items`; `output_path` points at the existing file, matching the "rewrite only on correction" instruction.

### New finding (nit, non-blocking)

**N3 — Review instruction references `spec_path`, which review units don't carry.** `dev-extract-batch` Turn 2 says "read ... the writer source at `spec_path`", but the manifest review-unit shape (`unit_id`/`unit_type`/`review_for`/`review_only`/`path`/`status`) has no `spec_path`, and the worker is forbidden from reading anything outside `work.items`. The fidelity half of the review (marked sections present vs writer source) is unimplementable as written; the unit can only be checked for internal consistency. One-line fix: add `spec_path` (writer markdown path) to review units in the assignments doc's manifest contract.

### Re-check verdict

**nits** — both Fixes confirmed resolved, no blocking defect introduced by the repair; N1 residual and N3 are non-blocking.

## Merge evidence (slot A)

- Rebase onto `origin/main` (`28b90f936`): one same-line conflict in `package.json` (`test:sanctions-register` vs `test:extract-template-family`); both entries retained. Rebased head `be9a37567`.
- Post-rebase checks with refreshed `AKROGON_BASE=28b90f936b7aedf4426c3236e76909c6a76fcdfd`: `hooks:parity` 36/0; `contracts:verify` ok (pre-existing backlink-portfolio warnings); `hooks:selftest` 1507/0.

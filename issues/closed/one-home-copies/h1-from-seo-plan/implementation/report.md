# Implementation report — h1-from-seo-plan

Base: `bc8ea67550` (origin/main at refresh; branch already up to date, no rebase movement).
Head: `d54b064327` (committed; `akrogon verify` green on it).

## Commits on the leaf branch

1. `1935eb39ea` — planning-era commit: the five planned criterion-proof tests in `.claude/hooks/tests/page-data-build-entry.test.ts` (Test-Change trailer).
2. `3412f64a57` — U1: core scripts (worker Sam, worktree u1, cherry-picked clean).
3. `e5229aeda3` — U2: build call sites, blueprints, prepass Step 4 deletion (worker Aragorn, worktree u2, cherry-picked clean).
4. `61f0f3377a` — A repair: invalid `readonly` modifier in the planning-added H1 type annotations (Test-Change trailer; syntax only, no expectation).
5. `6e458bb5a0` — A repair: two defects found in review of the U1 diff (details below).
6. `e760d7dcb2` — U3: fixtures and existing suites conversion (worker Merry, worktree u3, cherry-picked clean; four Test-Change trailers).
7. `d54b064327` — A repair: `meta_mapping_path` declared variants-required in the dev-build-astro SKILL.md input manifest (fixing the one red verify lane).

## Changed files and reasons

**U1 core scripts** (full detail in `worker-1-report.md`):
- `dev-build-astro/scripts/build-entry.ts` — `--meta-lookup` → `--meta-mapping` (parse, forwarding, header).
- `dev-build-astro/scripts/derive-page-data.ts` — flag renamed; `meta-lookup.json` default deleted; status halt renamed; D7 write-content halt (`META_MAPPING_REQUIRED` naming the absolute manifest path, top-level `skill` read with js-yaml); `--meta-mapping` forwarded to every extraction.
- `dev-build-astro/scripts/extract-template-family.ts` — plan parsed once per process via `parseMetaMapping` (CJS default-import interop); `H1_MISSING` misfit naming the route before section work; orphan sweep skips writer level-1 headings under a real plan row; meta post-processing reads the plan row, `WARN: META_PLAN_OVERRIDE` preserved, empty cells treated as absent.
- `dev-build-astro/scripts/lib/page-data/derive.ts` — `DeriveContext.planH1`; Phase 1 hero-role heading prop takes the plan h1 verbatim, claims nothing.
- `dev-build-astro/scripts/lib/page-data/status.ts` — status `hero.title` = plan h1, row+h1 required unconditionally (`STATUS_META_MISSING` names the route; heading fallback deleted as unreachable); secondary replace-or-insert never duplicates; `meta` never carries `h1`.
- `_shared/libraries/meta-slice/meta-slice.md` — one precedence line (D12): table non-empty cells win, detail blocks fill empty cells only.

**U2 docs/blueprints** (full detail in `worker-2-report.md`):
- `phases/build-verify.md` — variants-required `meta_mapping_path` for the three website blueprints + command flag + guidance.
- `phases/post-build-gate.md`, `phases/whole-skill-default.md` — optional input + command flag.
- `phases/content-extraction.md` — command swap + deletion of every lookup-consumption line (incl. the normalize-lookup bullet, dead instruction).
- `prep/derive-page-data.md` — rewritten to bind `--meta-mapping <meta_mapping_path>` directly.
- `targeted/apply-change.md`, `targeted/apply-site-annotations.md` — optional input + command flag.
- `.claude/workflow/orchestrator/parallel.md` — command flag (one block exists, not two as the brief guessed).
- `_shared/scripts/batch-lane.ts` — `SITE_ANNOTATION_INPUT_KEYS` gained `meta_mapping_path`.
- Three website blueprints — `development-build-verify` + `development-page-assembly-finalize` bind `meta_mapping_path`.
- `prep/shared-data-prepass.md` — Step 4 deleted whole; every meta-lookup line gone; nothing substituted (D11).
- `prep/compute-content-batch-assignments.md` — meta-lookup lines deleted.
- `dev-build-astro/SKILL.md` — prepass summary + (A's commit) variants-required `meta_mapping_path`.

**U3 conversions** (full detail in `worker-3-report.md`):
- `test/buffalo-snapshot/meta-mapping.md` — 57 rows, one per copied writer page, H1s verbatim from each `#` line (spot-verified: `/bed-bugs/amherst-ny` → `State-Certified Bed Bug Exterminators Serving Amherst` matches the writer file), title/description verbatim from the old lookup; `meta-lookup.json` deleted.
- `pass-three-families/` — same conversion; fixture key `metaLookup` → `metaMapping`; goldens byte-identical.
- `buffalo-snapshot.test.ts`, `buffalo-pages.test.ts` — invocation renames; validation message `--kind status requires --meta-mapping`; the brief's guessed "absent lookup" case did not exist (M2).
- `offer-privacy/run-fixtures.ts`, `offer-scoping/run-fixtures.ts` (+ two seed fixture.jsons) — plant conversion; the out-of-scope exclusion assertion kept under the new name (implementation note).
- `check-extracted-entries/offer-census/` — path renames required by the grep-clean criterion.
- `scripts/verify-extract-template-family-fixtures.ts` — copies `meta-mapping.md`, passes `--meta-mapping`, schema key renamed.

## A's repairs during review of the U1 diff

1. `inertH1` tested `planH1 !== null`, which is true when no plan is bound (`undefined`) — a writer `#` in an unreferenced section would orphan-report outside the no-plan coverage. Scoped to `typeof planH1 === 'string'` (`6e458bb5a0`).
2. `String.replace(/^#[^\n]*/, '# ' + row.h1)` treats `$` sequences in the replacement specially; a plan h1 containing `$&`/`$$` would corrupt secondary content. Function replacement instead (same commit).

## Proof results (command — commit — result)

All output kept in this folder; cite lines:

- `check final-harness-full: 0 .../check-final-harness-full-1795620232837-3252883.log` — `bun test --timeout 290000 ./.claude/hooks/tests/page-data-build-entry.test.ts` on `e760d7dcb2`: **22 pass, 0 fail**. The five leaf criterion proofs inside it, all passing:
  - criterion 1 (page data carries the plan h1 for every page kind, with/without writer `#`)
  - criterion 2 (one H1 row edit reaches page data + built HTML through the build entry alone, writer file byte-identical — the #832 reproduction, green)
  - criterion 3 (missing route h1 halts naming the route, per kind)
  - criterion 4a (no plan + non-write-content manifest → writer `#` stays the H1)
  - criterion 4b (no plan + write-content manifest → halt naming the manifest)
  - (A single full-file run covers the plan's five `-t` commands; each was also run filtered green by the U1 worker — `check h1-c1/h1-c2/h1-c3/h1-c4a/h1-c4b` logs.)
- `check final-offer-fixtures: 0 .../check-final-offer-fixtures-1795620195081-3247596.log` — offer-privacy, offer-scoping and `verify-extract-template-family-fixtures.ts` run as direct scripts on the final tree: all cases passed.
- `check final-targeted: 0 .../check-final-targeted-1795620172031-3242706.log` — buffalo-snapshot (20 pass) and buffalo-pages (26 pass) green. Note: the two offer `run-fixtures.ts` files are scripts, not bun-test files; `bun test` over them runs the main body during module evaluation and reports 0 test()s — proof for them is the direct-script run above.
- `check wave1-picks-harness: 0`, `check a-repairs-harness: 0` — intermediate harness runs after the wave-1 cherry-picks and A's repairs.
- `akrogon verify` on committed head `d54b064327`: **green** — `verify setup: 0`, `verify cheap: 0` (`check-cheap-1795620326161-3278757.log`). First verify run was red on `test:wiring-checks` (the variants/optional manifest conflict), repaired by commit `d54b064327` and re-verified green.
- Criterion 5 proof: per plan D13, the diff review performed by A across all three worker diffs — grep-verified by U2 (`check u2-grep-clean: 0`, `check u2-grep-ce: 0`) and U3 (zero `meta-lookup`/`metaLookup` anywhere under `.claude/skills/dev-build-astro/`); A additionally verified no remaining `meta-lookup` in the five core scripts and read the Phase-1/status/secondary diffs line by line.

## Wall times (minutes-scale commands)

- Full harness file: ~21–25 s per run (not minutes-scale; recorded anyway).
- `akrogon verify` cheap lane: ~2 min end to end including setup install.

## Refresh record

`git fetch origin` + rebase before first unit and after last unit: branch already up to date both times; no movement. Base `bc8ea67550`, head `d54b064327`.

## Known limitations

- A writer `##` inside a hero section orphans under a plan (D2, deliberate — it is real visible content).
- Custom pages without a hero-role section carry no plan-H1 consumer (D14).
- Status pages cannot derive without a plan (unchanged halt, renamed).
- 76 uncopied buffalo units have no fixture mapping rows; any future derivation of them with a plan halts `H1_MISSING` — inherent, no writer files exist to copy H1s from.
- U3 mismatch M1: the census path the brief named (`hooks/tests/fixtures/buffalo-census/`) does not exist; rows were generated for every copied writer page, which is exactly the routes the fixture derivations exercise. Verified sufficient by green goldens.
- Successful extractions' WARN lines surface only on failure (pre-existing runner behavior, unchanged).
- Worker test-invocation note: brief-3's `bun test` commands for the offer fixtures prove through module evaluation; the direct-script form is the clean proof (recorded above).

## Unverified criteria

None. All five leaf done-criteria have green proof on the final head.

## Lessons

No new lesson candidates: the two A repairs are ordinary review defects caught inside the pass, not recurring mechanisms.

## check.fix round 1 (2026-11-25)

Before commits: repair base `bc8ea67550`, prior reviewed head `c6f4765f6`; B's check.repair commits `b80b61c445` (F2) landed before this pass. After: head `9fc908d221`.

**F1 repaired** (the only handed item; one unit, serial-solo, no delegation): `meta_mapping_path` bound on `site-client-review` in `local-business-website.md` (the only blueprint carrying that phase) + the dispatch boundary proof extended. Evidence chain:
- red-before: `check f1-red-before: 1 …/check-f1-red-before-1795621010402-3442126.log` — blueprint-binding test red on the unfixed product; the end-to-end test green (wiring through a seeded gate already worked).
- deliberate break: `check f1-deliberate-break: 1 …/check-f1-deliberate-break-1795621031252-3443810.log` — with `--meta-mapping` omitted the build entry exits 1 on the write-content census (the META_MAPPING_REQUIRED mechanism B already reproduced verbatim on Buffalo's real manifest in `check-b-buffalo-legal-and-no-plan-1795620637964-3358495.log`).
- green-after: `check f1-green-after: 0 …/check-f1-green-after-1795621053046-3446577.log` — both tests pass; emission carries `meta_mapping_path`, the derived hero heading is the plan h1 (`Same-Day Drain Clearing, Guaranteed in Harrison`) and not the writer `#` text.
- Plan correction recorded in `plan.md` Implementation notes (binding rule widened to repair-round phases; proof must seed a write-content census).

Rerun proof: `check fix-harness-rerun: 0` — full harness 22/22 on the repaired head. `akrogon verify` green on committed head `9fc908d221` (`verify cheap: 0`, `check-cheap-1795621120537-3468395.log`).

No red test or check with no cause in the leaf's diff appeared; no retries needed. No operator actions open.

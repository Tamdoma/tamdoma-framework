# Final focused check — slot C

Checked every item from `slots/leaf-review-C.md` against the regenerated drafts in `/tmp/claude-1000/s/943582070348/scratchpad/drafts/lean-tests/`, `partition.json`, `forks/split.md` (`## Leaf review`), and `main` `9e0b7d8aa7`.

## Summary

- **Items from `slots/leaf-review-C.md`:** 36 landed; 1 partially landed (`verify-root-collapse` item 4: criteria fixed, but 18 of 21 `blocked-by` slugs remain grouped rather than named in `brief.md` `## What`).
- **New defects introduced by the fixes (7, 1 blocking):**
  1. **Blocking — `scripted-class-cut` Done-criterion 3:** literal `git grep` for each deleted file's name outside the deleted set finds hits for all 35 files on HEAD (including non-`issues/` tracked files the leaf may not edit).
  2. **`verify-pin-unlock` Done-criterion 3:** names a test file (`.claude/hooks/tests/blueprint-resolution.test.ts`, refused by `shapes.md` `## Preflight and validation`) and inaccurately says `"deleted with its line"` (it has no standalone script line in `package.json`; it is an argument inside `test:wiring-checks` and `hooks:selftest`).
  3. **`verify-root-collapse` `design.md` `Precondition`:** still says the `#1015` lesson files `"are committed before this leaf is dispatched"`, though `9e0b7d8aa7` already committed both on `main`.
  4. **Test filenames inside `## Done-criteria` (`shapes.md` `## Preflight and validation`):** introduced in `renderer-sweep-trigger` criterion 6 (`site-address-binding.test.ts`), `walk-replay-fixture-trim` criterion 2 (5 `*.test.ts` names), and `technical-seo-spine` criterion 3 (`validate-handoff-schema.test.ts`).
  5. **`satellite-render-test-audit` `brief.md` `## What`:** duplicates `"Consumes from renderer-sweep-trigger the earlier-version loop moved behind the gate."` twice.
  6. **All 11 audit `design.md` `## Leaf architecture` `Owned:`:** says `"the shared fixture folders assigned to this leaf below"`, while the `Assigned shared fixture folders:` lists sit in `brief.md` `## What`, not below in `design.md`.

---

## Item-by-item check against `slots/leaf-review-C.md`

### Process note (`#1015` completion owner)
- **landed.** `EPIC.md` is the completion owner and all 22 leaves carry `sources: ["Tamdoma/tamdoma-framework#1015"]` per `shapes.md` `## Leaf files`.

### `test-wiring/verify-pin-unlock`
- **Item 1 (dedicated single-script pins in `verify-aliases.test.ts`):** **landed.** Both `brief.md` `## What` and `design.md` `## Leaf architecture` (`Cases narrowed, by title`) cover all single-script placement pins, including `emdash-kit unit and e2e stay in one lane in order`, `test:meta-content-coverage`, `audit-satellite-network halves and sb-hero-first-paint`, `test:schema-version-bumps`, `every dev-build-emdash test file...`, `each top-level shared-libraries test file...`, and `wiring checks run under test:wiring-checks`.
- **Item 2 (Done-criterion 3 removing `framework:verify` and test-case references):** **landed** (now criterion 4, using `.claude/hooks/scripts/run-verify-stages.ts` on a scratch run).
- **Item 3 (`readiness.yaml` proof reaching `verify-aliases.test.ts` and `run-verify-stages.ts`):** **landed** (`verify-aliases pins and staged runner on base`).
- **New defect introduced — Done-criterion 3 names a test file and misdescribes its wiring:**
  - **Evidence:** `verify-pin-unlock/brief.md` `## Done-criteria` item 3 reads `"On a scratch copy where .claude/hooks/tests/blueprint-resolution.test.ts is deleted with its line, and one where test:e2e:emdash-kit is deleted, bun run test:wiring-checks exits 0 (recorded)."` Checked `package.json`: `blueprint-resolution.test.ts` has no standalone script line; it is one of three file arguments to `test:wiring-checks` and one `--path-ignore-patterns` argument in `hooks:selftest`. Also `shapes.md` `## Preflight and validation` refuses criteria naming a test file.
  - **Replacement text (`verify-pin-unlock/brief.md` `## Done-criteria`, item 3):**
    > 3. On a scratch copy where a file explicitly pinned by `test:wiring-checks` is deleted and removed from `test:wiring-checks` and `hooks:selftest` ignore args, and on a second scratch copy where a lane-order-pinned script (`test:e2e:emdash-kit`) is deleted with its file, `bun run test:wiring-checks` exits 0 (recorded).

### `test-wiring/renderer-sweep-trigger`
- **Item 1 (second frozen-renderer loop in `site-address-binding.test.ts`):** **landed.** `brief.md` `## What`, `design.md` `Owned:`, and `satellite-render-test-audit/state.yaml` `blocked-by` all reflect moving criterion 6's earlier-version loop behind the gate.
- **Item 2 (Done-criterion 5/6 binding-defect target):** **landed** (now criterion 6).
- **Item 3 (`readiness.yaml` proof reaching `record-expectations.ts`, `runtimes.json`, `site-address-binding.test.ts`):** **landed** (`renderer sweep inputs read on base`, `satellite end-to-end run builds the newest renderer`).
- **New defect introduced (minor `shapes.md` strictness) — Done-criterion 6 names a test file:**
  - **Evidence:** Criterion 6 names `site-address-binding.test.ts` directly (`shapes.md` `## Preflight and validation` refuses a criterion naming a test file; the filename already lives in `## What` and `design.md` `## Leaf architecture`).
  - **Replacement text (`renderer-sweep-trigger/brief.md` `## Done-criteria`, item 6):**
    > 6. On the skip path, default verify still runs the newest-version closure and binding checks and the satellite end-to-end run, and a planted site-address binding defect in the newest renderer version turns default verify red (recorded).

### `test-wiring/verify-root-collapse`
- **Item 1 (Done-criterion 5 excluding `.test.*`/code and `issues/`, plus reader-named exception list per `3a`):** **landed.**
- **Item 2 (Done-criterion 6 `cut-rule` D4 `"or that a tracked test imports or reads"`):** **landed.**
- **Item 3 (production `freeze-check.spec.ts` listed as non-test, not wired):** **landed** (`design.md` `Exclusions:`).
- **Item 4 (criteria not citing `checks`/`merge_checks`, and `brief.md` `What` naming all 21 `blocked-by` slugs):** **not landed on the 18 grouped slugs** (criteria 1, 5, 6, 8 landed cleanly, but `brief.md` `## What` still names only 3 of 21 `blocked-by` slugs — `verify-pin-unlock`, `renderer-sweep-trigger`, `scripted-class-cut` — grouping the rest as `"the seven kept-spines leaves"` and `"the eleven audit leaves"`, whereas `shapes.md` `## Preflight and validation` states `"For each blocked-by entry the door writes into the dependent's brief, under What or Why, the output it consumes"`).
  - **Replacement text (`verify-root-collapse/brief.md` `## What`, `Consumes:` sentence):**
    > Consumes: from `verify-pin-unlock` the on-demand list; from `renderer-sweep-trigger` the sweep gate; from `seo-planning-spine-trim`, `client-voice-spine-trim`, `backlink-spine-trim`, `site-build-spine-trim`, `satellite-spine-trim`, `walk-replay-fixture-trim` and `technical-seo-spine` the trimmed spines, their kept entries and trimmed fixtures; from `scripted-class-cut`, `emdash-test-audit`, `satellite-chain-test-audit`, `satellite-render-test-audit`, `satellite-plan-test-audit`, `satellite-content-test-audit`, `deploy-test-audit`, `site-build-test-audit`, `hook-guard-test-audit`, `hook-cli-test-audit`, `hook-lane-test-audit` and `shared-workflow-test-audit` the surviving test files, custom runner commands, trimmed fixtures and any files over 512 KB reported with a waiting reader.
- **New defect introduced — stale `Precondition` in `verify-root-collapse/design.md`:**
  - **Evidence:** `design.md` `## Leaf architecture` says `Precondition (door step on main, recorded in CHART.md Pending steps): the learnings/LESSONS.md line and learnings/history/2026-12-04-rerun-unnamed-setup.md are committed before this leaf is dispatched.` Verified via `git show --stat 9e0b7d8aa7` and `forks/split.md` `## Leaf review` `4a`: both files are already committed on local `main` as `9e0b7d8aa7`.
  - **Replacement text (`verify-root-collapse/design.md` `## Leaf architecture`, `Precondition` line):**
    > Precondition (completed on local `main` at `9e0b7d8aa7`, recorded in `forks/split.md` `## Leaf review` `4a`): `learnings/LESSONS.md` and `learnings/history/2026-12-04-rerun-unnamed-setup.md` are committed so criterion 7 retires them cleanly in one diff.

### `kept-spines/seo-planning-spine-trim`
- **Item 1 (`What` + `T3` cross-leaf readers):** **landed** (`.claude/hooks/tests/fixtures/keyword-intent/` is also cleanly assigned here as its single owner).
- **Item 2 (`readiness.yaml` proofs):** **landed.**

### `kept-spines/client-voice-spine-trim`
- **Item 1 (`What` + `T3` cross-leaf readers):** **landed.**
- **Item 2 (`readiness.yaml` proofs):** **landed.**

### `kept-spines/backlink-spine-trim`
- **Item 1 (`What` + `T3` cross-leaf readers):** **landed.**
- **Item 2 (`T4` N/A for step-bench capture scripts):** **landed.**
- **Item 3 (`readiness.yaml` proofs):** **landed.**

### `kept-spines/site-build-spine-trim`
- **Item 1 (`What` owning `csp-spine/`, `mockup-video/`, `mockup-bundle/` outright + `T3` cross-leaf readers + `shared-workflow-test-audit` `blocked-by`):** **landed.**
- **Item 2 (`readiness.yaml` proofs):** **landed.**

### `kept-spines/satellite-spine-trim`
- **Item 1 (`What` full path for `run-fixture-network.ts`, render defect vs `site-address-binding.test.ts`, `dilutor-eligibility.json` 529 KB & 12 readers):** **landed.**
- **Item 2 (`T3` cross-leaf readers + `T4` N/A):** **landed.**
- **Item 3 (`readiness.yaml` proofs):** **landed.**

### `kept-spines/walk-replay-fixture-trim`
- **Item 1 (Done-criterion 2 covering the 5 non-walk-control readers):** **landed.**
- **New defect introduced (minor `shapes.md` strictness) — Done-criterion 2 lists 5 test filenames directly:**
  - **Evidence:** `walk-replay-fixture-trim/brief.md` `## Done-criteria` item 2 names `satellite-review-spine.test.ts`, `photo-carry.test.ts`, `rendered-review-case-labels.test.ts`, `removal-pins.test.ts`, and `check-unit-outcome-proof.test.ts` (`shapes.md` `## Preflight and validation` refuses criteria naming test files).
  - **Replacement text:**
    - In `walk-replay-fixture-trim/brief.md` `## Done-criteria`, replace item 2 with:
      > 2. Every walk-control replay check and every other tracked reader of this folder (listed in `design.md` `Consumers`) passes before and after with the same per-case output, recorded; no test file changes.
    - In `walk-replay-fixture-trim/design.md` `## Leaf architecture`, replace the `Consumers:` line with:
      > Consumers: `unit-outcome-spine.test.ts` and the walk-control replays (lean-walk-control) read manifest paths and hash bytes; other tracked readers on base are `satellite-review-spine.test.ts`, `photo-carry.test.ts`, `rendered-review-case-labels.test.ts`, `removal-pins.test.ts`, and `check-unit-outcome-proof.test.ts`; `verify-root-collapse` lists the transcripts over 512 KB.

### `kept-spines/technical-seo-spine`
- **Item 1 (`11 files over 512 KB` count + `validate-handoff-schema.test.ts` reader + audit-side scope per `1a`):** **landed.**
- **New defect introduced (minor `shapes.md` strictness) — Done-criterion 3 names `validate-handoff-schema.test.ts` directly:**
  - **Evidence:** `technical-seo-spine/brief.md` `## Done-criteria` item 3 includes `"(deletion run over every reader, including walk-control validate-handoff-schema.test.ts)"`.
  - **Replacement text:**
    - In `technical-seo-spine/brief.md` `## Done-criteria`, replace item 3 with:
      > 3. The owned fixture folders hold no file over 512 KB and no file no tracked test reads (deletion run over every reader, wait-bucket readers included), and the consuming scripts write the same output before and after the trim (recorded).
    - In `technical-seo-spine/design.md` `## Leaf architecture`, append to `Consumers:`:
      > `validate-handoff-schema.test.ts` (walk-control) also reads `.claude/hooks/tests/fixtures/technical-seo-crawl/` and must stay green under the deletion run.

### `test-cuts/scripted-class-cut`
- **Item 1 (Done-criteria 1–3 removing count, `blueprint-team-record.test.ts`, and `framework:verify:cheap`):** **landed.**
- **New defect introduced (blocking) — Done-criterion 3 `git grep` cannot pass on HEAD:**
  - **Evidence:** Regenerated `scripted-class-cut/brief.md` `## Done-criteria` item 3 reads `"No surviving tracked file references a deleted file: bun run hooks:typecheck passes on the leaf head, and a git grep for each deleted file's name outside the deleted set finds nothing (covers skill tests outside typecheck)."` Ran `git grep -l -F <basename>` for all 35 approved files on `main` `9e0b7d8aa7`: **all 35 match outside the deleted set**. Outside `issues/`, hits exist in files `scripted-class-cut` may not edit:
    - `.claude/hooks/selftest-timings.json` (`blueprint-team-record.test.ts`, `photo-intake-resolve.test.ts`, `spec-root-exit-probe.test.ts`, `variant-handoff-examples.test.ts`)
    - `learnings/LESSONS.md` and `learnings/history/*.md` (`architecture-url-depth.test.ts`, `heading-only-instructions.test.ts`, `teardown-timeout.test.ts`)
    - `.claude/skills/_shared/libraries/schema-plan/schema-plan.md` (`schema-plan.test.ts`)
    - 10 committed `.jsonl` transcripts under `fixtures/` and `recordings/` (`blueprint-team-record.test.ts`, `schema-guide-types.test.ts`, `run-log-facts-proof.ts`, `schema-plan.test.ts`, `pool-smell.test.ts`)
  - **Replacement text (`scripted-class-cut/brief.md` `## Done-criteria`, item 3):**
    > 3. No surviving code or script config imports or runs a deleted file: `bun run hooks:typecheck` passes on the leaf head, and a `git grep` over tracked `package.json`, `*.ts`, `*.tsx`, `*.js`, `*.mjs`, and `*.cjs` files outside the deleted set finds no import, require, or command reference to any deleted file (historical `issues/`, `learnings/`, `*.md`, `*.jsonl`, `.claude/hooks/selftest-timings.json`, and code comments excluded).

### `test-cuts/emdash-test-audit`
- **Item 1 (`A4` vs `A5` contradiction on 3 files):** **landed.**
- **Item 2 (production `freeze-check.spec.ts` removed from `Owned test files` and excluded, counts synced to `98 files, 30687 lines`):** **landed.**

### `test-cuts/satellite-chain-test-audit`
- **Item 1 (`A4` vs `A5` contradiction on 5 `R+C` files):** **landed.**

### `test-cuts/satellite-render-test-audit`
- **Item 1 (`blocked-by: [..., "renderer-sweep-trigger"]` + newest-version cases of `site-address-binding.test.ts` protected):** **landed.**
- **New defect introduced (editorial duplicate in `brief.md` `## What`):**
  - **Evidence:** `satellite-render-test-audit/brief.md` `## What` writes `"Consumes from renderer-sweep-trigger the earlier-version loop moved behind the gate."` immediately before `"Consumes: ...; from renderer-sweep-trigger the earlier-version loop moved behind the gate."`.
  - **Replacement text (`satellite-render-test-audit/brief.md` `## What`):** delete the standalone sentence `"Consumes from \`renderer-sweep-trigger\` the earlier-version loop moved behind the gate."` before `"Consumes:"`.

### `test-cuts/satellite-plan-test-audit`
- Was `no change` in `leaf-review-C.md`; no leaf-specific defect introduced (only the shared `Owned:` wording below).

### `test-cuts/satellite-content-test-audit`
- Was `no change` in `leaf-review-C.md`; no leaf-specific defect introduced (only the shared `Owned:` wording below).

### `test-cuts/deploy-test-audit`
- **Item 1 (`A4` vs `A5` contradiction on 3 `R+C` files):** **landed.**
- **Item 2 (`pagespeed/recorded-psi-200.json` + cross-leaf readers of `dataforseo/locations-us.json`):** **landed.**
- **Item 3 (excluded double-run lines `test:cf-domain-purchase:fixtures` and fixture-verifier of `test:lens-connector`):** **landed.**

### `test-cuts/site-build-test-audit`
- **Item 1 (`dev-build-astro/test/remote-image/site/src/assets/hero.jpg` 557 KB):** **landed.**
- **Item 2 (excluded `test:script-execution-gate` + shared fixture rule):** **landed.**

### `test-cuts/hook-guard-test-audit`
- **Item 1 (`unit-verdict-blocks.test.ts` moved into `### Owned test files` as `R8`, counts synced to `77 files, 16162 lines`):** **landed.**
- **Item 2 (`skills:scan` / `scan-skill-shape.test.ts` reconciled + `context-delivery/` and `video-intake/` assigned):** **landed.**

### `test-cuts/hook-cli-test-audit`
- **Item 1 (`removal-pins.test.ts` moved to `shared-workflow-test-audit`, counts synced to `99 files, 20172 lines`):** **landed.**
- **Item 2 (shared `>512 KB` folders assigned):** **landed** (`internal-gate-function/` and `workflow/scripts/recordings/variant-count-proofs/` assigned here; `keyword-intent/` cleanly assigned to prerequisite `seo-planning-spine-trim`). Also verified that dropping `verify-pin-unlock` from `hook-cli-test-audit/state.yaml` `blocked-by` is safe (`hook-cli-test-audit` owns no `framework:verify` custom runner; its only named script is `hooks:parity`, outside `framework:verify`).

### `test-cuts/hook-lane-test-audit`
- **Item 1 (`A4` vs `A5` contradiction on `fixture-weave-recorder-repair.test.ts` `R2 C`):** **landed.**
- **Item 2 (runner double-run list narrowed to the 6 scripts in `scratch-root-inventory.test.ts` / `scratch-writer-isolation.test.ts`, removing `skills:scan` and `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`):** **landed.**
- **Item 3 (`url-rule-local/`, `url-rule-national/`, `finished-site-review/` assigned):** **landed.**

### `test-cuts/shared-workflow-test-audit`
- **Item 1 (`removal-pins.test.ts` moved into `### Owned test files`, counts synced to `95 files, 26256 lines`):** **landed.**
- **Item 2 (explicit ownership of the 8 remaining non-P2 `run-*-proof.ts` runners under D4):** **landed.**
- **Item 3 (`blocked-by: [..., "site-build-spine-trim"]` + `Consumes:`):** **landed.**
- **Item 4 (double-run exclusions + `declared-surfaces/`, `shape-inline-trace/`, `coverage-unavailable-guard/` assigned):** **landed.**

### Companion sync notes (`ISSUE.md` and `partition.py`)
- **landed.** Verified all 11 audit leaf `(files, lines)` pairs match identically across `test-cuts/ISSUE.md`, `brief.md`, and `design.md` `### Owned test files`, and `kept-spines/ISSUE.md` matches `11 files over 512 KB` for `technical-seo-spine`.

### Cross-audit new defect introduced — `design.md` `## Leaf architecture` `Owned:` points `"below"` for assigned shared fixture folders
- **Evidence:** In all 11 audit `design.md` files (`## Leaf architecture`), `Owned:` reads `"the shared fixture folders assigned to this leaf below"`, yet the `Assigned shared fixture folders:` line appears only in `brief.md` `## What` (`hook-cli-test-audit`, `hook-guard-test-audit`, `hook-lane-test-audit`, `shared-workflow-test-audit`) and nowhere below in `design.md`.
- **Replacement text (all 11 audit `design.md` files, `## Leaf architecture` `Owned:`):**
  > replace `the shared fixture folders assigned to this leaf below` with `the shared fixture folders assigned to this leaf in brief.md`.

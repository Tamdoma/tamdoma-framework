# Sub-brief U1: dilutor-fit contract, producer script, subroutine, routes

Worktree: /home/ivan/.akrogon/worktrees/framework/dilutor-fit-u1

## 1. Goal

Create the dilutor eligibility artifact contract, the `dilutor-fit.ts` producer CLI, the research finalize subroutine that declares the fit rule, and the skill route wiring (plan D1, D2, D3, D4).

## 2. Acceptance criteria

1. `bun .claude/skills/arch-discover-providers/scripts/dilutor-fit.ts --preview --network-config <cfg> --output-dir <00-net> --out <path>` writes `{ binding: {config_sha256, pages_sha256, citations_sha256}, pages: [{site_id, slug, display_title, page_kind, subject, count}], citations: [{url, title}] }`, failing non-zero when the shared draw preview is uncertified or any site failed.
2. `--freeze ... --judgments <path> [--now <iso>]` validates a `fit-judgments.json` `{ pages: [{site_id, slug, eligible: [url]}] }`: exact page coverage of the previewed pages and every eligible URL in citations.json; writes `<output-dir>/dilutor-eligibility.json` schema-valid.
3. `--check` prints `OK <n> pages` (exit 0) or `MISSING`/`STALE <axis>`/`INVALID` non-zero.
4. `arch-discover-providers/SKILL.md` `finalize` and `default` routes append `finalize/dilutor-fit`; the subroutine table gains it; `build-pools-file.md` documents the resume-at-fit step after preflight exit 0.
5. `arch-discover-providers/test/fit-helpers.ts` exports `previewFitInput(configPath, outputDir)`, `writeEligibility(configPath, outputDir, ledgerPath, judgments, now)`, `FitJudgments`.

## 3. Read-first list

- `.claude/skills/_shared/scripts/site-draws.ts` — `previewSiteDraws` (returns `DrawPreview`), `readPlanCitations`, `dilutor_counts` per site.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `main(argv, stdout, stderr): number` CLI pattern, `halt` style `HALT: <CODE>: <detail>`.
- `.claude/skills/_shared/libraries/artifact-contract.ts` — loader pattern (`loadJsonArtifact`, `parseWithSchema`, `ArtifactPrefix` union, `ArtifactLoadStop`).
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` — how a sibling contract wires schema+loader.
- `.claude/hooks/infrastructure/hash-canonical.ts` — `sha256`, `stableJsonForHash`.
- `.claude/skills/arch-discover-providers/SKILL.md`, `subroutines/finalize/build-pools-file.md`, `subroutines/finalize/build-providers-file.md`.
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json` — schema style.
- This skill folder's `ponytail.md` (`~/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

New files you own:
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — the shared contract. Exports:
  - `interface FitPage { site_id: string; slug: string; display_title: string; page_kind: string; subject?: string; count: number }`
  - `interface FitInput { binding: { config_sha256: string; pages_sha256: string; citations_sha256: string }; pages: FitPage[]; citations: { url: string; title: string }[] }`
  - `interface EligibilityFile { schema_version: '1.0.0'; network_id: string; generated_at: string; binding: { config_sha256: string; pages_sha256: string; citations_sha256: string }; pages: { site_id: string; slug: string; eligible: string[] }[]; recording?: { revision: string; captured_at: string; command: string } }`
  - `pagesHash(previewSites)`: `sha256(stableJsonForHash(sites.map(s => ({site_id, pages: sitemap.pages.map(p => ({slug, display_title, page_kind}))}))))` — one canonical definition; producer and loader both call it.
  - `fitInput(configRaw, preview: DrawPreview, citations: FrozenCitation[], citationsBytes: Buffer): FitInput` — binding + pages (count from `dilutor_counts`) + citations.
  - `loadDilutorEligibility(path): EligibilityFile` — schema-validated loader via the artifact-contract pattern; add `'ELIGIBILITY'` to `ArtifactPrefix` in `_shared/libraries/artifact-contract.ts` (you own that one-line union change).
  - `eligibleBySlug(file: EligibilityFile): Map<string, Set<string>>` keyed `site_id/slug`.
  - `assertFitCurrent(file: EligibilityFile, expected: {configHash, pagesHash, citationsSha256})`: throws `HALT: PLAN_FIT_STALE: <file>: <axis> differs` naming the first differing axis, axis order config → citations → pages. Compare against the values the caller computed.
  - `validateEligibility`: the compiled ajv validator (schema path resolved file-relative to `arch-discover-providers/schemas/dilutor-eligibility.schema.json`, like link-allocator resolves the dilutors schema cross-skill).
  - `buildEligibilityFile(judgments, fitInput, now): EligibilityFile` — validates coverage/subset, returns the doc (producer + test helper share it).
- `.claude/skills/arch-discover-providers/schemas/dilutor-eligibility.schema.json` — draft 2020-12, `$id` `https://tamdoma.local/schemas/arch-discover-providers/dilutor-eligibility.schema.json`, `additionalProperties: false` throughout, `eligible` items `format: uri`, `binding` required with the three `pattern: ^[0-9a-f]{64}$` fields, `recording` optional.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — CLI `main(argv, stdout, stderr): number | Promise<number>` (async is fine; the test awaits it). Flags: `--network-config`, `--output-dir`, `--out`, `--judgments`, `--now`, and mode `--preview|--freeze|--check`. Ledger: read `ledger.json` from `dirname(--network-config)` when it exists, else `null`. Derive `artifact_root` as `dirname(--output-dir)`. Errors: `HALT: DILUTOR_FIT_PREVIEW_FAILED`, `HALT: DILUTOR_FIT_JUDGMENTS_INVALID` naming the offending page/URL, `HALT: DILUTOR_FIT_INVALID` for schema, `USAGE` on bad flags (exit 2). `--check` prints to stdout `OK <n> pages` or `MISSING dilutor-eligibility.json`/`STALE <axis>`/`INVALID <detail>` and exits 0 only on `OK`.
- `.claude/skills/arch-discover-providers/subroutines/finalize/dilutor-fit.md` — states the fit rule verbatim: *"A citation is eligible for a page when a reader of that page's subject would find the citation's stated topic relevant evidence. Judge each citation only on its title and URL against the page's subject/display_title; mark exactly the eligible subset, at least `count` URLs per page when the pool allows."* Procedure: run `--preview`, judge per page into `<output-dir>/fit-judgments.json`, run `--freeze`, confirm `--check` prints `OK`. Surface `HALT:` lines verbatim, never patch observations or judgments to force coverage.
- `.claude/skills/arch-discover-providers/test/fit-helpers.ts` — `previewFitInput(configPath, outputDir)` runs the same preview+binding (reuse `dilutor-contract.ts` functions, not a copy); `writeEligibility(configPath, outputDir, ledgerPath, judgments, now)` builds+validates+writes `dilutor-eligibility.json` next to `--output-dir`; `FitJudgments { pages: {site_id, slug, eligible: string[]}[] }`. These run in-process (import the contract), not through the CLI.
- Modified: `arch-discover-providers/SKILL.md` (both route arrays + subroutine table row + Output bullet for `dilutor-eligibility.json` + one validation-checklist line), `subroutines/finalize/build-pools-file.md` (after the exit-0 preflight paragraph: run `bun scripts/dilutor-fit.ts --check`; `OK` completes with no writes, `MISSING`/`STALE`/`INVALID` resumes at `finalize/dilutor-fit` — never passes as fitted, never halts), `_shared/libraries/artifact-contract.ts` (`ArtifactPrefix` union gains `'ELIGIBILITY'`).

`fit-judgments.json` and `fit-input.json` live under `<output-dir>` (00-network). `generated_at` takes `--now` or `new Date().toISOString()`.

## 5. Do-not, reasons and exceptions

- Do not touch `build-pools.ts` or `network-plan.ts`, `link-allocator.ts`, `site-draws.ts` — pool-parity owns `--check`, U2/U3 own the consumers. Exception: none; return a mismatch instead.
- Do not write or edit any test file, including `test/fit-helpers.ts` is yours but `test/dilutor-fit.test.ts` is locked: its imports define the helper names above verbatim.
- Do not add WebSearch or judgment logic to the script: it validates and binds, the model judges.
- Do not weaken the schema to accept missing pages: exact coverage is the check.
- A planned test that is red for a reason your code can't fix is a mismatch returned to me, not a test edit.

## 6. Ordered steps

1. Write `dilutor-eligibility.schema.json` + `dilutor-contract.ts` + the one-line `ArtifactPrefix` extension. Acceptance: file typechecks (`bun run hooks:typecheck` is whole-repo; use `bun build --no-bundle` or import it in a `bun -e` line).
2. Write `dilutor-fit.ts`. Acceptance: `--check` on a dir without the artifact prints `MISSING` and exits 1.
3. Write `fit-helpers.ts`, `dilutor-fit.md`, SKILL.md + build-pools-file.md edits.
4. Run the targeted tests below; iterate until the producer test passes and the plan-side test fails only inside `network-plan` (missing loader), which is U3's scope — check its failure message confirms the producer side is right.

Advisory: about 8 files, under 40 turns.

## 7. Commands

- `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` — must end green.
- `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` — expected still red but only at the `network-plan` load boundary (`PLAN_FIT_*` or missing loader), not at `fit-helpers` import or preview.
- `bun test ./.claude/skills/arch-discover-providers/test/` — existing suite stays green.
- Keep output through `akrogon run-check --name <label> -- <cmd>`; cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit one commit on the detached worktree (any message, `feat:` style, no co-author). Report back:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

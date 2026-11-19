# Review A: wrangler-config

Base: `d4cd6387dd9993a041d8bd94293a231036485369` · Reviewed head: `daab3a2749dd80f27b234dcc19454300c611e1e6` · Slot A check.review, 2026-11-18.

## Verdict: ready

## Diff vs brief/design/plan

- **C1** — `.toml` → `smol-toml`, `.json`/`.jsonc` → `jsonc-parser { allowTrailingComma: true }` with `ParseError[]` failure; `stripJsonComments` deleted; deps declared at lockfile versions 3.3.1/1.8.0 (`bun.lock` workspace block only). Matches design 1a. Green: `wrangler config parses TOML discovered beside dist and JSON/JSONC by explicit flag`.
- **C2** — `parseWranglerConfig` routes read/parse/non-plain-object/unknown-extension failures into `errors[]` naming the path; missing `assets` table names `[assets] directory`; three field rules kept verbatim. Matches design 1a + correction. Green: `wrangler config failures are report errors naming the path` (6 sub-cases).
- **C3** — `selectWranglerConfig`: explicit wins, discovery in `path.dirname(distRoot)` over the three names, skip records `{status:"skipped", reason}` outside `errors[]`, ambiguity errors naming the files with `wrangler_config` absent, `{status:"checked", path}` on every selected config; field emitted by conditional spread so selection failure stays absent. Matches design 2a + correction. Green: `wrangler discovery skips, checks one and refuses many` (5 sub-cases).
- **C4** — `extension.yaml` drops `wrangler_config_path`; the subroutine doc passes the flag only when the input is given and documents beside-dist discovery. Green: `the redirect-continuity-verify step discovers wrangler.toml without a flag` parses the live manifest and runs the flag-free CLI.
- **C5** — schema admits `wrangler_config` closed (`additionalProperties:false`, `status` enum, optional `path`/`reason`); `validateCoverageReport` runs before every write — all three emit shapes exercised inside the 83 green cases.
- Design exclusions honored: `run_worker_first` array and assets-only `main` stay out (recorded-only dissent); `Bun.TOML`/`Bun.JSONC` avoided per engine floor.

## Contract and doc surface

- `VerifyInputs.wranglerConfigPath` stays optional in the `.ts`, `SKILL.md`, and every `verify/*` frontmatter (shared optional block, unchanged) — `pretool-skill.test.ts`/`validate-handoff-schema.test.ts` 346/346 green.
- No `AREA.md` in the diff; `.claude/skills/AREA.md:16` covers `wrangler-bin.ts` resolution, not config parsing — no documented behavior changed there.
- `redirect-continuity.md` prose matches the new semantics verbatim (conditional flag, beside-dist discovery, skip vs fail).
- Report: `implementation/report.md` maps all five criteria to passing runs; verify receipt green on head; no grants/paid ops — nothing to audit.

## Nits

- N1: `flagFor` in the C4 test still maps `redirect_coverage_report_path → --report` although the loop skips that key first; dead entry, self-documenting intent, no behavior impact. Would promote only if a second consumer misreads it.
- N2: `parseWranglerConfig` error text says "JSON parse failed" for `.jsonc` files too; cosmetic naming drift from `jsonc-parser`, no criterion consequence.

## Fixes

None.

## Operator actions

None.

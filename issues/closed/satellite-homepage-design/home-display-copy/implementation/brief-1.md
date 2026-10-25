# Worker brief U1 — home-display foundation (plan wave 1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/home-display-copy-u1` (created for you with `git worktree add --detach` at the leaf's committed HEAD; install deps there first: `bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

Plan decisions D1, D2, D3, D4, D8, D9 (leaf `plan.md`): the `04-content/home-display.json` sidecar boundary module, the shared field check, the `assertClaimBindings` split, and the `check-home-display.ts` gate script. Everything the wave-2 units import lands here.

## 2. Numbered acceptance criteria

1. `scripts/home-display.ts` exists and exports: `HomeDisplay` type `{schema_version: 1, headline: {text, claims}, lines: {text, claims}[]}` (lines 0–3, `claims: ClaimBinding[]`); `parseHomeDisplay(value, siteId)` validating the full shape including each claim's `ClaimBinding` fields and throwing `HOME_DISPLAY_INVALID: <field> <detail>`; `DISPLAY_COPY_RULE` string; `homeDisplayFieldErrors(field, ctx): {code, detail}[]` and `assertHomeDisplayField(field, ctx): void` (throws first error).
2. `content-weaver-contract.ts` exports `assertFieldClaimCoverage(text, bindings, geography)` performing the claim rule without page link checks; `assertClaimBindings` keeps its exact signature and behavior (all existing error codes and order preserved).
3. `scripts/check-home-display.ts` exits 0 on a valid sidecar, prints `HOME_DISPLAY_INVALID: site=<id> file=<path> field=<name> code=<CODE> detail=<detail>` lines and exits 1 on failures; never writes.
4. Committed planned tests pass: `bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` fully green; `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` green (no behavior change); `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` green.
5. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'home-display'` still fails exactly as before (the display emit path is wave 2) — verify the 4 failing tests fail the same way, not that they pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-homepage-design/home-display-copy/plan.md` — decisions D1–D4, D8, D9
- `scripts/content-weaver-contract.ts` — `assertClaimBindings` (~:886), `resolveBinding` (~:833), `ClaimBinding` (~:636), `scanPageLinks`, `loadProvidersDossier`, `buildReviewProperNounAllowlist`, `buildPageProperNounAllowlist`, `assertKnownProperNouns`, `parseRanking`
- `scripts/assemble-page.ts` — `unknownProperNoun` (:221), `EMPTY_GEOGRAPHY`
- `scripts/check-chrome-set.ts` — gate-script shape to mirror (whole file, 84 lines)
- `scripts/verify-network.ts` :336–:352 — allowlist assembly to mirror in `loadDisplayCheckCtx`
- `test/home-display.test.ts` — the committed red tests defining expected exports/messages
- `test/fixtures/providers.json` — dossier fixture
- `test/run-in-process.ts` — how the gate test invokes `main`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files this unit owns (all under `.claude/skills/write-satellite-content/`):

- `scripts/content-weaver-contract.ts` — split per plan D3: extract the shared claim-coverage core into exported `assertFieldClaimCoverage(text: string, bindings: ClaimBinding[], geography: DossierGeography): void`. It throws `RAW_URL_IN_TEXT`, `CLAIM_BINDING_UNKNOWN_FACT`, `CLAIM_BINDING_MISSING` — and never `CLAIM_BINDING_WRONG_PROVIDER`, `DILUTOR_*`, `OUTBOUND_*`, `RANK_*`, `PROVIDER_*`, `CLIENT_LINK_*` codes (fields are link-free; a printed dossier number covered by a valid resolved binding is covered). `assertClaimBindings` keeps its signature and identical behavior: same codes, same order (raw-URL check still precedes link checks; WRONG_PROVIDER still fires inside the page scan). Extract a private `assertPageLinks` for the anchor/dilutor/outbound block. No flag parameter.
- `scripts/home-display.ts` (new) per plan D1/D2/D4/D9. `loadDisplayCheckCtx(siteRoot, siteCfg, dossier): {allowlist, geography}`: site allowlist exactly as `verify-network.ts` `loadSite` builds it — `geography === null ? [dossier.client.name, city, ...(authorName ? [authorName] : [])].sort() : buildReviewProperNounAllowlist(geography, persona, suppliedFacts)` where `city = siteCfg.target_city` (honor `per_site_overrides` target_city like `siteCity()` at verify-network.ts:297–303), `persona = loadPersona(join(siteRoot,'01-persona','persona.json'))`, `suppliedFacts = normalizeSuppliedFacts(siteCfg.supplied_facts)` — then `buildPageProperNounAllowlist(allowlist, homePage.display_title, homePage)` over the sitemap page whose `page_kind === 'home'` (load via `loadSitemap` from `arch-differentiate-satellite-anatomy/scripts/sitemap-contract`). `homeDisplayFieldErrors` collects: `DISPLAY_LINK_FORBIDDEN` when `scanPageLinks(text)` (export it if needed) finds a non-image link; `UNKNOWN_PROPER_NOUN` via `unknownProperNoun` (detail carries the returned term); claim-rule codes via `assertFieldClaimCoverage` try/catch. `assertHomeDisplayField` throws `Error('<CODE>: <detail>')` of the first error. `DISPLAY_COPY_RULE` is the normative statement of the proper-noun + claim rule for display fields — write one precise paragraph a writer can follow (noun allowlist, dossier-number binding rule, no links/URLs).
- `scripts/check-home-display.ts` (new) per plan D8: args `<network_config_path> <network_root> <site_id> <providers_path>`; `resolveRepoPathField` each path arg like check-chrome-set; read config JSON, find `sites[]` entry for `site_id` (missing → `HOME_DISPLAY_INVALID` line, exit 1); `loadProvidersDossier(providersPath)`; `loadDisplayCheckCtx`; missing `04-content/home-display.json` → `HOME_DISPLAY_INVALID` line naming the file, exit 1; `parseHomeDisplay` on the JSON; `homeDisplayFieldErrors` per field (`headline`, `lines[0]`…); one printed line per error, exit 1 on any, 0 clean. `export async function main(args)` + `if (import.meta.main)` like check-chrome-set.

Tests are already committed (`test/home-display.test.ts`, `test/verify-network.test.ts` display block) — write and edit no test file.

Prerequisites: none (wave 1). Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests belong to A; a wrong or red planned test is a mismatch return, not a fix. Exception: none.
- Do not change `assertClaimBindings`'s signature, codes, or error order — page behavior must be byte-identical. Exception: none; a needed behavior change is a mismatch.
- Do not add link-checks to the field path (`CLAIM_BINDING_WRONG_PROVIDER`, dilutor/outbound/rank/provider-link codes) — fields carry no links, per plan D2. Exception: none.
- Do not add `display` to `ROUTE_KINDS`, do not touch `verify-network.ts`, `SKILL.md`, `verification-gates.json`, `write-satellite-batch` — those are wave-2 units. Exception: none.
- Do not create new dependencies or schema JSON files — the boundary parser is hand-rolled like `parseChromeJson`. Exception: none.
- Return a mismatch (conflicting requirement, actual code evidence, smallest brief correction) instead of widening scope or changing an interface. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree; read plan D1–D4/D8/D9 and `test/home-display.test.ts` (criteria 1–4).
2. Split `assertClaimBindings` in `content-weaver-contract.ts` (criterion 2); run `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — green.
3. Write `scripts/home-display.ts` (criteria 1, 4).
4. Write `scripts/check-home-display.ts` (criterion 3).
5. Write `subroutines/targeted/display-copy.md` and `subroutines/targeted/repair-display.md` — minimal docs that embed `DISPLAY_COPY_RULE` verbatim (the committed test reads both files and asserts the constant's text appears in each). display-copy.md: frontmatter `name: display-copy`, `parent_skill: write-satellite-content`, `inputs.required` keys `network_config_path` (path), `network_root` (path, path_class workspace-artifact-root), `providers_path` (path), `site_id` (string); body instructs: read the site's home body `04-content/pages/home.md`, `providers.json`, persona `editorial_identity`, `supplied_facts`; write exactly `04-content/home-display.json` `{schema_version:1, headline:{text,claims}, lines:[{text,claims}]}`, lines ≤ 3, plain text, no links; each printed dossier number carries a same-field `claims` binding; embed `DISPLAY_COPY_RULE` text. repair-display.md: `name: repair-display`, same parent, inputs `path`/`spec_path`/`output_path` like repair-chrome.md; instructs rewriting only the named `home-display.json` to resolve every `repair.items` line, same rule text.
6. Run `bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` — all green (criterion 4).
7. Run `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'home-display'` — confirm the 4 display tests still fail as before (emit path is wave 2) and the 2 guard tests pass.
8. `bun run hooks:typecheck` if your files are covered by its tsconfigs; fix only your files' errors.
9. Commit your chunk on the worktree's detached HEAD: `feat(home-display-copy): display sidecar module, shared field check and gate script`. Do NOT commit `test/verify-network.test.ts` — it is already committed; your diff must not touch it.

Advisory size: about 5 files, under 60 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` — must be fully green
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — green (no behavior change)
- `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — green
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'home-display'` — 4 fails unchanged, 2 guards pass
- `bun run hooks:typecheck` — only your own files' errors are yours

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria 1–5 met, one commit on the worktree HEAD with the commit ID reported. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

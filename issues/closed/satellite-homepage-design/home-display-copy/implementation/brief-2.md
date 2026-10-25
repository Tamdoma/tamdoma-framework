# Worker brief U2 — verify-network display check (plan wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/home-display-copy-u2` (detached at leaf HEAD `69c9d4a44`; run `bun install --frozen-lockfile --backend=copyfile` there first). U1 already landed: `scripts/home-display.ts` and `scripts/check-home-display.ts` exist — read them before editing.

## 1. Goal

Plan decisions D5 and the `verify-network.ts` half of D6: `verify-network` checks each affected site's `04-content/home-display.json` when the file exists, emits a `display`-kind repair unit on failure, and writes a display repair brief. Sites without the file verify byte-identically as before (criterion 4).

## 2. Numbered acceptance criteria

1. New `checkHomeDisplay(buckets, site)` runs in the per-site loop (with `checkChrome`) and is a no-op when `04-content/home-display.json` is absent.
2. When the file exists: JSON parse → `parseHomeDisplay` → `homeDisplayFieldErrors` per field. Failures push items into a non-page bucket `unit_id <site>/home-display`, `unit_type 'display'`, `slug 'home-display'`, `path <site>/04-content/home-display.json`, `page_unit: false`. Parse/malformed failures emit `home_display_invalid` items; field failures reuse `unknown_proper_noun`, `claim_binding_missing`, `claim_binding_unknown_fact`, `raw_url_in_text`, `display_link_forbidden` with detail strings naming `headline` or `lines[n]` (and the term/number where the error carries one).
3. `ITEM_KIND` gains `home_display_invalid: 'display'` and `display_link_forbidden: 'display'` so emit never sees an unmapped code from a display bucket.
4. The findings-map kind resolution forces `kind: 'display'` for `unit_type === 'display'` (shared codes like `unknown_proper_noun` must not resolve `paragraphs` via `KIND_ORDER`).
5. `repairBrief` handles `unit_type === 'display'`: emits `{site_id, editorial_identity, supplied_facts? (only when present), proper_noun_allowlist (site allowlist + home page entities, as the display ctx builds it), provider_context: site.geography}` — written at `04-content/briefs/repairs/home-display.json` via the existing specRel path.
6. `evidenceRel` for non-page buckets already returns `bucket.path` — confirm and leave.
7. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` fully green, including the 6 `home-display` tests (committed, expected red until this lands).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-homepage-design/home-display-copy/plan.md` — D5, D6
- `scripts/verify-network.ts` — `checkChrome`/`chromeBucket` pattern (:683–:724), `ITEM_KIND` (:103+), per-site loop in `main` (:1245+), `repairBrief` (:1100+), findings map + `KIND_ORDER` emit (:1337+), `loadDisplayCheckCtx` equivalents in `loadSite` (:311–:352)
- `scripts/home-display.ts` — `parseHomeDisplay`, `homeDisplayFieldErrors`, `loadDisplayCheckCtx`, `HomeDisplayHalt`
- `test/verify-network.test.ts` `describe('home-display')` (appended at file end) — committed expectations
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `scripts/verify-network.ts` only. No other files; the test file is committed and must not be touched.

Interfaces already landed by U1:
- `parseHomeDisplay(value: unknown, siteId: string): HomeDisplay` — throws `HomeDisplayHalt` (`HOME_DISPLAY_INVALID: site field: detail`, `.field`, `.detail`).
- `homeDisplayFieldErrors(field, ctx): {code, detail}[]` where ctx is `{allowlist, geography}`.
- `loadDisplayCheckCtx(siteRoot, siteId, config, dossier): DisplayCheckCtx` — builds the same allowlist loadSite builds plus home-page subject entities. Reuse it: the `SiteCtx` already holds `site.siteId`, `contentDir`; the check needs `siteRoot` (dirname of contentDir or join(artifactRoot, siteId)), config and dossier — both available in `main`'s `inputs`. Pass what's needed; add nothing to `SiteCtx` unless required.

Notes:
- `checkHomeDisplay(buckets, site, inputs)` signature — it needs `inputs.config` and `inputs.dossier` for `loadDisplayCheckCtx`.
- Site geography comes from `site.geography` (loadSite already resolves it); `loadDisplayCheckCtx` re-resolves the same — fine, keep the call simple and pass `inputs.config`, `inputs.dossier`.
- An unparseable JSON or `HomeDisplayHalt` → one `home_display_invalid` item (detail = error detail). Other thrown errors → treat like `checkChrome`'s non-ChromeCopyHalt path: rethrow is wrong here — instead push `home_display_invalid` with `String(error)` detail ONLY for `ArtifactLoadStop`-style artifact errors? No: keep it simple — JSON parse errors and `HomeDisplayHalt` produce items; anything else propagates to halt, mirroring `checkSite` in check-chrome-set.ts.
- Display findings must never be `page_unit` and never get `update` blocks; `repairBrief`'s display branch returns before cycle processing (`if (cycleIdeas === null || cycleId === null) return base` — place the display return at the top, like the chrome branch).

## 5. Do-not, reasons and exceptions

- Do not edit `test/verify-network.test.ts` or any test — planned tests belong to A. A red planned test is a mismatch, not a fix. Exception: none.
- Do not change `checkPage`, page checks, chrome checks, or emit/doc shape for existing kinds — criterion 4 is byte-identical behavior for sites without the file. Exception: none.
- Do not add `display` to `ROUTE_KINDS` in `gate-repairs.ts` — U3 owns it (the emit green-run depends on both landing; you can't test the full emit until U3 lands — that's fine, A integrates). Wait — actually ROUTE_KINDS is needed for YOUR tests to pass (repairs emit calls gate-repairs emit). Since U3's edit is one array element, make it too (the edit is tiny) — A resolves overlap at cherry-pick if U3 also edits it. Correction: DO edit `gate-repairs.ts` `ROUTE_KINDS['content-verify']` to include `'display'` — your tests can't pass without it. Do NOT edit `write-satellite-batch/SKILL.md`, `SKILL.md`, `verification-gates.json` — U3 owns those.
- Do not write findings for absent files and do not check sites outside the affected list — the loop already scopes to affected sites. Exception: none.
- Return a mismatch with evidence instead of widening scope. Exception: a revised brief from A.

## 6. Ordered steps

1. `bun install`; read plan D5/D6, `verify-network.ts` chrome path, `home-display.ts` exports, and the committed `home-display` describe block.
2. Add `ITEM_KIND` entries `home_display_invalid: 'display'`, `display_link_forbidden: 'display'`.
3. Write `displayBucket` (mirror `chromeBucket`) + `checkHomeDisplay` (mirror `checkChrome`): existsSync gate → JSON parse → `parseHomeDisplay` → per-field `homeDisplayFieldErrors` with `loadDisplayCheckCtx(siteRoot, site.siteId, inputs.config, inputs.dossier)`; call it in the per-site loop after `checkChrome(buckets, site)`.
4. Findings map: force `kind: 'display'` when `bucket.unit_type === 'display'`.
5. `repairBrief`: top-of-function `if (bucket.unit_type === 'display')` branch returning the display brief shape (section 2.5); reuse `buildPageProperNounAllowlist(site.allowlist, homeTitle, homePage)` — find the sitemap home page like `loadDisplayCheckCtx` does, or import `loadDisplayCheckCtx` and reuse its allowlist (preferred — one implementation).
6. `gate-repairs.ts`: add `'display'` to `ROUTE_KINDS['content-verify']`.
7. Run `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — all green including the 6 home-display tests.
8. Commit on detached HEAD: `feat(home-display-copy): verify-network display field check and display-kind repair emit`.

Advisory: ~2 files + 2 small edits, under 40 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — must be fully green
- `bun test ./.claude/skills/write-satellite-content/test/home-display.test.ts` — green (guard)
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` — green (split regression)

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All criteria met, one commit, commit ID reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

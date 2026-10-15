# Sub-brief 1 (unit W1a): competitor brand extraction plumbing + classifier

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D5, D10 for leaf `competitor-brand-names`: the analysis agent extracts real competitor brand names into the site vocabulary's new `competitor_brands` section, `prep/target-resolution` imports them into `manifest.competitor_brands`, the shared classifier matches competitor anchors against those brands with `&` read as `and`, and the domain-label fallback is deleted.

## 2. Numbered acceptance criteria

1. `manifest.competitor_brands` is a `Record<apex-host, { brands: string[]; source: string }>` populated by `prep/target-resolution` from `target-vocabulary.yaml`'s `competitor_brands` map; an existing entry is never overwritten by extraction (operator edit wins).
2. `target-resolution` HALTs `MISSING_COMPETITOR_BRANDS` naming the host when a pulled competitor (resolved host per `resolveCompetitorHost`: `manifest.competitors[].host`, else competitor side `manifest.json` `target_url`) has no `competitor_brands` entry.
3. `competitorTokens` in `scripts/lib/pull-rebuild.ts` reads brand tokens only from `manifest.competitor_brands[apex].brands`; the side-manifest `brand_tokens` read and second-level label fallback are deleted; absent entry → `[]`.
4. `stripFreeText` normalizes `&` to ` and ` in anchor text and token patterns before matching, documented in `libraries/free-text-stripping.md`.
5. `subroutines/phases/whole-skill-analysis.md` gains an extraction step before the rebuild invocation (D5): for each pulled competitor folder, derive brand names from the resolved host and that competitor's anchor texts, append missing `competitor_brands` entries with a short source note to `seo/[site_slug]/target-vocabulary.yaml`, then re-dispatch `prep/target-resolution`.
6. Slice fixtures per D10 (below).
7. `verify-canonical-pull-fixture.py` mirrors the new token source and drops the secondLevel fallback.

Already-committed planned tests prove criteria 2/5: `.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` is currently red for the missing behavior — after this unit it must be green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `scripts/lib/pull-rebuild.ts` — `stripFreeText`, `classifyAnchors`, `competitorTokens`, `resolveCompetitorHost`.
- `subroutines/prep/target-resolution.md` — vocabulary schema + HALT list.
- `subroutines/phases/whole-skill-analysis.md` — dispatch order.
- `libraries/free-text-stripping.md` — stripping rules.
- `subroutines/analysis/anchor-classification.md`, `subroutines/data/csv-normalise.md` — doc lines.
- `kit/fixtures/pull-slice/`, `kit/fixtures/pull-slice-second/` — slice trees.
- `scripts/verify-canonical-pull-fixture.py` — python oracle.
- `.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` — the planned red test; do not edit it.

## 4. Change list and needed interfaces

Files this unit owns (no other wave-1 unit touches these):

- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/pull-rebuild.ts`
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-pull.md` (one-line scope note: pull-phase competitor classification runs before extraction and may be brandless on first runs)
- `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/csv-normalise.md`
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/pull-slice/` and `pull-slice-second/` (D10)
- `SKILL.md` subroutine registry — only if the extraction step is expressed as a new subroutine file; prefer an inline ordered step in `whole-skill-analysis.md` and no registry change.

Interfaces:

```yaml
# target-vocabulary.yaml addition (optional section)
competitor_brands:
  airexpertsnj.com:
    brands: ["Air Experts"]
    source: "short note: which evidence produced the names"
```

```typescript
// manifest
competitor_brands?: Record<string, { brands: string[]; source: string }> // keyed by apex host
```

D10 slice changes:

- `pull-slice/raw/competitors/fixture-rival-two-test/` new folder: `manifest.json` `{ "target_url": "https://fixture-rival-two.test/" }` (NO brand_tokens field anywhere — delete `brand_tokens` from both existing competitor side manifests too), plus minimal `anchors.csv`, `referring-domains.csv`, `backlinks.csv` with required columns only (copy the small shape of the existing sibling files, a few rows).
- `pull-slice/raw/competitors/fixture-rival-test/anchors.csv`: add one row whose anchor text matches the extraction-derived brand for `fixture-rival.test` (pick the name the recorded session will derive — e.g. `Fixture Rival` — and make the anchor "Fixture Rival heating service" or similar; keep `is_spam` false, refdomains 1).
- `pull-slice/manifest.json` + `pull-slice-second/manifest.json`: add the second competitor to `competitors[]` in pull-slice only if the fixture model requires every folder listed in `manifest.competitors` — YES, required: `resolveCompetitorHost` reads `manifest.competitors[]`. For `pull-slice-second`, keep the same two-competitor shape for consistency.
- New `pull-slice/site/target-vocabulary.yaml`: a complete vocabulary mirroring the slice manifest's `target_site_tokens` (brand_tokens, service_tokens, location_tokens, competitor_domain_tokens, body_scrape_sentinels, cluster_taxonomy) PLUS `competitor_brands` containing ONE operator-authored entry for `fixture-rival-two.test` (e.g. `brands: ["Fixture Rival Two"]`, `source: "operator"`). `fixture-rival.test` gets NO entry — the extraction step fills it in the recorded session.
- New `pull-slice-second/site/target-vocabulary.yaml`: same content plus `competitor_brands` already populated for both hosts (post-run-1 reuse state).
- Both slices' `PROVENANCE.md`: one line noting added files.

`competitorTokens` after the change:

```typescript
const apex = host.replace(/^www\./, "");
const imported = manifest.competitor_brands?.[apex];  // per plan D1/D3
brand_tokens: imported === undefined ? [] : imported.brands.filter(t => typeof t === "string" && t !== "")
```

(Drop the `side.brand_tokens` read entirely; `resolveCompetitorHost` still uses the side manifest for host fallback.)

`&`→`and` normalization in `stripFreeText`: normalize `&` to ` and ` in the working text (and equivalently in token patterns) before stripping. Keep it minimal: one normalization applied to `text` at function top and inside the token regex construction (escape first, then expand `&` or apply the same normalization to the token before escaping). Verify `"Michael and Son Heating"` matches token `Michael & Son`.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file, including the planned red test; a red planned test after correct code is a mismatch returned to A.
- Do NOT change `RunDiff`, `findings-consolidate`, `patent-branded-share`, report renderers, or `run-diff-contract.md` — those are unit W1b's files.
- Do NOT touch `.claude/hooks/tests/` recordings or capture/replay machinery — wave 2.
- Do NOT add a new subroutine file or registry entry; the extraction step lives as ordered prose in `whole-skill-analysis.md`.
- Do NOT remove `resolveCompetitorHost`'s side-manifest `target_url` host fallback — only the `brand_tokens` side read dies.
- Do NOT invent real-slice brand data beyond what the fixture rows support; invented scrubbed names are required.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. Read the listed files; trace `competitorTokens` and `stripFreeText`.
2. `pull-rebuild.ts`: `&`→` and ` normalization in `stripFreeText`; `competitorTokens` per section 4. Criterion 2.
3. `verify-canonical-pull-fixture.py`: mirror competitor token source to `competitor_brands` (read from the fixture manifest), drop secondLevel fallback.
4. `target-resolution.md`: `competitor_brands` vocabulary schema, import rule, `MISSING_COMPETITOR_BRANDS` HALT, template section. Criteria 1.
5. `whole-skill-analysis.md`: extraction + re-dispatch step before rebuild. Criterion 5.
6. `free-text-stripping.md`, `anchor-classification.md`, `csv-normalise.md`, `whole-skill-pull.md` one-line updates.
7. Slice edits per D10.
8. Run the planned test; iterate until green.

Advisory size: ~10 files, under 50 turns.

## 7. Commands

- `cd <worktree> && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once before tests.
- `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/competitor-brand-matching.test.ts` — must end green.
- `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` — regression; should stay green.
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py` — should stay green.
- `bun run hooks:typecheck` — typecheck.

## 8. Done-when, evidence and report

Green `competitor-brand-matching.test.ts` plus green regression runs above; committed on the worker branch. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

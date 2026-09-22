# Brief 1: planner core code

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/planner-provider-file`. All paths below are relative to it. Do not touch `issues/` in the worktree.

## 1. Goal

Implement plan decisions D2, D3, D4, D5 (code + schema side), D6, D14: the planner reads a frozen provider file instead of `data/provider-pools/`, validates it, draws ordered provider pages, and declares `topn_list.providers`.

## 2. Numbered acceptance criteria

- AC1: `GenerateInput` requires `providers_path: string`. Review sites load the file through `resolveRepoPathField` (same as `persona_path`); other site types never read it.
- AC2: For review sites, provider validation runs after count resolution and before every other pool load: shape via new `data/providers.schema.json` (Ajv, mirroring the sitemap schema setup) → active gate → exact-city geography select → record/order/evidence/slug/size checks → slice. Inactive file shape (`active: false`, `geographies: []`, top-level fields present) passes shape validation.
- AC3: Halt codes, all `SitemapGenerationError` before any page is built or written: `PROVIDERS_SCHEMA_INVALID` (shape + invariant violations per section 4), `PROVIDER_GEOGRAPHY_MISSING` (no `target_city` match or inactive file; details name the city), `PROVIDER_POOL_TOO_SMALL` (order sliced to the resolved `provider_review` count is shorter than that count), `PROVIDER_SLUG_COLLISION` (two sliced names, unchanged `slugify`, one slug).
- AC4: `provider_review` names are `ranking.order.slice(0, resolvedProviderReviewCount)` in order with `provider_name` set; slugs are `slugify(name)`; the slug-pool load/draw is skipped for `provider_review` only; every `topn_list` page carries `providers` deep-equal to the full `ranking.order`.
- AC5: `sitemap.schema.json` declares `providers` (string array, `minItems` 1) with a `topn_list` if/then/else mirroring `provider_name`; `validateSitemap` mirrors with script checks (missing on `topn_list`, unexpected elsewhere).
- AC6: `data/provider-pools/` deleted; `grep -rn "provider-pools"` finds no live reader outside history (the acceptance test is rewritten by brief 2; note its stale refs in your report, do not edit it).
- AC7: `examples/review-or-comparison.example.json` sets `providers` on every `topn_list` page.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (pattern to copy: Ajv schema compile, `SitemapGenerationError`, qa-pool conditional load, `provider_name` conditional in schema + script checks)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`
- `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json` (read-only: resolved counts; review `provider_review` floor is 5)
- `.claude/skills/arch-differentiate-satellite-anatomy/examples/review-or-comparison.example.json`
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files: `data/providers.schema.json` (new), `scripts/generate-sitemap.ts`, `data/sitemap.schema.json`, delete `data/provider-pools/`, `examples/review-or-comparison.example.json`.

Binding shapes (design literal): `ProvidersFile = { network_id: string, active: boolean, client: { name: string, website: string }, geographies: Geography[] }`; `Geography = { target_city: string, providers: Provider[], ranking: Ranking }`; `Provider = { name, website: Sourced<string>, city: Sourced<string>, google_rating: Sourced<number> | null, google_review_count: Sourced<integer> | null, facts: Fact[] }`; `Sourced<T> = { value: T, source_url: string, observed_at: YYYY-MM-DD }`; `Ranking = { criterion: string, direction: desc|asc, evidence: Evidence[], order: string[] }`; `Evidence = { provider: string, value: number, source_url, observed_at }`.

Binding invariants (all `PROVIDERS_SCHEMA_INVALID`): provider names unique case-insensitively; `order` a duplicate-free permutation of provider names; `order[0]` exactly `client.name`; exactly one provider record named `client.name` (exact); `evidence` exactly one finite-number entry per provider name; stable sort of evidence by `value` under `direction` deep-equals `order` (Array sort is stable; sort the evidence-array order among ties); client value strictly best under `direction`; when `criterion` is `google_rating` or `google_review_count`, no null in that field across providers. Geography match: exact `geography.city === target_city`.

## 5. Do-not, reasons and exceptions

- Do not change `page-mix-tables.json` counts, slug-pool files, or the writer: design exclusions; the enumeration/blueprint tests pin them. Exception: none.
- Do not edit `test/acceptance.test.ts`, fixtures, SKILL docs, or any wiring file: owned by briefs 2, 3, 4, 5. Exception: none.
- Do not normalize city strings or split `"City, ST"`: D7 exact match is the contract. Exception: none.
- Do not invent new halt codes or rename the four in AC3: the brief pins them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exclusions above hold because each guards a pinned contract or another brief's scope; the only way past one is a mismatch return plus a revised brief from B.

## 6. Ordered steps

1. Write `data/providers.schema.json` (AC2): top-level + nested shapes, `observed_at` date pattern, `direction` enum. Keep it structural; invariants stay in TypeScript.
2. Edit `scripts/generate-sitemap.ts` (AC1–AC4): add `providers_path` to `GenerateInput` + types from section 4; compile the new schema; insert the D2 validation block at the top of `buildPages` after count resolution; replace the provider-pool read with the ordered slice; skip the slug-pool load/draw for `provider_review`; attach full `order` as `providers` on `topn_list` pages; add D5 script checks.
3. Edit `data/sitemap.schema.json` (AC5): `providers` property + conditional.
4. Delete `data/provider-pools/` (AC6); update the review example (AC7).
5. Run section 7 commands; `grep` for stale `provider-pools` refs and record the acceptance-test leftovers for brief 2.

Advisory size: about 5 files, under 20 turns (each file costs a read, an edit, and a test run). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root only:

```sh
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
bun run hooks:parity && bun run contracts:verify
```

Plus the owned-file targeted run for red/green evidence (not the full suite):

```sh
bun test ./test/acceptance.test.ts
```

run from `.claude/skills/arch-differentiate-satellite-anatomy/` to show the expected breakage this brief causes (missing `providers_path` at old call sites) and that `generate-sitemap.ts` itself still typechecks via `bun run skills:typecheck` if quick. B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1–AC7 hold, section 7 commands pass, and the report below is filled. Paste command results. Expected known limitation: `test/acceptance.test.ts` is red until brief 2 lands (stale call sites + provider-pool refs) — record its failure output as the red evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

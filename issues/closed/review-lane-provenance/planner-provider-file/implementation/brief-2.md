# Brief 2: planner fixtures + acceptance test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/planner-provider-file`. All paths below are relative to it. Brief 1 (planner code) has landed. Do not touch `issues/` in the worktree.

## 1. Goal

Implement plan decision D13 and file 6: fixture provider files plus the acceptance rewrite proving AC1–AC4 of the plan (selection, order, client-first, halts, byte-identical runs).

## 2. Numbered acceptance criteria

- AC1: `test/fixtures/providers.json` holds two geographies. Phoenix geography: `target_city` `"Phoenix"`, 8-name `order` headed by the client name, every name slugifying uniquely (N1), one name carrying punctuation (e.g. `&` or apostrophe) that slugifies cleanly, evidence covering every name with the client strictly best under the stated direction. Second geography: another city, valid shape, ignored by the Phoenix run.
- AC2: `test/fixtures/providers-undersized.json`: Phoenix geography with a 3-name valid order (below the `provider_review` floor of 5, so the halt is draw-independent).
- AC3: `test/fixtures/providers-inactive.json`: `active: false`, `geographies: []`, top-level fields present.
- AC4: `test/acceptance.test.ts`: provider-pool floor assertion and provider-pool smell entries removed; every `generateSitemap` call site and the CLI handoff pass `providers_path` (CLI: copy the fixture into the temp dir, reference it exactly like `persona_path` per N4); new cases assert matching-city-only selection, in-order draw, client-first, `topn_list.providers` deep-equal to the full order, `PROVIDER_POOL_TOO_SMALL` on AC2, `PROVIDER_GEOGRAPHY_MISSING` on AC3 and on a non-matching city (Tucson) reusing the AC1 fixture, clean punctuation slug, `PROVIDER_SLUG_COLLISION`/`PROVIDERS_SCHEMA_INVALID` on inline temp mutants (duplicate name, dangling order name, colliding slugs), `providers` schema mutants (missing on `topn_list`, unexpected elsewhere), and byte-identical repeat runs for a review site.
- AC5: `bun test ./test/acceptance.test.ts` from the skill dir is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (pattern to copy: existing `capturedSitemapError`, mutant helpers, `validateCanonicalHandoffPathFields` temp-handoff flow)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (landed brief-1 behavior: halt codes, validation order, slice semantics)
- `.claude/skills/arch-differentiate-satellite-anatomy/data/providers.schema.json` (fixture shape authority)
- Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files: `test/fixtures/providers.json` (new), `test/fixtures/providers-undersized.json` (new), `test/fixtures/providers-inactive.json` (new), `test/acceptance.test.ts`. Nothing else.

Preceding-worker output: brief 1's `GenerateInput` requires `providers_path: string` resolved via `resolveRepoPathField`; halt codes `PROVIDERS_SCHEMA_INVALID`, `PROVIDER_GEOGRAPHY_MISSING` (details name the city), `PROVIDER_POOL_TOO_SMALL`, `PROVIDER_SLUG_COLLISION`; selection is exact `geography.city === target_city`; review `provider_review` count resolves in [5, 8]; `topn_list.providers` is the full order.

## 5. Do-not, reasons and exceptions

- Do not edit `scripts/generate-sitemap.ts`, schemas, examples, SKILL docs, or wiring files: brief 1 owns the code, briefs 3–5 own the rest. If the code contradicts this brief, return a mismatch with evidence instead of patching it. Exception: a revised brief from B.
- Do not add a fourth fixture file for missing-geography or mutants: the plan fixes three files plus inline temp mutants. Exception: a revised brief from B.
- Do not weaken existing assertions (pool floors for remaining pools, Jaccard, determinism, `SLUG_POOL_MISSING`): they pin v1 behavior. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: exclusions above hold because each guards a landed brief, a pinned plan file set, or v1 behavior; the only way past one is a mismatch return plus a revised brief from B.

## 6. Ordered steps

1. Run the acceptance file before edits and paste the red output (brief-1 breakage at stale call sites) — this is the fail-first evidence (AC5).
2. Write the three fixtures (AC1–AC3), checking N1 slug uniqueness for every ordered name.
3. Rewrite `test/acceptance.test.ts` (AC4): call sites first, then removals, then new cases and mutants.
4. Run the acceptance file to green (AC5), then section 7 commands.

Advisory size: about 4 files, under 16 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root:

```sh
export AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
bun run hooks:parity && bun run contracts:verify
```

Owned-file targeted runs (red/green evidence, not the full suite), from `.claude/skills/arch-differentiate-satellite-anatomy/`:

```sh
bun test ./test/acceptance.test.ts
```

B runs the full suite separately.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted red-then-green output. Each named fixture gets its cases grepped in that file (no sibling-file drift).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

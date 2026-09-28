# Implementation report: brief-plan-projection (slot B)

## Outcome: complete, two pre-existing red suites recorded

- Base: `91b6e14319e5c9b485363b918cdcb5d23d98bbf9`
- Committed head: `2496efa26433ba00149d8bd528673e0b2ad6dc5b`
- Branch: `brief-plan-projection`, worktree clean at head.

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (U1): `clientLinkFor` builds `{url, anchor_type, anchor_text, position}` field by field plus conditional `qa_client_cta` (D1, drops `body_link_planning`); `LinkPlanPageEntry.client_link` gains optional `body_link_planning` matching the producer shape so the drop is typechecked (D2); both `buildUpdateBlock` call sites map ideas to exactly `{idea, outcome, planned_slug}` (D3).
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (U1): new `B1.1` test after AC1.1 (D7): one link-plan entry patched with `body_link_planning`, a second with `qa_client_cta: true`; asserts exit 0, schema-valid briefs, exact `client_link` key sets.
- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts` (U1→U2, new): runs the real `init` + providers + pools + `network-plan.ts` over fixture-network inputs in a temp repo, asserts plan output carries `body_link_planning` and dilutor provenance (precondition), runs real `prepare-briefs.ts`, asserts exit 0 and every brief Ajv-valid (D6).
- `package.json` (U2): new `test:content-prep-live-plan` script, inserted into `framework:verify:core` directly after `test:satellite-fixture-network`.

No doc file changed: `body_link_planning` is named only in producer surfaces, never in `write-satellite-content` docs, and the dropped field was never schema-valid output.

## Brief field by source projection (AC2/D8)

| brief field | source file | projection |
|---|---|---|
| `_schema_version` | literal in `briefJson` | constant `'1.0.0'`, no producer read |
| `site_id` | prep loop variable | direct scalar, no object |
| `slug` | `03-ia/sitemap.json` / frontmatter / idea | explicit pick in `sitemapFields`/`fallbackFields`/frontmatter read |
| `page_kind` | same | same |
| `url_path` | same | same |
| `title` | same | same |
| `schema_payload_path` | literal in `briefJson` | constant, no producer read |
| `client_link` | `04-content/link-plan.json` via `linkPlanBySlug` | D1: fresh `{url, anchor_type, anchor_text, position}` + conditional `qa_client_cta`; `body_link_planning` dropped |
| `dilutors` | `04-content/dilutors.json` via `dilutorsBySlug` | prior leaf, kept: fresh `{url, title}`; `source`/`verified_at` dropped |
| `proper_noun_allowlist` | `00-network/providers.json` + `01-persona/persona.json` | D4: fresh string array from `buildReviewProperNounAllowlist` or `[client, city]` |
| `banned_tokens` | `llm-tic-bans.json` + `universal-bans.json` | D4: fresh sorted array from `buildBannedWordFragment` |
| `provider_context` | `00-network/providers.json` via `loadProvidersDossier` | D4: direct reference; schema is open (`object\|null`), so this is the projection |
| `update` | ledger `update_cycles` + page bodies | D3: fresh `{cycle_id, ideas→{idea, outcome, planned_slug}, bound_body_sha256}` + `sources` mapped to `{slug, body_sha256, body}` |

## Commands run (results pasted, artifacts in worktree /tmp logs)

- U1 red: `bun test .../prepare-briefs.test.ts -t 'B1.1'` on pre-fix code → `PREP_BRIEF_SCHEMA_INVALID: site-1/page-01: /client_link must NOT have additional properties`, 0 pass / 1 fail.
- U1 green: `bun test ./.../prepare-briefs.test.ts` → 20 pass / 0 fail, 1017 expects (includes dilutor AC1.1 and `Bad-Slug` AC1.3 unchanged).
- U2 red (pre-fix `prepare-briefs.ts` from base swapped in): `PREP_BRIEF_SCHEMA_INVALID: site-1/valve-maintenance: /client_link must NOT have additional properties` — the exact live-replay run-9 failure, 1 fail / 1052 expects (preconditions ran first).
- U2 green: `bun test ./.../prepare-briefs-live-plan.test.ts` → 1 pass / 0 fail, 1142 expects; `bun run test:content-prep-live-plan` → same.
- Lane after each pick: `test_changed` (parity 17/17 + `contracts: ok`, backlink warns pre-existing) and both targeted files green.
- B final: `bun test ./.claude/skills/write-satellite-content/test/` → 125 pass / 3 fail; the 3 are `phase-close.test.ts` (`effort-pin-missing` hook block), reproduced identical (1 pass / 3 fail) on a detached base worktree at `91b6e1431` → pre-existing, untouched file.
- B final: `bun run hooks:typecheck` → exit 0.
- B final: `bun run test:satellite-fixture-network` → all steps pass, determinism 345 files / 0 mismatches, plus CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS all PASS.
- B final: `bun run framework:verify` → blocked by two pre-existing red steps, both in untouched files: `skills:typecheck` fails on `dev-render-satellite/scripts/render-page.ts` (file identical at base; none of this leaf's files are in the typecheck list) and `lint` fails on `.claude/hooks/infrastructure/*` files; this leaf's 3 files lint-clean (13 warnings + 96 infos, 0 errors). `hooks:verify:core` portion passed (selftest, parity, mojibake, image-prop-wiring). New test confirmed present in the chain (log line 2) but unreached due to `&&` short-circuit. Full log: `/tmp/bpp-framework-verify.log`.

## Known limitations

- The live-plan test covers the initial-plan path only: the fixture network opens no update cycle, so `update`-block briefs stay covered by hand-built ledger fixtures in `prepare-briefs.test.ts` (plan open limitation, preserved).
- A future plan field the writer actually needs would be silently dropped by projection rather than surfaced; prep validation checks schema shape, not semantic completeness.

## Unverified criteria

- AC5's `framework:verify` green: not achievable at this HEAD; blocked by the two pre-existing red steps above with base-identity evidence. Read per the red-baseline rule as "no new failures in touched scope": satisfied (all touched files green, blockers in untouched files).
- AC5's full write-satellite-content dir green: same reading; the 3 failures are pre-existing in the untouched `phase-close.test.ts`, all touched files pass.

## Worker returns folded in

- U1 (`b21186596`, cherry-picked as `432bd201b`): red/green evidence above; noted two pre-existing strict-`tsc` errors in the test file at untouched lines and reverted `bun.lock` churn. Report complete (files, tests, limitations, unverified).
- U2 (`1581924b3`, cherry-picked as `2496efa26`): red reproduces live-replay run 9 verbatim; sibling `prepare-briefs.test.ts` 20/20 re-verified; scoped `tsc --strict` on the new file 0 errors (`run-fixture-network.ts` pre-existing strict errors out of scope); restored `bun.lock`. Report complete.

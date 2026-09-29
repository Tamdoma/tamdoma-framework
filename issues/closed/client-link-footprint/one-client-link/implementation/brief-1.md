# Brief 1: contracts (config 0.6.0 + link-plan 0.2.0 + allocation doc)

## 1. Goal

Land plan D1 (config 0.6.0), D2 (0.2.0 link-plan schema), D11 (anchor-allocation
doc). Every later unit builds on these files.

## 2. Numbered acceptance criteria

- AC1: `satellite-network-config.schema.json` has `_schema_version` const
  `0.6.0`, no `link_payload_config` property (removed from `properties` and
  `required`), the one `allOf` if/then requiring `qa_client_cta_density` deleted,
  the `local_qa` distribution guards kept, `anchor_distribution` defaults
  branded `0.6316` / partial_match `0.2632` / naked `0.1052` / exact_match `0`,
  `exact_match_anchor_pool` unchanged.
- AC2: the two example configs and three workspace fixture configs validate
  against the new schema; a 0.5.0 config fails. Evidence: a `bun -e` script run
  (ajv, same draft 2020-12 setup as `satellite-ledger.ts`) pasted in the report.
- AC3: new `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
  with `schema_version` const `0.2.0` per section 4; validates one footer, one
  rank, one home sample and rejects a 0.1.0-shaped plan (missing
  `site_placement`) and any `qa_client_cta` key. Evidence: same script run.
- AC4: new `.claude/skills/arch-plan-satellite-network/anchor-allocation.md`
  states the one-link-per-site math (section 4).
- AC5: no `0.5.0` config version literal remains (closing grep); the cast
  fixture literal is 0.6.0-shaped.
- AC6: these still pass: `bun run test:satellite-network-blueprint`,
  `bun run test:satellite-fixture-network`,
  `bun run test:cast-satellite-status-report`.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
- `.claude/workspaces/seo/satellite-network/examples/satellite-network-config.example.json`
- `.claude/workspaces/seo/satellite-network/README.md` (around the `_schema_version` line)
- `.claude/skills/write-network-link-plan/anchor-distribution.md` (pattern to
  copy for the allocation doc: numbered math, no prose fluff)
- `.claude/skills/write-network-link-plan/link-plan.schema.json` (shape pattern
  to copy for the 0.2.0 schema)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these):

- `schemas/satellite-network-config.schema.json` (workspace): AC1.
- `scripts/satellite-ledger.ts` (workspace): type-only; `SatelliteNetworkConfig`
  has no `link_payload_config` field today, so likely a no-op — verify and
  report either way. `picker_seed?: string` already exists; keep.
- `examples/satellite-network-config.example.json`,
  `examples/satellite-network-config.local-qa.example.json`: `_schema_version`
  `0.6.0`, delete `link_payload_config` object, new anchor defaults.
- `README.md`: config line `_schema_version: "0.6.0"`.
- `test/fixture-network/control/satellite-network-config.json`,
  `test/fixtures/blueprint-integration-fixture/network-config.network-mode.json`,
  `test/fixtures/blueprint-integration-fixture/network-config.site-mode.json`:
  same 0.6.0 reshaping.
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`: config
  literal only (`_schema_version`, delete `link_payload_config` line, new
  anchor defaults).
- `.claude/skills/arch-plan-satellite-network/schemas/link-plan.schema.json`
  (new): required `schema_version "0.2.0"`, `site_id`, `mode`
  (`production`/`direct`), `generated_at` (date-time), `client_url` (uri),
  `site_placement` (`footer`/`rank`/`home`), `total_pages` (int ≥1),
  `anchor_summary` (4 int counts), `pages[]` (`slug`, `page_kind`, optional
  `client_link` with `url`/`anchor_type`/`anchor_text`/`position` +
  optional `body_link_planning` as in 0.1.0, `cross_links: []`);
  `rank_topn_slug` required iff `site_placement` is `rank` (if/then);
  `additionalProperties: false` throughout; no `qa_client_cta`.
- `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` (new):
  planned total = site count (affected + peers, 1 each); desired counts via
  largest-remainder over `anchor_distribution × total`; rank←branded,
  footer←branded|naked, partial only on home; unplaceable mix halts
  `ANCHOR_MIX_UNPLACEABLE` with needed/available counts.

Chunks that must land first: none. This unit lands first; planner/writer/
renderer/audit units consume its files.

## 5. Do-not, reasons and exceptions

- Do not touch `write-network-link-plan/*`: legacy 0.1.0 path stays
  byte-identical per the design exclusion. Exception: none.
- Do not change `exact_match_anchor_pool`: brief scopes 0.6.0 to the three
  removals. Exception: a revised brief from B.
- Do not edit any file outside section 4: other units own the consumers.
  Exception: a revised brief from B.
- Do not invent a config-migration step: no old-rule path exists (QI-O1).
  Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: legacy skill untouched, pool key untouched, owned paths only, no
  migration — mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. Schema file (AC1): bump const, delete property + required entry + QA
   allOf clause, new defaults. (~1 file, verify by reading the diff.)
2. Ledger type check (AC1): read `SatelliteNetworkConfig`; edit only if it
   names a removed key.
3. Examples + README + 3 workspace fixtures + cast literal (AC2, AC5, AC6).
4. New 0.2.0 schema (AC3) + allocation doc (AC4).
5. Validation script runs (AC2, AC3) before finishing: positives pass,
   0.5.0 / 0.1.0-shape / `qa_client_cta` negatives fail.
6. Run the three consumer suites (AC6) and the section 7 command.

Advisory size: about 11 files, under 40 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus the AC6 consumer suites and targeted `bun test ./…` paths for touched
areas. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC6 hold with pasted command results. No e2e artifact from this
unit. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

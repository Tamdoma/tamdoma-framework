# Brief 2: schemas and update-cycle helpers

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Publish the brief and evidence schemas, reshape the weave-manifest schema to the page and manifest contract, and add the shared `update-units.ts` module (plan D4, D12, checklist items 2-4).

## 2. Numbered acceptance criteria

- AC2.1 `data/page-brief.schema.json` validates a brief carrying `site_id`, `slug`, `page_kind`, `url_path`, `title`, `schema_payload_path`, client-link slot, dilutors, proper-noun allowlist, banned tokens, provider context, and optional `update` block; ajv test with one valid and two invalid samples (missing `page_kind`, bad `update` shape).
- AC2.2 `data/page-evidence.schema.json` validates evidence carrying worker draft fields (`meta_description`, anchor judgments with `anchor_judgments_body_sha256`, `applied_ideas`, session ids) plus assembly-added `generation.body_sha256`; ajv test with one valid and two invalid samples (missing judgments, `applied_ideas` entry without `idea_id`).
- AC2.3 `data/weave-manifest.schema.json` matches the contract: pages carry `generation: { source: "session", session_id, tool_use_id, body_sha256 }`, `links[]` with `kind: client | dilutor`, `anchor_judgments_body_sha256`, and `anchor_judgments[]`; a sample manifest validates.
- AC2.4 `scripts/update-units.ts` exports `isValidChoiceFile(choice, idea, hashOf)` (true only when `cycle_id`, `idea_id`, `candidate_urls` equal the idea's, `dilutor_url` is one of the candidates or `null`, and every judged-source hash equals `hashOf(slug)`) and `buildUpdateBlock(cycleId, ideas, boundHash)`; tests cover accept, each rejection reason, and the `null` choice.
- AC2.5 Existing skill tests pass unmodified.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D4 and D12, fixture-network design.md "Page and manifest contract", plan-script design.md "Update cycle record"
- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` and `weave-manifest.schema.json` (current shapes)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`UpdateIdea`, `IdeaOutcome`, `CycleIdea`)
- Pattern to copy: ajv validation in `write-satellite-content/test/review-page-contracts.test.ts`.

## 4. Change list and needed interfaces

- `data/page-brief.schema.json` (new), `data/page-evidence.schema.json` (new), `data/weave-manifest.schema.json` (rewrite to contract shape, keep `_schema_version: 1.0.0`).
- `scripts/update-units.ts` (new): `isValidChoiceFile(choice: unknown, idea: { cycle_id: string; idea_id: string; candidate_urls: string[] }, hashOf: (slug: string) => string | null): boolean`; `buildUpdateBlock(cycleId: string, ideas: CycleIdea[], boundHash: string | null): { cycle_id: string; ideas: CycleIdea[]; bound_body_sha256: string | null }`; exported `ChoiceFile` type. Pure only, no ledger writes.
- `test/content-batch-schemas.test.ts` (new, `bun:test`): AC2.1-AC2.3. `test/update-units.test.ts` (new, `bun:test`): AC2.4.

## 5. Do-not, reasons and exceptions

- Do not change `page-frontmatter.schema.json`; it already matches the contract at 2.0.0. Exception: none.
- Do not write prep, assembly, finalize, or verify scripts; units 4-7 own them. Exception: none.
- Do not import ledger writers; this module stays pure so all three scripts share it. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: contract shape, unit boundaries, and purity stay intact unless B revises this brief.

## 6. Ordered steps

1. Write the two schema tests plus fixtures for AC2.1-AC2.3; run red.
2. Write the three schema files; run green.
3. Write `test/update-units.test.ts` for AC2.4; run red, then write `update-units.ts` green.
4. Run existing skill tests (AC2.5) and the section 7 command.

Advisory size: about 6 files and under 24 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC2.1-AC2.5 hold with pasted red/green output, and the report quotes the exact exported signatures for later units.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

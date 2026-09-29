# Brief 3: writer core (briefs, contract, assembly, finalization)

## 1. Goal

Land plan D6 (brief optionality, invention removal in prepare-briefs) and D7
(writer optionality + phrased partial text): pages without a client link
assemble, finalize, and pass parity emitting nothing. Prerequisite: brief-1
landed (0.2.0 schema shape to read against).

## 2. Numbered acceptance criteria

- AC1: `page-brief.schema.json` no longer requires `client_link`;
  `page-evidence.schema.json` gains optional `client_anchor_text` (minLength 1).
- AC2: `prepare-briefs.ts` maps plan→brief `client_link` only for body links
  and deletes the invented-footer fallback (no plan entry → no `client_link`
  key, no `qa_client_cta` anywhere).
- AC3: contract: `LinkPlanPage.client_link` optional; `injectClientLink`
  no-ops when absent; parity assertions skip link-less pages; the
  `QA_BODY_LINK_PLAN_VIOLATION` throws are gone; new shared helper
  `effectiveClientAnchor(link, draftText?)` returns the draft text for
  partial_match when present, else the planned text.
- AC4: assembly resolves `effectiveClientAnchor` from the evidence draft,
  records the emitted text in the manifest entry, omits the client entry when
  absent/refused, and never appends a `<footer>` block.
- AC5: finalization records emitted (possibly phrased) anchor text from
  assembly output, never the planning suggestion; the plan file bytes are never
  rewritten (test asserts plan bytes identical before/after).
- AC6: a fixture proves a phrased partial anchor differing from page title and
  planning suggestion survives assembly → finalization → verify-shaped checks;
  all owned writer tests green on 0.2.0/0.6.0 fixtures.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts`
  (pattern to copy for assembly tests)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/write-satellite-content/`):

- `data/page-brief.schema.json`, `data/page-evidence.schema.json`
  (`data/weave-manifest.schema.json`: read; edit only if it requires a client
  link — report either way).
- `scripts/prepare-briefs.ts`, `scripts/content-weaver-contract.ts`,
  `scripts/assemble-page.ts`, `scripts/finalize-network.ts`.
- Tests: `assemble-page.test.ts`, `content-weaver-contract.test.ts`,
  `finalize-network.test.ts`, `prepare-briefs.test.ts`,
  `prepare-briefs-live-plan.test.ts`, `content-batch-schemas.test.ts`,
  `content-batch-negative.test.ts`, `batch-admission.test.ts`,
  `content-batch-contract.test.ts`, `review-page-contracts.test.ts`,
  `writer-handoff-no-layout-key.test.ts`, `phase-close.test.ts`,
  `banned-word-fragment.test.ts`, `update-units.test.ts` — every writer test
  file EXCEPT `verify-network.test.ts` (brief-5 owns that one).
- `test/fixtures/` entries those tests need (including
  `writer-handoff-no-layout-key/` config → 0.6.0, link-plan → 0.2.0 shape).

0.2.0 read shape: top-level `site_placement`; per-page optional `client_link`;
briefs take body links only (home homepage, rank top-N page).

Chunks that must land first: brief-1. Consumed by: brief-5 (verify + docs),
brief-8 (e2e).

## 5. Do-not, reasons and exceptions

- Do not touch `scripts/verify-network.ts` or `test/verify-network.test.ts`:
  brief-5 owns them. Exception: a revised brief from B.
- Do not touch page-kind docs, post-weave, probe, repair docs, SKILL/kit, or
  the batch SKILL command: brief-5 owns them. Exception: a revised brief from B.
- Do not change dilutor injection semantics. Exception: none.
- Do not rewrite the plan file to store phrased text: AC5 forbids it.
  Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: verify/docs owned elsewhere, dilutors untouched, plan bytes
  frozen — mismatch, not improvisation, when reality disagrees.

## 6. Ordered steps

1. Schemas (AC1) + contract optionality + `effectiveClientAnchor` (AC3):
   contract tests first (no-op, skip-parity, override resolution), then code.
2. `prepare-briefs.ts` (AC2): body-only mapping test first, then code; delete
   the fallback.
3. `assemble-page.ts` (AC4) then `finalize-network.ts` (AC5): tests first,
   including the plan-bytes-unchanged assertion.
4. Phrased-partial fixture end to end through assembly + finalization (AC6).
5. Remaining owned tests/fixtures to 0.2.0/0.6.0; section 7 command.

Advisory size: about 12 files, under 45 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus targeted `bun test ./…` paths for the writer tests. Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC6 hold with pasted command results. Limitations and unverified
criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

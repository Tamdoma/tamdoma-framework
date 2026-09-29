# Brief U3: assembly, verify, prep, finalize wiring

## 1. Goal

Implement plan D5/D6/D7 (call sites), D8, D12/D13 (call sites), and the prep
pass-through: assembly validates writer-written links and bindings, verify reruns the
same checks, finalize records writer anchors.

## 2. Numbered acceptance criteria

- AC3.1: `assemble-page.ts` no longer injects dilutors: the session body already
  carries `[anchor](url)` links. Assembly fails `dilutor_link_missing`,
  `dilutor_link_duplicate`, `dilutor_anchor_empty`, `dilutor_anchor_is_url` per plan
  D6 (exactly once, nonempty, not a URL), `outbound_link_unplanned` per D7, and runs
  `assertClaimBindings` on the final body with the draft's `claim_bindings` after the
  body-hash checks pass. Client-link injection and swap-repair paths keep working.
- AC3.2: `verify-network.ts` reruns the same link and binding checks on committed
  pages and evidence; `ITEM_KIND` maps every new code; stale body hash still fails
  before binding checks (D12 coverage).
- AC3.3: `prepare-briefs.ts` passes provider context with GBP through to briefs
  (additive only; if the geography object already flows through, record that and
  change nothing); `page-brief.schema.json` changes only if a pass-through field is
  missing.
- AC3.4: `finalize-network.ts` manifest dilutor entries record `anchor_text` parsed
  from the final body (D8); no schema change.
- AC3.5: `assemble-page.test.ts`, `verify-network.test.ts`, `finalize-network.test.ts`,
  `prepare-briefs.test.ts`, `prepare-briefs-live-plan.test.ts`, and fixture bodies
  under `write-satellite-content/test/fixtures/bodies/` use direct links instead of
  placeholders and pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  (`assertClaimBindings`, `ClaimBinding`, `rankItems` from U2)
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- Copy the existing `ASSEMBLY_FINDING <kind> <slug> paragraph-<N> <detail>` reporting
  and the swap-repair `countTarget` link-counting approach.
- This skill folder's `ponytail.md` (ask B for path if unreachable; reuse first,
  smallest diff, no new abstractions).

## 4. Change list and needed interfaces

Files owned (no other unit touches these): `assemble-page.ts`, `verify-network.ts`,
`prepare-briefs.ts`, `finalize-network.ts`, `data/page-brief.schema.json`,
`test/assemble-page.test.ts`, `test/verify-network.test.ts`,
`test/finalize-network.test.ts`, `test/prepare-briefs.test.ts`,
`test/prepare-briefs-live-plan.test.ts`, and everything under
`test/fixtures/bodies/` plus other `test/fixtures/` files these tests need.

- Prerequisite that must land first: U2 (`assertClaimBindings(body, bindings,
  geography, {dilutorUrls, clientUrl, pageKind})`, `ClaimBinding`
  `{claim, provider, dossier_ref: {kind, key}, source_url, observed_at}`,
  `rankItems(body)`, D9 dossier field, D13 fail codes). Consume as-is.
- Anchor-judgment flow is unchanged: judgments still cover every final-body link.
- Fail-code strings at call sites are the lowercase finding forms in AC3.1; the
  contract's `UPPER_SNAKE` codes map 1:1 (strip prefix where the existing style does).

## 5. Do-not, reasons and exceptions

- Do not change `content-weaver-contract.ts` or `page-evidence.schema.json`: U2 owns
  them; if a signature is broken, return a mismatch instead of editing. Exception: none.
- Do not touch arch-discover-providers, JSON-LD, or the renderer: frozen by plan D16.
  Exception: none.
- Do not touch `write-satellite-batch/SKILL.md`: U4 owns docs. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: consume U2 as-is, stay inside owned call-site files, leave docs to U4,
  and mismatch rather than rescoping.

## 6. Ordered steps

1. Assembly tests first (AC3.1): failing tests for writer-link validation and binding
   checks; show red.
2. `assemble-page.ts` edit (AC3.1): drop injection, add D6/D7/binding checks; green.
3. Verify edit plus `ITEM_KIND` (AC3.2): failing verify test first, then edit, green.
4. Prep pass-through check (AC3.3): verify GBP flows; only additive edits if needed.
5. Finalize writer anchors (AC3.4): failing test first, then edit, green.
6. Fixture bodies and remaining owned tests (AC3.5): placeholders become direct links.
7. Run section 7, then reread section 8 and fill the report.

Advisory size: about 12 files and under 40 turns; work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (with `./` prefix): `bun test` on each owned test file listed in
section 4. Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC3.1-AC3.5 hold with red/green evidence and section 7 passes. Commit only
owned paths in the worktree and return the commit ID with pasted command results.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

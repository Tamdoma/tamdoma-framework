# Brief U5: end-to-end test and remaining fixtures

## 1. Goal

Implement plan D17 and checklist items 13 (rest) and 14: the e2e test proving the
whole leaf on rendered output, plus leftover fixture updates.

## 2. Numbered acceptance criteria

- AC5.1: `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
  runs real `build-pools` from recorded probe-outcome fixtures (no network),
  schema-validated brief fixtures standing in for prep (checked-in JSON plus
  `page-brief.schema.json` validation; prep itself is covered by U3 tests), real
  `assemble-page.ts` with checked-in fixture bodies standing in for the writer, the
  real validator, and the real `dev-render-satellite` renderer, on one review site
  and one informational site. Rendered pages show worded dilutor anchors, provider
  facts linked to profiles, a website-only fact named in plain text, and a rank list
  whose only link is the client's.
- AC5.2: each negative case fails with its named error: raw URL, code-span URL,
  provider website link, competitor rank-item link, client website link outside its
  first rank item, client website link in the first rank item of a NON-planned
  top-N page (QK-O1), two providers sharing a number with the claim bound to the
  wrong one, generic Google search URL as a profile, body edit after evidence
  binding (stale hash). The positive review site sets brief `planned_topn_slug` to
  its top-N slug so the exempt item-1 client link passes.
- AC5.3: tag-stripped rendered visible text carries no raw source URL; JSON-LD still
  holds website URLs in `LocalBusiness.url`.
- AC5.4: test stdout is saved under `os.tmpdir()` and the test prints the file path;
  the return report records the run command, exit result, and path.
- AC5.5: `cast-satellite-status-report/test/run-fixtures.ts` and any other test still
  asserting removed behavior is updated; nothing outside this unit's owned paths changes.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (pattern
  to copy for temp-network fixtures plus template rendering assertions).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (real render entry).
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (real pool build).
- This skill folder's `ponytail.md` (ask B for path if unreachable; reuse first,
  smallest diff, no new abstractions).

## 4. Change list and needed interfaces

Files owned (no other unit touches these): the new e2e test, a new fixture dir
`.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/`
(observations with recorded probe outcomes, briefs, bodies, evidence drafts),
`.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`, the workspace
harness fixtures
`.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json`
and `provider-observations.json` (add required `probe` and
`google_business_profile` fields so `run-fixture-network.ts` passes), and any
other test file outside U1-U3 ownership that asserts removed behavior.

- Prerequisites that must land first: U1 (probe outcomes shape, pool build, GBP),
  U2 (`assertClaimBindings`, bindings, `rankItems`), U3 (assembly/verify behavior),
  U6 (validator opts gain `pageSlug`/`plannedTopnSlug`; brief gains optional
  `planned_topn_slug`). Consume as-is.
- Interfaces: probe JSON `{url, http_status, final_url, fetched_title, probed_at}`;
  brief per `page-brief.schema.json`; evidence per `page-evidence.schema.json` with
  `claim_bindings`; source lines per plan D10; rank rule per plan D11.
- Render entry and temp-network layout come from the read-first files; inspect, do
  not invent.

## 5. Do-not, reasons and exceptions

- Do not change production code, schemas, or the renderer: test plus fixtures only.
  A production defect found here returns a mismatch with evidence. Exception: none.
- Do not use external network: recorded fixtures only. Exception: none.
- Do not weaken any passing test to fit: failing tests stay failing until the
  mismatch is resolved. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: tests and fixtures only, offline, no weakening, and mismatch rather
  than rescoping.

## 6. Ordered steps

1. Fixture network plus positive bodies (AC5.1): recorded probe outcomes, briefs,
   bodies, evidence drafts; show the assembly plus render path green.
2. Positive render assertions (AC5.1, AC5.3): worded anchors, profile links, plain
   website name, rank-list shape, no raw URL in visible text, JSON-LD intact.
3. Negative cases (AC5.2): one case per named error, each proven to fail for its
   reason (fail-first: assert the code before trusting the pass).
4. Temp output plus path printing (AC5.4).
5. Leftover fixture updates (AC5.5).
6. Run section 7, then reread section 8 and fill the report.

Advisory size: about 12 files and under 40 turns; work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted check (with `./` prefix):
`bun test ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC5.1-AC5.5 hold with pasted command results including the temp output path.
Commit only owned paths in the worktree and return the commit ID. Limitations and
unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

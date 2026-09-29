# Brief U5b: e2e remainder (U5 produced nothing; provider capacity failure)

## 1. Goal

Same as brief-5 (plan D17, checklist items 13-rest and 14): the e2e test proving the
leaf on rendered output plus leftover fixture updates. Nothing from brief-5 has
landed; this brief is the full remainder with landed facts folded in.

## 2. Numbered acceptance criteria

- AC5.1: `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
  runs real `build-pools` from recorded probe-outcome fixtures (no network),
  schema-validated brief fixtures standing in for prep (checked-in JSON plus
  `page-brief.schema.json` validation), real `assemble-page.ts` with checked-in
  fixture bodies standing in for the writer, the real validator, and the real
  `dev-render-satellite` renderer, on one review site and one informational site.
  Rendered pages show worded dilutor anchors, provider facts linked to profiles, a
  website-only fact named in plain text, and a rank list whose only link is the
  client's. The positive review site sets brief `planned_topn_slug` to its top-N slug.
- AC5.2: each negative case fails with its named error: raw URL, code-span URL,
  provider website link, competitor rank-item link, client website link outside its
  first rank item, client website link in the first rank item of a NON-planned top-N
  page (QK-O1), two providers sharing a number with the claim bound to the wrong one,
  generic Google search URL as a profile, body edit after evidence binding (stale hash).
- AC5.3: tag-stripped rendered visible text carries no raw source URL; JSON-LD still
  holds website URLs in `LocalBusiness.url`.
- AC5.4: test stdout is saved under `os.tmpdir()` and the test prints the file path;
  the return report records the run command, exit result, and path.
- AC5.5: `cast-satellite-status-report/test/run-fixtures.ts`, the workspace harness
  fixtures `.claude/workspaces/seo/satellite-network/test/fixture-network/00-network/pool-observations.json`
  and `provider-observations.json` (add required `probe` and `google_business_profile`
  fields so `run-fixture-network.ts` passes), and any other test outside U1-U3/U6
  ownership still asserting removed behavior are updated. Whole-skill failures in
  `content-batch-schemas` and `phase-close` tests were reported pre-existing at lane
  head: verify against HEAD-with-your-changes-stashed and report; do not fix files
  outside your ownership.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts` (pattern
  for temp-network fixtures plus template rendering assertions)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (real render entry)
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (real pool build)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reuse first, smallest
  diff, no new abstractions)

## 4. Change list and needed interfaces

Files owned: the new e2e test, new fixture dir
`.claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/`
(observations with recorded probe outcomes, briefs, bodies, evidence drafts), the
files named in AC5.5, and any other test file outside U1-U3/U6 ownership asserting
removed behavior. Prerequisites landed at lane head: U1, U2, U3, U4, U6.

- Probe JSON: `{url, http_status, final_url, fetched_title, probed_at}`.
- Validator: `assertClaimBindings(body, bindings, geography,
  {dilutorUrls, clientUrl, pageKind, pageSlug, plannedTopnSlug})`; exemption only when
  `pageSlug === plannedTopnSlug` on `topn_list`.
- Brief per `page-brief.schema.json` with optional `planned_topn_slug`; evidence per
  `page-evidence.schema.json` with required `claim_bindings[]`.
- Source lines: `Source: [Name](profile-url), YYYY-MM-DD` or
  `Source: host, YYYY-MM-DD` (scheme-less host). Rank item = `^\d+\.\s` line.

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

Advisory size: about 14 files and under 40 turns; work clearly beyond it returns a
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

# Review B: one-client-link

Base: `c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f`
Reviewed head: `dd1eca170`
Verdict: `fix`

Blind review; peer review not read. No AREA.md in the diff, so the area-path
check is vacuous. Design exclusions hold: `write-network-link-plan/`,
`renderers/1.0.0/`, and `issues/` have zero diff entries (verified by grep).
`page-kind-geo_cluster.md` / `page-kind-topic_cluster.md` correctly keep
"Do not emit `[[BODY_LINK_HOST]]`" (still true; no stale claim).

## Fixes

### F1 Anchor fallback can emit exact_match (criterion 3)

`network-plan.ts:527` fills anchor-token shortfalls by cycling the full
`ANCHOR_ORDER`, whose 4th entry is `exact_match` — a type with no placement
that must halt instead (plan D4, `anchor-allocation.md` step 5). The token
math double-charges peers (once via `usedSoFar` deficits, once via capacity
subtraction), so reachable peer skew empties the tokens and the fallback
fires. The true remainder in the repro below ({1 branded, 2 partial, 1 naked}
over 4 home sites) is placeable, yet an exact anchor is emitted.

Repro (run on the reviewed head):

```text
assignSiteAnchors(8-site map [2 footer + 2 home peers, 4 affected homes],
  default mix, total 8, used {branded: 4})
→ {"site-6":"branded","site-8":"partial_match","site-7":"naked","site-5":"exact_match"}
```

Suggested correction: cycle only placeable types in the fallback
(`branded`, `partial_match`, `naked`), or halt `ANCHOR_MIX_UNPLACEABLE` when
tokens run short; add the peer-skew case as a regression test.

### F2 Shutdown rejects 0.2.0 footer plans with appended pages (criterion 7)

`link-resolution.ts parseLinkPlan020` returns `shape` for any footer plan page
without `client_link`. Appended pages legitimately carry none (plan D5), so
shutting down a footer site with drip content fails the whole site with
`LINK_PLAN_SCHEMA_UNSUPPORTED` instead of resolving every route (criterion 7:
"resolves every route of a footer site"). The 0.1.0 path resolves appended
pages, so this is a regression for that shape.

Repro (reviewed head, footer plan + one link-less `new-article` page,
matching sitemap + dist + deploy log):

```text
resolveShutdownRoutes(...) → {"ok":false,"code":"LINK_PLAN_SCHEMA_UNSUPPORTED",
  "detail":"link-plan.json does not match the accepted page shape",...}
```

Suggested correction: for `footer` placement, resolve link-less plan pages
with the site's footer link (they render it); reject only when no linked page
exists to source it. Add an appended-page footer case to the proof fixtures.

## Nits

### N1 Stale 0.1.0 comment in finalize-network.ts

The `LinkPlanDoc` comment ("The imported LinkPlanFile still types the 0.1.0
producer shape") is wrong: `LinkPlanFile` is 0.2.0 since u2 landed. The
`plan as LinkPlanFile` cast is now 0.2.0→0.2.0. Suggest deleting `LinkPlanDoc`,
typing `plan` as `LinkPlanFile`, and dropping the cast + comment. No behavior
impact.

### N2 Dead afterAll sweep in the e2e test

`one-client-link-e2e.test.ts` ends with `const sweep = (): void => undefined;
afterAll(sweep)` under a comment claiming cleanup. Harmless dead code with a
misleading comment; suggest deleting both lines.

## Verification evidence

- Blocking checks rerun on the reviewed head: `hooks:parity` 17/0,
  `contracts:verify` ok. Tree clean; review made no edits.
- F1/F2 repros executed as pasted above (both fail as described).
- Sampled suites on the lane during this pass: e2e 1 pass; planner 95 pass;
  anatomy 6 pass; render 33 pass + expectations (1.0.0/1.1.0 reproduce,
  drift clean, both scenarios); audit fixtures 130 pass exit 0; shutdown
  proof PASS; gate 6/6; ledger-core 12/12; blueprint/cast/domain-purchase
  PASS. Writer dir 135 pass + 3 phase-close failures reproduced identical on
  clean base (pre-existing, unrelated). `test:satellite-fixture-network`
  fails at per-site-audit on recorded-model divergence (accepted limitation
  per the report; not re-litigated here).
- E2E test reviewed: real stage CLIs (plan in-process via the same entry
  functions), zero mocks/stubs/spies, per-route assertions in the runner,
  rerun byte-compare, temp run root. No wording assertions beyond literal
  codes/paths.
- Docs checked against changed behavior: topn_list marker, batch SKILL
  literal command (refusal path preserved via no-sentinel behavior),
  check-link-payload.md, anchor-allocation.md math (matches code except F1),
  arch-plan SKILL.md, writer prose sweep (footer links uniformly
  renderer-owned, never authored). 0.2.0 schema: const, placement enum,
  rank_topn_slug if/then, no QA key.
- `auditRuleFor` now referenced only by `checkLocalQaSchema` (entity checks);
  `AUDIT_RULES` table correctly retained.

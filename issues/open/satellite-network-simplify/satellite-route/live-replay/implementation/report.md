# Implementation report: live-replay (slot B, implement passes 1-4)

## Outcome: BLOCKED by a fourth pre-existing cross-leaf defect

Update 2026-09-28 eve: blocker #3 was resolved upstream by
brief-plan-projection (merged to main at `864f0b0a1`; branch merged main).
Runs 10-12 then proved the route through content-writing (13 batches),
finalize, and the full C3 repair round, and surfaced blocker #4 below at
network-build audit. Same protocol: the run fails, the owning leaf reopens.

Update 2026-09-28 pm-2: blocker #2 was resolved upstream by
brief-dilutor-shape (merged to main; branch merged main at `1cdd0c68b`).
Its new prep-time brief validation immediately caught blocker #3 below
(fail-fast at content-prep instead of mid-writing). Same family, same
owner, one field over.

Update 2026-09-28 pm: blocker #1 (pool-smell) was resolved upstream by
pool-smell-freeze (merged to main; this branch merged main at `522c0ae9a`).
Runs 7-8 then surfaced blocker #2 below. The leaf code is complete and
committed; the labelled run cannot pass until content-batch normalizes
plan-script dilutor provenance to its own brief schema.

The leaf code is complete, committed, and unit-proven. The labelled live run
cannot pass: `content-prep`'s pool-smell gate rejects the pools built from the
fixture's recorded observations. The defect predates live-replay (proven
independent of it below), lives in merged sibling leaves, and is out of this
leaf's scope to fix. Per the design ("The run fails, and the owning leaf
reopens"), this pass ends via the blocker protocol.

- Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`
- Committed head: `64e82da0c130bcf34c6b7bd56300230e5e3b2c0d` (N12b, N13, two-pass build + measured audit evidence)
- Branch: `live-replay`, worktree clean at head.

## Blocker #4 (current): renderer drops `</p>` in tight lists (exact)

`dev-render-satellite/scripts/render-page.ts` `markdownBodyToHtml` overrides
`paragraph_open` with `() => '<p class="text-role-body">'`, ignoring
markdown-it's `hidden` flag. In tight lists the paragraph tokens are hidden:
the default close rule correctly emits nothing, but the custom open emits
`<p>` anyway, producing `<li><p>...</li>` with no `</p>` (run-12 site-1:
15 `<p` opens vs 12 closes). Minimal repro: render `- **A** b c.\n-
**D** e f.\n` with the two custom open rules.

The malformed HTML breaks the network-build audit: browser-core
`extract_text_style_evidence` returns records with `unresolvedReason`
("expected exactly one semantic surface class, found 0") for the
unwrapped text, failing readiness. Recorded-dist measurement is clean
(20 records, 0 unresolved), proving live-only divergence. Triggered by
real list content no fixture covers. Owner: satellite-build (one-line
fix: return `''` when `tokens[idx].hidden`). Out of live-replay scope.

## Exact operator action (blocker #4)

1. Reopen satellite-build: guard `paragraph_open` (and audit sibling
   open rules) with the `hidden` flag in `markdownBodyToHtml`; add a
   tight-list unit case.
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the checker,
   then complete C2/C3/C8/C9.

## Blocker #3 (resolved upstream by brief-plan-projection)

`arch-plan-satellite-network` writes link-plan `client_link` entries with an
extra `body_link_planning` object (context_hint, suggested_anchor,
suggested_anchor_type, target_slug). `prepare-briefs.ts:clientLinkFor`
spreads it verbatim (`...entry.client_link`) into page briefs.
`page-brief.schema.json#/properties/client_link` forbids additional
properties. Run 9 fails fast at content-prep:

```text
PREP_BRIEF_SCHEMA_INVALID: site-1/valve-maintenance: /client_link must NOT
have additional properties (schema: #/properties/client_link/additionalProperties)
```

Same defect family and owner as blocker #2 (verbatim plan-output copy
vs brief schema); brief-dilutor-shape fixed dilutors but missed
client_link. The minimal fix is inside content-batch (project client_link
to the schema shape in `clientLinkFor`, mirroring the dilutor
projection). Out of live-replay scope; no driver knob affects it
(prepare-briefs takes only the network id).

## Exact operator action (blocker #3, done)

1. Reopen content-batch: project `client_link` to `{url, anchor_type,
   anchor_text, position, qa_client_cta?}` in `prepare-briefs.ts`
   `clientLinkFor` (same treatment as the dilutor projection).
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the checker,
   then complete C2/C3/C8/C9.

## Blocker #2 (resolved upstream by brief-dilutor-shape)

`arch-plan-satellite-network` writes `04-content/dilutors.json` entries as
`{url, title, source, verified_at}` (provenance stamping; `source: "fresh"`,
live `verified_at`). `write-satellite-content/scripts/prepare-briefs.ts:646`
copies them verbatim into page briefs. `data/page-brief.schema.json` allows
only `{url, title}` per dilutor (`additionalProperties: false`).
`prepare-briefs` never validates its output (only `assemble-page.ts`
loads the schema), so content-prep exits 0 on invalid briefs; every
content-writing worker then fails assembly with
`ASSEMBLY_BRIEF_SCHEMA_INVALID` before any page is written, and
`advance-phase --manifest` refuses coverage (run 8: all units missing).

All four files (prepare-briefs, schema, assemble-page, and the plan-output
contract) belong to content-batch except the producer (plan-script); the
minimal fix is inside content-batch (strip to `{url, title}` when writing
briefs, and/or validate briefs at prep). content-batch's own tests pass
because its fixtures lack provenance fields. Out of live-replay scope.

## Exact operator action (blocker #2, done)

1. Reopen content-batch with the mismatch above: strip dilutor provenance
   to `{url, title}` in `prepare-briefs.ts` (and validate briefs against
   `page-brief.schema.json` at prep so this fails fast).
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD (exercises the
   committed N12 all-handoffs fix over 13 batches), then the checker, then
   complete C2/C3/C8/C9.

## Blocker #1 (resolved upstream by pool-smell-freeze)

`write-satellite-content/scripts/prepare-briefs.ts` (content-batch) runs
`_shared/scripts/pool-smell.ts` over the network pools. The pools built from
the fixture's recorded observations fail:

```text
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-leak-detection-tools
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-7-drain-cleaning-methods
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-3-water-filtration-options
POOL_SMELL_FAILED qa-questions: question: phrase repetition above threshold: 0.074 > 0.05
```

The `^top-[0-9]+` ban (`arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`)
fires on `topn_list` pools, the page kind whose genre IS top-N lists.
Reproduction independent of live-replay (worktree shell, no sessions):

1. `build-providers.ts` + `build-pools.ts` over the recorded fixture
   observations (the exact fixture-pipeline invocation) produce pools
   byte-identical to the live run's (`diff -rq` clean).
2. `pool-smell.ts` over those pools reports the same 4 failures above.

Nothing in the fixture pipeline ever ran pool-smell over these pools
(fixture `per-site-content-weave` is recorded; only `prepare-briefs` and its
test invoke the gate), so the inconsistency survived until the live replay
drove the real v2 route. No knob in live-replay scope avoids it: pool inputs
are fixed by the fixture, the draw is deterministic, the gate thresholds are
fixed, and fully live WebSearch cannot rank the fictional fixture client
(run 4: `CLIENT_NOT_RANKABLE`).

Owner candidates (B cannot decide intent): content-batch (gate calibration
for review-site pools) and/or research-pools (recording quality); the ban
data itself belongs to arch-differentiate-satellite-anatomy.

## Exact operator action (blocker #1, done)

1. Reopen one owning leaf (content-batch or research-pools) with the 4
   failures above plus this report's reproduction steps.
2. After its merge, resume live-replay implement: the code stands; rerun
   `bun .claude/workflow/scripts/run-satellite-live-replay.ts` once at the
   new HEAD, then `check-satellite-live-replay.ts --receipt`, then complete
   the report (C2/C3/C8/C9).

## Changed files and reasons

New (brief-1): `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
(consumer builder: dirty refusal, HEAD archive, frozen install, trust
pre-accept, trap copy, seed, trap reads), `.../lib/satellite-replay-fetch-trap.ts`
(preload: log + throw on api.anthropic.com),
`.claude/hooks/tests/satellite-replay-consumer.test.ts` (7 tests).

New (brief-2): `.claude/workflow/scripts/run-satellite-live-replay.ts`
(v2 driver: 12 routed phases, fault + repair round, E2E invoke, receipt).

New (brief-3/3b): `.claude/workflow/scripts/check-satellite-live-replay.ts`
(C1 checker, kebab-case failures), `.../fixtures/satellite-live-replay/`
(22 negatives), `.claude/hooks/tests/check-satellite-live-replay.test.ts`
(23 tests: 1 positive + 22 negatives).

New (brief-4): `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs`
(per-site + STATUS Playwright spec).

Edited: `package.json` (+1 `test:e2e:satellite-live-replay` script, deps
untouched), `.claude/workspaces/seo/satellite-network/runbook.md` (+8 runbook
lines), `.claude/browser-core/tests/README.md` (e2e lane),
`.claude/browser-core/jsconfig.json` (one-char fix: missing comma broke
Playwright discovery; invalid JSON at HEAD, verified).

B run-driven repairs (all committed): N4 verbatim completed-events, N5 trust
pre-accept, N6 trap scoped to script spawns (CLI is a bun binary), N7
research objective + launchChecked hint, N8/N9 recorded-observation replay,
N10 consumer config.md + min_providers 8. See plan.md Implementation notes.

## Commands run (results pasted, artifacts in worktree .temp/)

- `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts`: red
  then green, 7 pass / 0 fail (43 expects). (`.temp/live-replay-brief1/`)
- `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`: red
  0/15 then green 23/23 (1 positive + 22 negatives). (`.temp/brief-3-evidence/`,
  `.temp/brief-3b/`)
- Playwright scratch: green exit 0 / 3 passed (x2), 404-negative exit 1
  with error-context.md, `npm run test:e2e:satellite-live-replay` exit 0
  with 3 traces. (`.temp/brief-4/logs/`)
- `bun run hooks:typecheck`: exit 0. `bun run hooks:verify`: all stages
  pass (1924 tests, parity 17/17, libraries, mojibake, image-prop-wiring),
  zero `(fail)`. (`.temp/live-replay-hooks-verify.log`)
- `bun run hooks:parity && bun run contracts:verify`: 17/17, contracts ok
  (pre-existing backlink warnings only).
- `--print-plan` at 78994bb: 12 phases, live pins (opus-5-5/medium),
  fault `site-1/catalina-foothills`. (`.temp/live-replay-print-plan.log`)

## Labelled-run history (all in `.temp/satellite-live-replay/<rev>/`)

| run | rev | result |
|---|---|---|
| 1 | 78994bb | first session hit workspace trust gate |
| 2 | 0ec42af | trap (BUN_OPTIONS) killed CLI's own API calls (N6) |
| probe | — | research handoff lacked `objective`, hook blocked (N7) |
| 3 | ba2e5a1 | seeded 00-network half-frozen, skill preflight halted (N8) |
| 4 | 8c485b5 | fresh WebSearch cannot rank fictional client, `CLIENT_NOT_RANKABLE` (N9) |
| 5 | 5d292f2 | missing consumer config.md wiped workspace; missing min_providers (N10) |
| 6 | ee2d111 | research + plan pass live; content-prep POOL_SMELL_FAILED (BLOCKER #1, since fixed upstream) |
| 7 | 522c0ae | past content-prep; concurrent slot launchers refused by session lease (N11: sequential + release) |
| 8 | bc8df19 | 5/13 batches launched (N12: cycle all handoffs, committed); workers fail `ASSEMBLY_BRIEF_SCHEMA_INVALID` on brief dilutor provenance (BLOCKER #2, since fixed upstream) |
| 9 | 1cdd0c6 | prep validation (new) fails fast on brief `client_link.body_link_planning` (BLOCKER #3, since fixed upstream) |
| 10 | 864f0b0 | full content-writing (13 batches); N12b slot-cycle bug in verification (fixed, committed) |
| 11 | ebec70e | all batches + advance + finalize + repair round pass; gate handoff `report_dir` must be absolute (N13, fixed, committed) |
| 12 | 11eee49 | through C3 repair round (gate-1 named only `site-1/mitman`, rerun `[]`); network-build audit fails on renderer `<p>` bug (BLOCKER #4) |

Run 6 got furthest: live research session built providers.json + pools/ +
citations.json from replayed observations, network-plan completed, then the
blocker above. Farthest receipt-less state: `phase: content-prep`.

## Known limitations

- `api-key-in-env` scans recorded surfaces (argv, consumer settings/.env);
  the trap log is the real runtime guard (any use throws + logs).
- E2E STATUS selector matches `render-per-site-card.ts` at HEAD; true render
  shape proven only by the live run.
- One fault of one kind in one page (plan open limitation, preserved).
- Research replays recorded search outputs; only WebSearch is replayed, all
  builds + log + completion are live in a real session (N9 rationale above).
- Trust pre-accept writes one scoped key in `~/.claude.json` (no CLI bypass
  exists); briefly races concurrent CLI writes.

## Unverified criteria

C2, C3 (run never reached the gate), C4 live-binding, C5 positive leg, C6
live legs (all 22 proven on temp evidence only), C7 live leg (scratch only),
C8 (no same-HEAD component list without a run), C9 run half (code + runbook
+ script committed; the single run pending). C1 (scripts + trap), C10
(typecheck + verify at merged HEAD: 1925 tests, parity 17/17, zero fails)
verified. C6 temp-evidence legs verified 22/22. The N12 all-handoffs fix is
committed but unverified live (verify in the resume run).

## Worker returns folded in

- brief-1 (consumer lib + trap): 6/6 then 7/7 after B's trust seam; PATH-shim
  install proof; `BUN_OPTIONS` replaces inherited value (limitation).
- brief-2 (run script): 1065 lines; `--print-plan` verified in clean clone;
  found F1 (BUN_OPTIONS space form, fixed by B).
- brief-3/3b (checker + 22 fixtures): 23/23; failure-name table in report;
  positional gate binding; hvac/shape-invalid single-arm proofs (limitation).
- brief-4 (E2E + docs): Playwright 1.63.0 conventions verified
  (trace.zip per test, error-context.md on failure); jsconfig comma fix.

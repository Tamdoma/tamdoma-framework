# Brief 5: fixture tree + runner + README (plan checklist 11-12)

## 1. Goal

Build the checked-in fixture network and the typed step runner (plan D1, D2, D12, D13, D15, D17):
four real-producer sites over recorded model/external outputs, executed offline with a kind/run report.
Depends on briefs 1-4. Brief 6 adds the contract test, boundary tests, negatives, enum check, and wiring.

## 2. Numbered acceptance criteria

1. Fixture config plus recorded research/pools validate against consumer schemas; real provider build,
   persona, and sitemap run green for all four sites.
2. Real image bootstrap, anonymizer, per-site + network-comparison audits, status report, gate approval,
   and deploy preflight run green; recorded content/dist/schema/tokens/link-plan/dilutors/domain validate
   and satisfy every runnable check.
3. The report prints each step with kind and run; the network trap fails a fetching step naming the step;
   tool-dependent checks (Lighthouse, browser, exiftool) are named as not run, never passed.
4. Two runs are byte-identical on persona, sitemap, pools, image manifest plus assets; the README states
   the plan D17 swap rule once.
5. `bun .claude/workspaces/seo/satellite-network/test/fixture-network/run-fixture-network.ts` is green
   end to end; the section 7 changed-test command is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D1, D2, D12-D15, D17, concrete scenario, Implementation notes (runner exports for brief 6):
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (the temp-root + ledger + gate pattern to
  copy: `createTempProjectRoot`, `satelliteConfigFixture`, `network*` path helpers, `setCheckpointGate` +
  `approveSatelliteGate`, phase-log shape).
- Real-step entries and their handoff schemas (inspect, do not guess): `build-providers.ts`,
  `generate-persona.ts`, `generate-sitemap.ts`, `design-bootstrap-image-slots/scripts/load-model.mjs` +
  `run-bootstrap.mjs`, `dev-anonymize-dom/libraries/parse-handoff.ts`,
  `test-audit-satellite-network/scripts/audit-core.ts` (`AuditHandoff`, `runPerSite`,
  `runNetworkComparison`, `runNamedCheck`, non-integration mode in `test/run-fixtures.ts:39-45`),
  `cast-satellite-status-report/scripts/lib/state-types.ts` + `run-per-network.ts`,
  `admin-satellite-approve/scripts/resolve-gate.ts`, `dev-cf-workers-deploy/scripts/deploy-core.ts`
  `runPrep` (the offline deploy preflight; verify it performs no network I/O).
- Every per-site audit check's inputs (read each check function before authoring recorded artifacts).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

New: `.claude/workspaces/seo/satellite-network/test/fixture-network/` tree (config, recorded outputs,
`README.md`, `run-fixture-network.ts`, empty `phases/` dir for brief 6).

Fixture identity (D1): niche `plumbing`; cities Tucson AZ + Albuquerque NM; `site-1` partner_business /
Tucson, `site-2` review_or_comparison / Albuquerque, `site-3` info_or_blog / Tucson, `site-4` local_qa /
Albuquerque; persona `archetype_override`s `family_owned`, `clinical`, `editorial`,
`master_practitioner` so route keys differ. Config `strategy.audit_evidence_ttl_days` generous (e.g.
3650) so the gate never goes stale; `link_payload_config.qa_client_cta_density` matching authored QA
marks; sentence-variance band and banned-word threshold set to explicit wide-but-honest values (e.g. variance min 0 max 10) and recorded in the report.

Recorded set (authored to consumer schemas + D7 contract): research observations (the `ObservationsFile`
shape `build-providers.ts` reads, with an operator ranking the loader accepts), network pools at the
`networkPoolPaths` layout sized at `requiredPoolCounts` plus headroom per site, design tokens, JSON-LD
schema files, link-plan + dilutors (`live: true`, status 200) per site, page content
(`pages/<slug>.md` 2.0.0 front matter with `url_path` from the real sitemap routes; bodies CommonMark
with only the trailing footer-link raw HTML form), weave manifests per the plan contract
(`generation { source: 'session', session_id, tool_use_id, body_sha256 }`, both body hashes equal the
final body sha256), Astro dist per site (HTML at route paths with planned client + dilutor anchors, no
generator metadata, image slots matching the real bootstrap manifest, plus whatever sitemap/robots/schema
artifacts the checks require), domain purchase record.

Ordering inside the unit: run real persona + sitemap first, then author recorded content/dist/link-plan to
the real sitemap's pages; run real bootstrap, then author dist image slots to its manifest.

Runner (`run-fixture-network.ts`):

```ts
export interface FixtureStep { name: string; kind: 'script' | 'model' | 'external'; run: { mode: 'real' } | { mode: 'recorded'; paths: string[] }; reads: string[]; writes: string[] }
export function buildSteps(): FixtureStep[];
// one exported async executor per real step, each taking a shared ctx { runDir, ... }
export async function executeSteps(steps: FixtureStep[], ctx: Ctx): Promise<void>; // in order; throws naming step + reason
```

Behavior: create temp root (copy the blueprint pattern; `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`,
restore after); read recorded files via `import.meta`-relative absolute paths and copy them into the run
tree; a `script` step with `run.mode === 'recorded'` fails naming the step; every real step's output is
schema-validated and its consumer executed; the network trap (patched global `fetch` + `http`/`https`
request) throws naming the step on any outbound call; audit runs non-integration; the report prints each
step with kind and run and names tool-dependent checks as not run; the runner always executes twice and
compares persona, sitemap, pools, image manifest plus assets byte for byte (ledger, audit reports,
`STATUS.html` excluded); failures exit non-zero naming step and reason. Keep a single editable phase list
so brief 6 can append the contract and negative phases.

`README.md`: fixture layout, the real/recorded step table, and the D17 swap sentence exactly once.

## 5. Do-not, reasons and exceptions

- Do not write the contract test, boundary tests, negatives, enum check, or package wiring. Reason: brief
  6 owns them; this unit leaves the `phases/` dir and phase list ready. Exception: none.
- Do not add golden-output comparisons on real steps. Reason: D13 compares only the named artifact set
  across two runs. Exception: none.
- Do not mark tool-dependent checks passed. Reason: D15 names them not run. Exception: none, and any
  other check that cannot pass offline is a mismatch, not a skip.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: brief 6
  builds on the runner exports. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: brief 6 owns its files, no goldens on real steps, tool-dependent checks stay not-run,
brief 6 builds on the runner exports, code-only branch, no credentials. Exceptions: a revised brief from
B for scope/interface conflicts; nothing else has an exception.

## 6. Ordered steps

1. Inspect every real-step handoff schema and every per-site audit check's inputs; record the minimal
   artifact each needs (criteria 1-2).
2. Write the fixture config, recorded observations, and network pools sized from `requiredPoolCounts`;
   run real provider build + persona + sitemap green for all four sites (criterion 1).
3. Run real bootstrap; author recorded schema/tokens/link-plan/dilutors/content/manifests/dist/domain to
   the real sitemap pages and the real bootstrap manifest (criterion 2).
4. Write the runner with trap, validation, report, and double-run compare; run it green minus brief-6
   phases; temp-prove the trap with a fetching stub step, then remove the stub (criteria 3-4).
5. Write the README with the D17 sentence once (criterion 4).
6. Run the end-to-end command and the section 7 changed-test command (criterion 5).

Advisory size: about 50 small files, under 80 turns; data files are one write each. If the budget runs
out, stop after a green committed step boundary and report exactly what remains; B will brief the
remainder separately.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: `bun .claude/workspaces/seo/satellite-network/test/fixture-network/run-fixture-network.ts` and
direct real-step invocations with `/tmp/` handoffs. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted runner output (kind/run per step, determinism result, not-run
list). Record the config's explicit threshold values and any check input that forced an artifact choice.
`phases/` stays empty for brief 6.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

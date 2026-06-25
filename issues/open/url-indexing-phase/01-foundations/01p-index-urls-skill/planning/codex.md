# Position

The planning brief is ready to move toward implementation planning after the consultant round, with three planning decisions fixed before synthesis: Direct Mode should use the same all-accepted failure contract as Blueprint Mode, verification should follow the existing package-script/framework verification lane instead of adding a posttool `verification-gates.json` by default, and the runner output contract should be a typed JSON boundary consumed by both subroutines. The brief's core direction fits the framework: a dedicated `.claude/skills/dev-index-urls/` skill is the right abstraction because no indexer capability exists today and the work has one direct ask, one deliverable class, and one reason to change. `.claude/docs/reference-index.md`

The proposed skill placement also fits the framework hierarchy. Skills live under `.claude/skills/<prefix>-<name>/`, advertise subroutines through `SKILL.md`, and keep per-target procedure in `subroutines/<partition>/<name>.md`; `phases/index-from-sitemap` and `phases/whole-skill-default` match that dispatch model. `.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`

The strongest part of the brief is its executable credential boundary. The Ahrefs audit skill demonstrates the exact local pattern: a Bun runner owns process-env secret resolution, a REST library owns API parsing and error mapping, and mocked Bun tests prove behavior without live API calls. The new Monkey Indexer skill should mirror that shape closely instead of introducing a different connector style. `.claude/skills/test-audit-backlink-portfolio/SKILL.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

One live correction matters: the planning brief records `_shared/libraries/secret-env` as unresolved, but the current tree does contain `.claude/skills/_shared/libraries/secret-env/index.ts` with `resolveSecret`, `readSecret`, `redact`, and `redactRecord`. Implementation should reuse that shared helper and remove the "maybe create a skill-local helper" branch unless a concrete type mismatch appears while coding. `.claude/skills/_shared/libraries/secret-env/index.ts`

I would not broaden the leaf. The brief correctly excludes blueprint edits, `validate-handoff-schema.ts`, and dev-build-astro sitemap canonicalization. This leaf should create the indexer skill and the sitemap ingestion subroutine only; phase-02 leaves can wire the new skill into blueprints once the skill surface is stable. `issues/open/url-indexing-phase/SERIES.md`; `.claude/workflow/skill-shape-contract.md`

# Recommended Direction

Implement the brief as a new `.claude/skills/dev-index-urls/` folder that follows the Ahrefs API-runner pattern with Monkey Indexer-specific types, halt codes, tests, and documentation. The implementation plan should treat `docs/monkey-indexer-api-v1.md`, `scripts/libraries/monkey-indexer-rest.ts`, `scripts/run-index-urls.ts`, `subroutines/phases/index-from-sitemap.md`, and `subroutines/phases/whole-skill-default.md` as one coherent boundary rather than separate optional pieces.

Resolve Decision Fork 1 as: Direct Mode reports the same accepted/rejected/invalid breakdown and exits non-zero on any rejected or invalid URL. Direct Mode lacks a blueprint checkpoint, but it still consumes credits and talks to an external indexing API; a success-shaped exit on partial acceptance would be misleading. The all-accepted gate is already operator-locked for the skill, and keeping it mode-independent makes the runner contract easier to test and safer to reuse. `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`

Resolve Decision Fork 2 as: do not add a `verification-gates.json` by default. The current posttool gate mechanism runs after a spawned skill execution and matches runtime `handoff.phase`; it is appropriate for deliverable gates like `dev-build-astro`, not for proving a newly added API runner's mocked contract during repository verification. `.claude/hooks/posttool/posttool-skill.ts`; `.claude/skills/dev-build-astro/verification-gates.json`

Instead, add a package script comparable to `test:ahrefs-env-runner` and include it in `framework:verify` if the implementation adds deterministic fixture coverage that must stay green repository-wide. The Ahrefs precedent uses `scripts/test/ahrefs-runner.test.ts` plus `test:ahrefs-env-runner` under `framework:verify`, while the Ahrefs skill itself has no `verification-gates.json`. `package.json`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

Resolve Decision Fork 3 by defining the runner output as the stable contract before implementation. I recommend this JSON shape:

```json
{
  "status": "accepted" | "halted",
  "mode": "direct" | "sitemap",
  "input": {
    "url_count": 0,
    "batches": 0
  },
  "submitted": [],
  "rejected": [],
  "invalid_urls": [],
  "tracking_ids": [],
  "credits_remaining": 0,
  "rate_limit": {
    "remaining_minute": 0,
    "remaining_hour": 0,
    "remaining_day": 0
  },
  "secret_refs": ["MONKEY_INDEXER_API_KEY"]
}
```

For failures, keep the same envelope and add a typed `halt` object with `code`, `message`, `status`, `request`, `response_body`, and any `partial_submit` data from `402`. Do not invent a separate prose-only output path; the subroutines should parse the runner JSON, write human-readable summaries, and HALT from the typed result. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

The REST library should be stricter than the Ahrefs precedent where Monkey Indexer has a known envelope. Parse the universal `{ success, message, data }` shape explicitly, map `/me`, `/submit`, and `/submissions` data into discriminated response types, and include status/body/request context on every typed halt. This issue should not use fallback parsing or silent "best effort" handling because the operator explicitly locked submit-and-verify acceptance. `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`

The sitemap subroutine should own host correctness exactly as the brief says. It should fetch the live `sitemap.xml`, parse URLs, reject relative URLs, reject URLs whose hostname differs from the canonical domain, chunk accepted candidates into <=50 URL batches, and pass only those batches to the runner. It should not try to repair wrong hosts, rewrite canonical URLs, or infer site configuration; leaf 02 owns build-time canonicalization. `issues/open/url-indexing-phase/SERIES.md`

# Risks

The largest planning risk is accidental success on partial acceptance. Monkey Indexer can return accepted, rejected, and invalid lists in the same response; if Direct Mode returns success while reporting rejections, future operators may read a failed indexing run as complete. The implementation plan should make non-empty `rejected` or `invalid_urls` a non-zero runner result in every mode. `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`

The second risk is spending credits before proving the run is affordable. The plan correctly requires `GET /me` and `data.credits.available >= url_count` before `/submit`; the implementation should keep the health preflight and credit preflight separate so a connectivity failure cannot be mistaken for a credit failure. `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`

The third risk is copying the Ahrefs REST client too literally. Ahrefs uses endpoint-specific rows and quota headers; Monkey Indexer has a universal envelope, explicit `402` partial-submit data, and rate-limit headers across minute/hour/day windows. The new REST library should reuse the structural pattern, not the parsing looseness. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

The fourth risk is wiring a `verification-gates.json` without a runtime phase that can supply meaningful args. The posttool runner resolves gate args from handoff fields and runs after skill completion; an indexer runner fixture test belongs in repository verification unless the skill later adds a real runtime verification phase. `.claude/hooks/posttool/posttool-skill.ts`

The fifth risk is stale planning text around the secret helper. Because `.claude/skills/_shared/libraries/secret-env/index.ts` exists now, implementation should not create a parallel helper. A later synthesis should update the planning brief's Doc/Code Tensions so the canonical brief no longer tells the implementer to search for an absent primitive. `.claude/skills/_shared/libraries/secret-env/index.ts`

The sixth risk is scope bleed into blueprint contracts. This leaf is the phase-01 dependency barrier for later blueprint-wiring leaves, but it should not add `url-indexing` phases or Phase Contract rows. The only index-surface registration it should do is the framework reference index entry for the new skill. `issues/open/url-indexing-phase/SERIES.md`; `.claude/docs/reference-index.md`

# Simpler Alternative

The simpler alternative is to create only `SKILL.md`, the two subroutine docs, and a thin `run-index-urls.ts` script without a separate REST library or mocked test harness. I do not recommend it. It would satisfy the folder shape on paper, but it would leave the expensive and failure-prone behavior untyped, harder to test, and inconsistent with the existing credentialed API-runner precedent. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

A narrower acceptable simplification is to reference-document `GET /submissions` and type it in the REST library, but not expose a runner operation for polling status. The plan already excludes lifecycle polling, and keeping `/submissions` out of the executable path avoids turning this leaf into long-poll status tracking. `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`

# Checklist

Implementation planning should carry these decisions forward:

- [ ] Keep `.claude/skills/dev-index-urls/SKILL.md` overview-only, with startup rules, Direct Mode local planning, `## Subroutines`, execution-log requirements, and secret-redaction rules.
- [ ] Put blueprint sitemap procedure only in `subroutines/phases/index-from-sitemap.md`; put Direct Mode any-source procedure only in `subroutines/phases/whole-skill-default.md`.
- [ ] Reuse `.claude/skills/_shared/libraries/secret-env/index.ts` for `resolveSecret` and `redact` unless implementation proves a real incompatibility.
- [ ] Implement `scripts/libraries/monkey-indexer-rest.ts` with explicit envelope parsing, typed data for `/`, `/me`, `/submit`, and `/submissions`, and typed halt errors that carry status, request context, response body, and partial-submit context.
- [ ] Implement `scripts/run-index-urls.ts` as the only process-env credential boundary for `MONKEY_INDEXER_API_KEY`.
- [ ] Preflight `GET /`, then `GET /me`, then compare `credits.available` against the submitted URL count before any `/submit`.
- [ ] Pace batches against minute, hour, and day limits; honor `Retry-After` for `429`.
- [ ] Submit in batches of <=50 and treat any non-empty `rejected` or `invalid_urls` as a failing run in both Direct Mode and Blueprint Mode.
- [ ] Emit one stable JSON result contract for both modes, including accepted/rejected/invalid/tracking IDs, credit and rate-limit metadata, `secret_refs`, and typed halt details.
- [ ] Surface `401`, `402`, `405`, and `422` immediately with full context; retry `429`, `500`, and `503` with warnings, then raise the last typed error.
- [ ] Branch `503` handling on `data.error_code == "indexing_paused"` when present, not on human-readable message text.
- [ ] Write `docs/monkey-indexer-api-v1.md` from the full API contract in the planning brief.
- [ ] Add mocked Bun tests for all-accepted success, partial reject/invalid failure, short-credit preflight, `402` partial submit, retry-then-raise paths, immediate auth/input failures, secret redaction, and malformed envelope handling.
- [ ] Add a package script for the new runner tests and wire it into `framework:verify` if the fixture suite is intended as a repository-wide contract.
- [ ] Do not add `verification-gates.json` unless implementation creates a real skill runtime verification phase that should run posttool.
- [ ] Register `dev-index-urls` in `.claude/docs/reference-index.md`.
- [ ] Do not edit blueprint markdown, `validate-handoff-schema.ts`, or dev-build-astro surfaces in this leaf.
- [ ] Run `bun run skills:scan` and the new runner test script before considering the implementation plan complete.

## Rebuttal Addendum

Claude's independent position substantially confirms the same implementation-planning direction: build `dev-index-urls` as the Ahrefs-style credentialed API leaf, keep Direct Mode and Blueprint Mode on one all-accepted gate, avoid `verification-gates.json`, define the runner JSON contract now, and reuse the shared secret helper. I agree with that convergence and would carry it into synthesis as the lowest-complexity path because it reuses the framework's existing skill, subroutine, runner, REST-client, package-script, and mocked-test patterns instead of creating a parallel connector style. `.claude/docs/llm-context.md`; `.claude/workflow/skill-shape-contract.md`; `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`

Claude's strongest correction is the secret-resolution call site. My independent position described the runner as the process-env boundary, which is true at the process level, but the Ahrefs precedent resolves `AHREFS_API_KEY` inside `createAhrefsRestClient()` via the shared `resolveSecret()` helper, and the runner invokes that factory. The synthesis should word the decision the same way: the Bun runner is the credential-boundary process, while `createMonkeyIndexerRestClient()` is the concrete resolution call site. `.claude/skills/test-audit-backlink-portfolio/scripts/libraries/ahrefs-rest.ts`; `.claude/skills/_shared/libraries/secret-env/index.ts`

I also accept Claude's refinement that the missing-secret halt should reuse the shared `MISSING_ENV` code instead of introducing a Monkey-specific `missing_secret_env` or `MISSING_SECRET_ENV` variant. That keeps the implementation aligned with the existing helper and with the Ahrefs runner test, which already asserts the shared halt. `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

On the runner output contract, Claude's `halt: null` success field and explicit halt-code union are good synthesis material. I would keep the contract strict but not overfit it before coding: define the shared envelope, required success fields, and typed `halt` object now; let implementation choose the smallest discriminated union that maps the Monkey Indexer API plus runner-owned preflights without duplicating subroutine-only states. The important planning decision is one parseable JSON boundary for both subroutines, not a prose-only success path. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

One placement caveat: Claude is right that wrong-host sitemap URLs are the highest practical credit-burn risk, but the planning brief already assigns that guard to `subroutines/phases/index-from-sitemap.md`. I would not require a runner-level `HOST_MISMATCH` unless the runner receives a canonical-host input and explicitly owns that validation. Otherwise, duplicating host validation in both the subroutine and runner creates two authorities for the same invariant. The synthesis should say: sitemap fetch and absolute/same-host validation are subroutine-owned; runner-owned halts cover API connectivity, credit preflight, submit acceptance, rate limiting, transport errors, malformed envelopes, and secret resolution. `issues/open/url-indexing-phase/01-foundations/01p-index-urls-skill/planning/plan.md`; `.claude/workflow/skill-shape-contract.md`

I agree with Claude's verification position without modification. `verification-gates.json` is consumed by the posttool skill hook against runtime handoff phases and deliverable/evidence paths, while Ahrefs proves its credentialed runner through a Bun test script wired into `framework:verify`. The implementation plan should add `test:index-urls-runner` and wire it into `framework:verify` unconditionally because the submit-and-verify runner suite is this leaf's repository-wide contract, matching the Ahrefs `test:ahrefs-env-runner` precedent. `.claude/hooks/posttool/posttool-skill.ts`; `.claude/skills/dev-build-astro/verification-gates.json`; `package.json`

Net recommendation for synthesis: adopt the shared position, fold Claude's secret-call-site and `MISSING_ENV` corrections into the canonical plan, keep my `verification-gates.json` caution, and preserve the subroutine-owned host-match boundary unless implementation deliberately passes canonical-host context to the runner.

### Second-Round Response To Claude's Rebuttal

Claude's rebuttal of my rebuttal is correct on all four sharpenings it raises, and none of them creates a new decision fork. The synthesis should tighten the plan rather than stage another debate round.

First, I retract the conditional wording around `framework:verify`. Since `package.json` already wires `test:ahrefs-env-runner` directly into `framework:verify`, the new `test:index-urls-runner` package script should be wired the same way once the runner suite exists. The test is not optional policy; it is the deterministic proof of this leaf's all-accepted external-API contract. `package.json`; `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`

Second, I accept the always-present `halt` discriminant. The runner result should carry `halt: null` on success and a typed `halt` object on failure, keyed by `status`. That keeps the cross-leaf contract stable for Direct Mode, the sitemap subroutine, and later blueprint wiring without optional-key probing. `.claude/skills/test-audit-backlink-portfolio/scripts/run-ahrefs.ts`

Third, I close my earlier "unless a concrete type mismatch appears" hedge around secret resolution. The live helper already exports `resolveSecret(envVar, remediation)` and raises the shared `SecretHalt` code `MISSING_ENV`; the Monkey client should reuse it directly and must not add a skill-local credential helper or a `missing_secret_env` runner halt. The operator doc's `missing_secret_env` name belongs to the browser-pack op-dispatch path, while agent-executed Bun scripts use the shared helper path. `.claude/skills/_shared/libraries/secret-env/index.ts`; `.claude/docs/secret-env-operator-setup.md`

Fourth, I accept the frontmatter correction. The new skill should mirror the Ahrefs precedent's dual `tools:` and `allowed-tools:` fields, plus `context: fork`, `disable-model-invocation: true`, and `workspace: development`; the current planning brief's `allowed-tools`-only wording is under-specified. `.claude/skills/test-audit-backlink-portfolio/SKILL.md`; `.claude/workflow/skill-shape-contract.md`

Net second-round recommendation: synthesis should adopt Claude's four tightenings, keep the shared no-`verification-gates.json` direction, keep host-match validation subroutine-owned unless the runner is deliberately given canonical-host input, and move directly to planning synthesis. No unresolved consultant fork remains.

## Addendum Log

- 2026-06-25: Codex independent planning position written from the planning brief and live framework grounding. Recommends mode-independent all-accepted failure semantics, package-script/framework verification over default `verification-gates.json`, a stable typed runner output contract, and reuse of the now-present shared `secret-env` helper.
- 2026-06-25: Codex rebuttal addendum written after reading Claude's independent planning position only. Accepts Claude's secret-resolution call-site correction and shared `MISSING_ENV` refinement; preserves the subroutine-owned host-match boundary.
- 2026-06-25: Codex second-round rebuttal response written after reading Claude's rebuttal addendum by explicit operator request. Accepts Claude's four tightenings: unconditional `framework:verify` wiring, always-present `halt`, shared `MISSING_ENV` only, and dual `tools:` plus `allowed-tools:` frontmatter.

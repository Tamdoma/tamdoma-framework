# Brief fix1: repair round 1 — contract coverage, owner imports, doc line (review-A F1-F3)

## 1. Goal

Repair the three review Findings without changing locked scope or weakening criteria: strengthen the D7
contract test to the full manifest shape with two-directional coverage (F1), move `SITE_TYPES`/`PAGE_KINDS`
into the vocabulary owner and import them in both arch scripts (F2), fix the stale `persona.id` doc line
(F3), plus two zero-green-path-impact take-alongs (child-failure stderr print, truthful gate write
declaration).

## 2. Numbered acceptance criteria

1. `assertSiteContract` validates the full D7 shape: manifest `_schema_version === '1.0.0'`;
   `generation.source === 'session'` with non-empty `session_id`/`tool_use_id`; every `links[]` entry
   has `kind` in `{client, dilutor}` plus non-empty `anchor_text`/`anchor_type`/`target_url`/`position`;
   every `anchor_judgments[]` entry has non-empty `anchor_text`/`target_url`/`rationale`/`session_id`/
   `tool_use_id` plus `verdict` in `{YES, NO}`; every `placed_dilutor_urls[]` entry has `site_id` equal
   to the config id plus non-empty `page_slug`/`url`/`iso_timestamp`; the multiset of
   `(page_slug, url)` from `kind: dilutor` page-links equals the placed set; `frontMatter.slug` equals
   the sitemap slug and `frontMatter.kind` equals the sitemap `page_kind`. Each violation fails with a
   distinct code naming slug (and index where applicable).
2. Reverse coverage: a manifest page whose slug is absent from the sitemap fails, and a `pages/*.md`
   file whose basename is absent from the sitemap fails, each naming the extra. The existing
   body-mutation negative still fails `CONTRACT_ANCHOR_HASH` naming the slug.
3. `satellite-vocabulary.ts` exports `SITE_TYPES` and `PAGE_KINDS` const arrays (same values) with the
   types derived from them; `generate-persona.ts` and `generate-sitemap.ts` contain no local
   `SiteType`/`PageKind`/`SITE_TYPES` declarations and import them; the persona test's `SiteType`
   import and the enum check's `SITE_TYPES` owner pointer move to the vocabulary module (read the
   check's extractor first: `T()` parses type unions, `L()` parses const lists — use whichever fits the
   new form); outputs byte-identical for equivalent inputs.
4. `process.md:20` reads `persona_id`; the runner child prints the failing step id + reason to stderr
   before exiting; the gate step's declared writes name the real `.spec/orchestrator/.hook-state.json`
   path (verify the actual path by grep, express with existing ctx vars).
5. Temp tamper proofs (deleted after) show each newly enforced check tripping on tampered copies and
   passing on clean ones; the full runner, all three phase modules run directly, the enum check, and the
   persona/sitemap/audit/weaver test files from the implement pass are green; the section 7 changed-test
   command is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D3, D7, A6, A8 plus Repair round 1 note:
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- Reviews (F1-F3 binding): `.../fixture-network/review-A.md`, `.../fixture-network/review-B.md`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/contract-test.ts` (full, ~150
  lines) and `phase-lib.ts` (`fail` semantics — verify it throws).
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` (add consts here),
  `generate-persona.ts` lines 29-33 + `isSiteType` (~220-221) + `siteTypeEligibility` (~188),
  `generate-sitemap.ts` lines 12-27, `generate-persona.test.ts` line 17 import,
  `verify-satellite-vocabulary-enums.ts` extractor (`T`/`L`, ~105-130) + owner table line ~122.
- Runner child catch (~655-661) and gate step `writes` (~503); hook-state real path at
  `.claude/hooks/infrastructure/hook-state-core.ts:188`.
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- `phases/contract-test.ts`: extend `ManifestPage`/`Manifest`/`SitemapPage` (add `page_kind`) and
  `assertSiteContract` per criterion 1; add reverse-coverage loops per criterion 2. Keep `fail()` codes
  distinct and slug-naming; keep the body-mutation negative's expected code/order intact (shape checks
  must pass on its tampered copy — only body bytes + `body_sha256` change there).
- `lib/satellite-vocabulary.ts`: add the two const arrays; derive the types from them (identical values).
- `generate-persona.ts`: delete local `SITE_TYPES`/`SiteType`, import const + type from the vocabulary
  module (verify relative path; vocabulary imports nothing, so no cycle). Keep `siteTypeEligibility`,
  `BlacklistCell`, and all behavior.
- `generate-sitemap.ts`: delete local `SiteType`/`PageKind`, import types from vocabulary. No draw changes.
- `generate-persona.test.ts`: move the `type SiteType` import to the vocabulary module.
- `verify-satellite-vocabulary-enums.ts`: move the `SITE_TYPES` owner entry to `VOCAB_TS` in the fitting
  extractor form; nothing else.
- `arch-differentiate-satellite-anatomy/process.md:20`: `persona.id` -> `persona_id` (one line).
- `run-fixture-network.ts`: child catch prints the fail row (step id + message) to stderr before
  `exit(1)`; gate `writes` corrected to the real hook-state path. No other behavior change.
- No other files. In particular: no producer logic changes, no schema changes, no weaver changes, no
  dead-code removal, no evidence-shape renames.

## 5. Do-not, reasons and exceptions

- Do not invent contract rules beyond criterion 1 (e.g. judgment-to-link cardinality, id consistency
  across sections). Reason: the design fixes the shape, not those relations; over-constraining invents
  criteria. Exception: none.
- Do not change draws, hashes, or report format. Reason: green behavior stays identical; only checking,
  imports, and failure print change. Exception: none.
- Do not touch the weaver, schemas, or unrelated Nits (dead code, `route` label, trap restore, dist
  cosmetics). Reason: out of this repair's scope; recorded as Nits. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: the plan is
  the contract. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: no invented rules, green behavior identical, Nits stay Nits, the plan is the contract,
code-only branch, no credentials. Exceptions: a revised brief from B for scope/interface conflicts;
nothing else has an exception.

## 6. Ordered steps

1. Strengthen `contract-test.ts` per criteria 1-2 (extend types, checks, reverse loops).
2. Move the const arrays + type imports per criterion 3 (vocabulary, both scripts, persona test, enum
   check pointer after reading the extractor).
3. Apply the doc line, stderr print, and writes-path corrections per criterion 4.
4. Temp proofs in `/tmp/`: tamper copies (delete `links` / `anchor_judgments` / `session_id` /
   `_schema_version`; add extra manifest entry + extra md file; break one placed-url cross-check) each
   failing with the expected code naming the target; clean copies passing; temp-patch one executor to
   throw, run the CLI, observe the step named on console, revert; byte-compare one persona + one sitemap
   against pre-change outputs for equivalent inputs; delete all temp files.
5. Run: full runner, three phase modules directly, enum check, persona/sitemap/audit/weaver tests, and
   the section 7 changed-test command (criterion 5).

Advisory size: about 8 files, under 24 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: the `/tmp/` tamper proofs, `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`,
direct `bun` runs of the three phase modules, `bun run test:satellite-vocabulary-enums`,
`bun test ./...` (note `./` prefix) for the persona test file, `test:audit-satellite-network`, the
sitemap acceptance script, the weaver contract test, and strict `tsc --noEmit` on the touched scripts.
Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted proof for every new check tripping and the green runs. Name any
recorded-data inconsistency found by the new cross-checks (fix data only if the design contract requires
it; otherwise mismatch back).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

# Brief 1: foreign-host and placeholder-value checks in extract-schema-values.ts

## 1. Goal

Implement plan decisions D1–D6 for unit U1 of leaf schema-host-placeholder-flags: `data/schema-value-rules.yaml` gains the `foreign_host` and `placeholder_value` rule families, and `scripts/extract-schema-values.ts` gains the two checks feeding `flags[]`, so the committed red tests turn green with every pre-existing test unchanged.

## 2. Acceptance criteria

1. `data/schema-value-rules.yaml` carries `foreign_host.site_types` with exactly these 16 types: `WebSite`, `WebPage`, `AboutPage`, `CheckoutPage`, `CollectionPage`, `ContactPage`, `FAQPage`, `ItemPage`, `MedicalWebPage`, `ProfilePage`, `QAPage`, `RealEstateListing`, `SearchResultsPage`, `MediaGallery`, `ImageGallery`, `VideoGallery`; and a `placeholder_value` key that is the rule family's documented home with no machine parameters (a comment carrying the rule text; the value may be empty or a prose string in the file's existing `incomplete_entity` prose-row style). The stale header comment "Draft rule data for schema-value-flags. The leaf copies this file verbatim…" is replaced since the file is no longer a verbatim copy.
2. `extract-schema-values.ts` computes a host key as `new URL(value).host` lowercased, one leading `www.` stripped, one trailing dot stripped, exactly the normalization ingest applies to `manifest.site`; only values matching `^https?://` and parsing as URLs are compared. The site's key is parsed once from `manifest.site` in `applyFlags`.
3. At entities typed in the union of `business_types.local_business`, `business_types.organization` and `foreign_host.site_types` — top-level or nested — the string scalars of `identifier` and `url` are checked: the top-level entity's lifted `.identifier` field, and nested entities' `properties.identifier` / `properties.url`. At any `ListItem` entity regardless of types, `item` as a string is checked directly; `item` as a nested node is checked through its `properties.identifier` and `properties.url`. A checked value whose normalized host differs from the site's is one foreign-host occurrence.
4. Occurrences group one `foreign-host` flag per normalized host: `pages` sorted distinct, evidence `{ host, examples: [{page, path, value}] (first 5), count, review }` with a review-needed sentence in the existing flags' wording style.
5. Every scalar string in every entity's properties is checked against `/^\[[^\s\[\]]+\]$/` (whole value, no trimming). One `placeholder-value` flag per exact token text: `pages` sorted distinct, evidence `{ token, examples, count, review }` in the same shape.
6. `Flag`'s rule union gains `"foreign-host" | "placeholder-value"`; `RuleFile` gains `foreign_host?: { site_types: string[] }` and `placeholder_value?: unknown`.
7. All six new extract cases pass and every pre-existing test passes unchanged: `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` exits 0.
8. The chain case passes: `bun test --isolate --timeout=45000 --test-name-pattern "extract then ingest" ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` exits 0.
9. `bun run test:schema-required` exits 0 unchanged (38/38 fixtures).

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `applyFlags`, `buildNested`/`buildPage` identifier lifting, `scalarStrings`, the `Flag` union and `RuleFile` interface.
- `.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` — the committed red cases (`foreign-host and placeholder-value flags` describe, the invariant case) are the contract; read them exactly.
- `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` — prose-comment style; the sha256 pin is gone, the invariant in the test file is the contract.
- `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` — the `host` normalization line at the bottom (pattern to copy for D2's host key).
- `integrations/tests/fixtures/seo-spider/sd-controlled/contains_structured_data_detailed_report.csv` — how `identifier` rows and nested subjects look in the real export.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns exactly two paths: `.claude/skills/test-audit-technical-seo/data/schema-value-rules.yaml` and `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts`. No other file may change: ingest needs no change (its `schema-values` emitter maps `flags[]` verbatim); the tests are committed and locked.

- Chunks that must land first: none. Consumes no other unit's output. No shared test resource.
- Worktree created at commit `d521784a0607a27c21dba22b3895f573d51380c1` (the leaf branch HEAD at wave start, which already carries the committed red tests).
- Interfaces (extensions, no signature changes):
  ```ts
  interface Flag { rule: "self-rating" | "hours-conflict" | "incomplete-entity" | "ambiguous-main-entity" | "foreign-host" | "placeholder-value"; pages: string[]; evidence: Record<string, unknown>; }
  // RuleFile gains: foreign_host?: { site_types: string[] }; placeholder_value?: unknown;
  ```
- Keep the implementation minimal: one `hostKey` helper, one walk collecting both occurrence kinds, grouping in `applyFlags` — the structure proven green in planning's scratch, reimplemented cleanly.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test: the planned tests are the contract. A test that stays red once the code is correct is a mismatch returned to A with evidence, never a test fix. Exception: none.
- Do not edit `ingest-spider-findings.ts` or any doc: ingest already maps flags verbatim; scope is the two owned paths. Exception: none.
- Do not add eTLD+1 comparison, a waiver file, trimming of placeholder values, or any configurability: the design rejects them and D5 fixes the whole-value regex exactly. Exception: none.
- Do not mutate the `sd-controlled` replay fixture or any recording: committed recordings stay as recorded per the brief. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft d521784a0607a27c21dba22b3895f573d51380c1` and make the unit's returned commit once, so A's cherry-pick carries all the work in one commit. Exception: none.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop — run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers a seat's command, and you read only this brief, so this rule reaches you only here; there is no exception.
- Restated: test edits are forbidden because tests are the locked contract — red tests mean wrong code or a mismatch report. Scope holds to the two owned paths because ingest is verbatim passthrough. The stash ban protects parallel workers. Commands run unattended because no human is present.

## 6. Ordered steps

1. In your worktree, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first (the configured setup; the tests need `js-yaml`).
2. Read the committed red test cases exactly — they are the precise contract (pages arrays, evidence keys, token/host values).
3. Edit `data/schema-value-rules.yaml`: replace the header comment, add `foreign_host.site_types` (16 types) with the explanatory comment, add the `placeholder_value` family. Run the invariant case plus the two FH negative cases red-green as you go.
4. Edit `scripts/extract-schema-values.ts`: the `hostKey` helper, the entity-tree walk (top-level `.identifier` and nested `properties.identifier`/`url` at site-owned types; `ListItem.item` in all three forms; recursion into nested entity objects inside arrays), grouping and flag assembly in `applyFlags` after the existing flags, the `Flag`/`RuleFile` type extensions.
5. Run the full schema-values test file until green; run the chain case; run `bun run test:schema-required`. If any planned test stays red with correct code, stop and return a mismatch.
6. Commit once with message `feat(schema-host-placeholder-flags): foreign-host and placeholder-value checks in extract-schema-values` covering both files. If you needed WIP commits, squash per section 5 before returning.

Advisory size: 2 files, under 30 turns. Clearly beyond: mismatch with evidence.

## 7. Commands

Run only these, each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts`
- `bun test --isolate --timeout=45000 --test-name-pattern "extract then ingest" ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`
- `bun run test:schema-required`

A runs criterion proofs and `checks` separately; never run `akrogon verify`.

## 8. Done-when, evidence and report

Done when: both files committed in one commit on top of `d521784a06` in your worktree, all three section-7 commands exit 0, and your report cites each command's `check <label>: <exit> <path>` line. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>`; read a cited log back with `akrogon log <path>`; paste at most a short excerpt. A commit changing a test file needs a `Test-Change:` trailer, but you change no test file, so no trailer is needed.

Report with `hc send` to your parent terminal:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <full commit id>

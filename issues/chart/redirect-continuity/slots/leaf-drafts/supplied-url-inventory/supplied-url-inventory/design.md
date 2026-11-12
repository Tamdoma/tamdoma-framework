# Design: supplied-url-inventory

## Binding decisions, verbatim

From issues/chart/redirect-continuity/forks/url-sources.md, "## Taken" (A's picks under full autopilot, 2026-11-12):

- 1: 1a. Plain text lines via repeatable `--url-list <label>=<path>`; each source in the inventory records its label, file path, sha256 and kept, collapsed and refused counts. Decided by 3a (fewest parts) and 2a (smallest version). Rejected 1b: duplicates provenance the inventory records itself. Rejected 1c: a parser per tool.
- 2: 2a. Sources named per run, at least one, non-empty result; the crawl path and its unreachable-origin failure are unchanged; `--origin` names the old origin when no crawl runs. Decided by 7a (no silent fallback). Rejected 2b.
- 3: 3a. Decided by P1 and 3a. Rejected 3b: blocks archive lists for a case the platform handles. The crawl path keeps its own query-collision error (unchanged behavior). Standing dissent: B R3.
- 4: 4a. Decided by 3a (one entry point, no new part). Rejected 4b: a field nothing reads. Standing dissent: C would also seed decisions from the prior map.
- Binding avoidance mechanisms: the non-empty rule; off-origin rows stop the run naming them; collapsed originals listed in the summary.
- Deferred, named: script-side Wayback or Search Console fetching; per-export parsers; alias hosts other than the www/apex twin.

The options those answers chose, from the same fork's Question:

- 1a: a plain text file, one URL or path per line, passed as `--url-list <label>=<path>` and repeatable; the agent cuts any export down to lines. Archive noise (spam, 404 captures, assets) is cut by the agent when reducing the export and by `excluded` rows with reasons, not by a word list.
- 2a: the run names its sources: a crawl, one or more lists, or both, at least one, and the result must not be empty. A crawl runs only when asked and still fails on an unreachable origin. A list is never a fallback for a failed crawl.
- 3a: fold `http`/`https` and the www/apex twin into the one origin; any other host stops the run and names the rows; query variants collapse to the path and the summary lists each collapsed original; case and encoding stay as given; entries list their source labels and drop the unread crawl fields. A page identified only by query (`/?p=123`) is visible in the listed originals for the agent to map.
- 4a: when an approved map already exists at the project's path, its rule-emitting sources enter the inventory as source `prior-map`; the persisting decisions file carries their targets and reasons.

From issues/chart/redirect-continuity/forks/retention-recrawl.md, "## Taken": 1: 1a (no keep-until date; the prior map entering the next inventory keeps redirects, so dropping one needs an `excluded` row with a reason). Rejected 1b: a launch record nothing enforces. Standing dissent: B R9. Home: the prior-map source is this leaf.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 2a (smallest useful size, deferrals named), 3a (one shared part, fewer parts), 4a (fix the producer; no new block), 7a (no silent fallback). N6: client data in fixtures stays anonymized (A's default while the row is pending); fixtures use `example.com` paths.

Exclusions, each owned elsewhere: required reasons and the fan-in view (leaf reasoned-map, issue reasoned-map, #599); exact final URLs, slash handling in propose, emit and verify (leaf exact-final-urls, issue deployed-redirects, #601); the live check after go-live and the recrawl step (leaf deployed-redirect-check, #601). This leaf changes no map schema and no disposition rule.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: no model or outside call; every criterion is proven by the script and its existing consumers on synthetic files at the real CLI boundary, in the existing `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` suite that `bun run test:redirect-continuity` runs (repo test runner, not new machinery). Criterion 5 is the regression guard for the crawl path: the existing recorded-crawl fixture cases stay and compare entry sources, not the dropped fields. Criterion 7 is the chain proof: the new inventory shape is consumed by the real `propose-map.ts`, `review-and-freeze.ts`, `emit-map.ts` and `verify-redirect-continuity.ts`. Criterion 8 uses the existing handoff-validation tests in `.claude/hooks/tests/validate-handoff-schema.test.ts` (the write-destination steps already dispatch `inventory-only`). Each new behavior shows one deliberate break (for example removing the www fold turns criterion 2 red). No client names or domains in fixtures.

## Leaf architecture

Owned surfaces:
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts`: argument parsing (today a `Map` that cannot hold a repeated key), source resolution, list reading, prior-map reading, merge of entries across sources, the summary line.
- `.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json`: the new top-level `sources` array and the entry shape `{ source, found_in: [label] }`.
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md`, and in `.claude/skills/test-audit-technical-seo/SKILL.md` the `prep/redirect-inventory` row and a new input variant for `scope: redirect-inventory` with every key optional (the `scope: crawl` variant that requires `target_url` stays for the crawl routes). (A,D)
- `.claude/extensions/redirect-continuity/extension.yaml` (inventory phase inputs; `approved_redirect_map_path` uses the same project path the review phase writes) and the inventory paragraph of `extension.md`.
- Type and message updates where the inventory shape is read: `ExistingUrlInventory`/`InventoryEntry` in `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts`; the `Inventory` interface and the "crawled" wording of the unclassified and parity errors and of `coverage_basis.surface` in `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` and the handoff-validation cases named above.

Literal interfaces:
- CLI: `bun build-redirect-inventory.ts --output <path> [--target-url <url> [--run-id <id>] [--profile <name>] [--crawl-root <dir>]] [--url-list <label>=<path>]... [--origin <origin>] [--prior-map <path>]`. Labels match `[a-z0-9-]+`, split at the first `=`, unique per run; `crawl` and `prior-map` are reserved. `--origin` is normalized with `URL.origin` and refused with a path or query. (A,C)
- List row reading: an absolute URL is split into host and the pathname exactly as written (no `new URL()` re-encoding of the path); the host is compared after lowercasing; the www/apex twin is the origin host with a leading `www.` added or removed. Repeated slashes collapse with the rule `redirect-contract.ts` `normalizeRedirectPath` applies, because `buildProposedMap` normalizes every source and `assertUniqueSources` would otherwise throw at proposal. (A,C,D)
- Inventory: `{ version, origin, sources: [{ kind: "crawl" | "list" | "prior-map", label, path, sha256?, run_id?, crawl_end?, kept, collapsed, refused }], entries: [{ source, found_in: [label] }] }`, entries sorted by source; `sha256` for list and prior-map files only; the crawl's `path` is its bound run folder with `run_id` and `crawl_end`. (A,C) `refused` counts `#!` rows (lists and crawl) and, for the crawl, its existing status and media-type exclusions.
- Summary line on stdout: today's crawl summary fields plus, per list, its collapsed originals grouped by entry and its `#!` rows.

States this change alters and their consumers:
- Entry fields `original_url`, `normalized_path`, `status`, `final_status`, `final_canonical_url` and top-level `crawl_timestamp` disappear. Consumers checked at ee56902b25: `propose-map.ts` `buildProposedMap` reads `origin` and `entries[].source` after schema validation; `verify-redirect-continuity.ts` `verifyRedirectContinuity` reads `origin` and `entries[].source` (its interface names the other fields as types only); no other script, schema or EmDash file reads them (grep over `.claude` and `integrations`). Open for the plan: the schema `version` value the repo's schema-version check (`test:schema-version-bumps`, in `framework:verify:cheap`) expects for this change.
- Phase inputs on a first run: `url_lists_root` may hold no folder and `approved_redirect_map_path` no file. The subroutine declares both optional and the phase agent checks existence before building the command (one `--url-list` per `<label>.txt`, `--prior-map` only when the file exists). Open for the plan: the `path_class` (or omission by the orchestrator) under which the handoff resolver accepts an optional read path that does not exist yet, using the write-destination cases in `validate-handoff-schema.test.ts` that fixed the #105 class. (A,B,C,D)
- `target_url` stops being required by `prep/redirect-inventory`. Consumers: the handoff resolver's required-input check over subroutine front matter, `pretool-skill.test.ts` and `validate-handoff-schema.test.ts` (both dispatch `inventory-only` with `target_url`, which stays valid). The script, not the front matter, enforces "at least one source" and "`--origin` without a crawl".
- The prior map enters the inventory, so `verify-redirect-continuity.ts` `validateMapInventoryParity` accepts a later map that keeps earlier rows. The decisions YAML at `mapping_decisions_authoring_path` already persists between runs and carries their targets and reasons; this leaf adds no decision seeding (C's dissent recorded).
- Crawl path: `projectInventory`, `coalesceRows` and the crawl's off-origin check (`assertKeptAddress`) stay as they are; list rows go through their own fold and collapse before the merge, so a crawl query collision still fails while a list's query variants collapse.

Held disagreement: B (LR1) would rename the coverage report's `classified_200_count` and `excluded_200`, since supplied paths have no observed status. A keeps the field names: the values still count classified and excluded inventory paths, and a rename adds a report schema change and consumer edits with no change in behavior; the `coverage_basis.surface` text is corrected here.

The rerun chain (criterion 7) relies on the decisions file at `mapping_decisions_authoring_path` being kept and extended by the proposing agent; the sentence instructing that is owned by leaf reasoned-map (`propose-map.md`), and the persisted file already survives runs. (C)

Dependencies: none. Shared files with leaf reasoned-map (`extension.md`, `redirect-contract.ts`) and leaf exact-final-urls (`verify-redirect-continuity.ts`, the fixture suite) are overlaps, not prerequisites.

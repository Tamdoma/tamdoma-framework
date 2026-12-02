# Brief 3 (check.fix round 1): foreign-host walk repairs in extract-schema-values.ts

## 1. Goal

Repair the four review round-1 Fixes handed to A (review A F1, A F2, review B F1, B F2) in `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts`, implementing the corrected plan decisions D1/D3 recorded under `## Implementation notes` in the leaf plan. The four reproduction tests are committed red on your base commit; your code turns exactly them green with every pre-existing test unchanged.

## 2. Acceptance criteria

1. **B F1 — case-insensitive scheme gate.** `hostKey` accepts `^https?://` case-insensitively (RFC 3986 §3.1): `HTTP://`, `HTTPS://`, `Http://` all parse; non-http(s) values in any casing (`MAILTO:`, `ftp:`, bare strings, relative values) still return null. This applies to both the site key parsed once from `manifest.site` and schema values.
2. **A F1 — repeated item values.** When a BreadcrumbList `ListItem` carries repeated `item` triples (an array in the rebuild), every entry is checked: string entries directly, nested-node entries through their identifier/url.
3. **B F2 — breadcrumb-only item positions.** The `item`-positions check applies only at a `ListItem` nested inside a `BreadcrumbList` entity. A `ListItem` inside any other entity (e.g. `ItemList` carousels) or a top-level `ListItem` gets no item-positions check. The independent generic checks on the item node itself are unaffected: an item node carrying a site-owned type (business types or `foreign_host.site_types`) still flags through the generic typed walk wherever it sits.
4. **A F2 — count each value once.** A nested `item` node's identifier/url is counted through exactly one rule: when the node carries a site-owned type, the generic typed walk owns the check and the item-positions rule skips that node entirely; when the node is untyped, the item-positions rule owns it. No occurrence appears twice in one flag's examples or count.
5. All four reproduction tests pass and every pre-existing test passes unchanged: `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` exits 0 (27 tests).
6. The chain case still passes: `bun test --isolate --timeout=45000 --test-name-pattern "extract then ingest" ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` exits 0.
7. `bun run test:schema-required` exits 0 unchanged (38/38).

## 3. Read-first list

- `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts` — `hostKey`, `walkValue`/`walkEntity` in `applyFlags` (the only code you change).
- `.claude/skills/test-audit-technical-seo/test/schema-values.test.ts` — the four committed red cases (`checks every repeated item value`, `counts a typed nested item node once`, `compares case-insensitive`, `checks item positions only inside BreadcrumbList`) are the exact contract; read them before designing the walk.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owns exactly one path: `.claude/skills/test-audit-technical-seo/scripts/extract-schema-values.ts`. No other file may change.

- Chunks that must land first: none. Consumes no other unit's output. No shared test resource.
- Worktree created at commit `280382ebeb4010237029f2a073073cc98030e71a` (carries the committed red reproduction tests).
- The walk needs one new piece of context: whether the containing entity is a `BreadcrumbList`. The natural shape is threading the containing entity's types into the recursion (top-level entities have no breadcrumb container). The typed/untyped split for item nodes: the item-positions rule checks a nested node only when none of its types is in the site-owned set.
- One file, one commit: `fix(schema-host-placeholder-flags): foreign-host walk checks repeated breadcrumb items once, case-insensitive schemes, breadcrumb-only item positions` or similar accurate wording.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test: the reproduction tests are the locked contract. A test that stays red once the code is correct is a mismatch returned to A with evidence, never a test fix. Exception: none.
- Do not edit the rule file, ingest, or any doc: scope is the walk only. Exception: none.
- Do not weaken the existing checks: the FH1–FH5 and placeholder cases must pass unchanged — the untyped nested breadcrumb item in the FH1 fixture (`item` node with foreign identifier/url, untyped) must still produce `itemListElement.item.url` evidence. Exception: none.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 280382ebeb4010237029f2a073073cc98030e71a` and make the unit's returned commit once, so A's cherry-pick carries all the work in one commit. Exception: none.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop — run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. No human answers a seat's command, and you read only this brief, so this rule reaches you only here; there is no exception.
- Restated: test edits are forbidden because the reproduction tests are the contract — red tests mean wrong code or a mismatch report. Scope holds to the one script because the defect is localized in the walk. The stash ban protects parallel work. Commands run unattended because no human is present.

## 6. Ordered steps

1. Run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in your worktree.
2. Read the four reproduction cases exactly.
3. Repair `hostKey` (case-insensitive scheme), then restructure the entity walk: thread containing-entity types through the recursion; the `item`-positions rule fires only when the container is a `BreadcrumbList`; array-valued `item` flattens and checks every entry; a nested item node carrying a site-owned type is skipped by the item-positions rule (the generic typed walk owns it).
4. Run the full schema-values test file until 27/27 green; run the chain case and `bun run test:schema-required`.
5. Commit once. If you needed WIP commits, squash per section 5 before returning.

Advisory size: 1 file, under 20 turns. Clearly beyond: mismatch with evidence.

## 7. Commands

Run only these, each through `akrogon run-check --name <label> -- <cmd>`:

- `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/schema-values.test.ts`
- `bun test --isolate --timeout=45000 --test-name-pattern "extract then ingest" ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`
- `bun run test:schema-required`

A runs criterion proofs and `checks` separately; never run `akrogon verify`.

## 8. Done-when, evidence and report

Done when: the repair is committed in one commit on top of `280382ebeb` in your worktree, all three section-7 commands exit 0, and your report cites each command's `check <label>: <exit> <path>` line. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>`; read a cited log back with `akrogon log <path>`; paste at most a short excerpt. You change no test file, so no `Test-Change:` trailer is needed.

Report with `hc send` to your parent terminal:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <full commit id>

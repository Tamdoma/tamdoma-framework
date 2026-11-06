# Implementation report: price-cell-evidence

Base: `78ee9bb65c8c1b6e15e9e958319a9c4dc78fa071` (AKROGON_BASE, == `origin/main` at refresh; no rebase needed). Head: `ea5adfcdcabf3480f3698980b3811dafeeb104a3`.

Run mode: serial-solo (plan's single wave holds one unit); A implemented, no workers, no grants, no credentials.

## Changed files

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `PRICE_CELL` now requires a digit run directly beside `$`/`€`/`£` (one space allowed) or a standalone `EUR|USD|GBP|AUD|CAD|NZD|CHF|HRK` token beside a digit run; `deriveRelations` searches `cells.slice(1)` so the first cell is never the price cell. Plans D1, D2.
- `.claude/hooks/tests/composition-spine.test.ts` — five proof cases in the stage-5 describe: unpriced spec table; code/symbol-adjacent parts; crossed code-priced bindings; unpriced `.price` ref unshared; unpriced `.price` ref shared. Committed before product code.

No doc changes — no doc describes the priced-row rule (plan D5, verified by grep).

## Commits

- `6fcae04c51` test: five price-evidence cases.
- `f6a17cc822` fix: PRICE_CELL currency evidence + `cells.slice(1)`.
- `ea5adfcdca` empty trailer commit carrying the `Test-Change:` citation (the first commit's trailer missed the final trailer block).

## Done-criteria proof

All five criterion tests run at head `ea5adfcdca`, `check price-cell-cases-final: 0 .../check-price-cell-cases-final-1793873380465-2997014.log`:

1. `unpriced spec-table rows produce no price parts or price findings` — `20,5 cm`, `1.4116`, `B5S`, `80 mm EUR certified` (code separated by words), `| $50 |` label cell emit zero `table-row-part` units, zero `price-of` relations, zero findings through `buildInventory`+`checkBinding`, the inventory Gates 12/13 and `check-extracted-entries.js` share. Extracted-entry path holds no second detector (check-extracted-entries.js:338-415 consumes only inventory parts).
2. `currency-code and symbol-adjacent rows yield service and price parts` + `crossed bindings over code-priced rows fail broken-relation` — `50 EUR`, `75 USD`, `$100` rows split correctly; crossed binding emits `broken-relation` on both `.price` parts. Existing `$`-price cases at :600-716 unchanged.
3. Covered by criterion 1's case: `B5S` and `1.4116` in label position (plus a single-column `| B5S |` row) produce no self-pair.
4. `a price ref on an unpriced row fails unresolved-ref` (unshared) and `... n1-unresolved when the source is shared` (sibling object through `options.siblings`, asserting `n1-unresolved`, no `unresolved-ref` for that ref, and `unbound-unit` on the row proving the ref dangles). No resolver code changed — existing `resolveRefTargets`/`checkBinding` behavior pinned (design pitfall C is the correct failure).

Regression: `check composition-spine-final: 0 .../check-composition-spine-final-1793873383091-2998888.log` — 104 tests, 0 fail on committed head.

Red evidence (from plan.synthesis, recorded in `plan.md`): `check price-cell-cases: 1 .../check-price-cell-cases-1793873298447-2987661.log` (natural red on base); `check price-cell-deliberate-break: 1 .../check-price-cell-deliberate-break-1793873304283-2987931.log` (code-branch break); `check price-cell-cases-green: 0` and `check composition-spine-full: 0` logs cited in plan.md.

## Checks

- `akrogon verify` on `ea5adfcdca` in the leaf worktree: **green** (printed `verify leaf ea5adfcdcabf3480f3698980b3811dafeeb104a3: green`). Covers `cheap` (bun install + own-modules guard + framework:verify:cheap) plus the full `checks` set.
- Wall time: verify ~10 minutes (minutes-sized, recorded); the bun-test runs are seconds.

## check.fix — merge attempt 15a513c6-015a-4730-b948-ddc5af1dd29e

Rejected run: `bun run framework:verify`, receipt `0ee2b1de-0a46-423d-b572-0ac4b92730e3`, exit 1. Failing output: `test:cf-workers-deploy` `capture enforces its settle bound while a load handler blocks page tasks` at deploy-core.test.ts:10275, `Expected: < 1800`, `Received: 2124` (log `check-verify-1793874724915-3705727.log`). Rejected base `e429308afb88cc067e2d299964a9519a8dd02725`, head `cd875f166cbd274fc185dee3eff7d22172767fbf`.

Refresh: none needed; worktree already at the rebased head `cd875f166cbd274fc185dee3eff7d22172767fbf` on current `origin/main` `e429308afb88cc067e2d299964a9519a8dd02725`.

Reproducing command (narrowest, per review-B.md handoff):

```sh
bun test --isolate --timeout=30000 -t 'capture enforces its settle bound while a load handler blocks page tasks' ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

Result on the rejected head, unchanged code: `check merge-red-repro: 0 .../check-merge-red-repro-1793874831021-3981148.log` — green, test passed in 637.63ms, well under the 1800 bound. The rejected run's 2124ms reflects host load during the 149.60s whole-suite run, not a product defect; base known-red evidence (same test at 548.16ms, green base receipt `bf439328-f5dc-462a-adbc-3ce7a4491cd6`) supports that reading. Narrow rerun green => no repair, no proof-command correction.

Done-criteria proofs unchanged by this pass (no code or test touched); earlier green runs stand.

Post-repair verify: `akrogon verify` on `cd875f166cbd274fc185dee3eff7d22172767fbf` in the leaf worktree: green — `verify leaf cd875f166cbd274fc185dee3eff7d22172767fbf: green`. Wall time ~10 minutes.

No new commits this pass (nothing changed; the leaf branch is the three commits listed above, rebased).

## Known limitations

- Accepted locked cost (design 2a): a price table written as bare numbers with currency only in its header is checked as plain rows and loses the crossed-price check.
- Shared file `candidate-binding.js`: this leaf owns only `PRICE_CELL`/`deriveRelations`; heading-only-ref owns `checkBinding`'s ref resolution. No conflict at refresh (sibling leaves unmerged at base).
- No unverified criteria; no live or paid stage; no fixture corrections outstanding.

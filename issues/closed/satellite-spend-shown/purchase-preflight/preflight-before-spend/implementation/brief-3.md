# Brief 3 — check.fix repair: preserve the in-flight halt through index rebuild

Worktree: `/home/ivan/.akrogon/worktrees/framework/preflight-before-spend-u1` (detached at `45360ea7f1`).
Owned path: `.claude/skills/dev-cf-domain-purchase/scripts/purchase-domains.ts` only. One unit.

## 1. Goal

review-B F1: when the `try` body in `runPurchase` is already throwing (e.g. the preflight's `PURCHASE_LOG_INVALID` with `site_outcomes` filled), the `finally` block's `rebuildPurchaseIndex(networkRoot, …)` can throw a second halt for the same malformed log and replaces the original error — the managed CLI then writes `site_outcomes: []`. Preserve the in-flight halt (and its outcomes) through cleanup.

## 2. Acceptance criteria

- Planned reproduction test PB5 (already committed, currently red) passes: managed CLI exits 1, body `site_outcomes` = every work-set site `not_run`, `summary` contains `PURCHASE_LOG_INVALID`, no leftover `purchase-domains.lock`.
- A `rebuildPurchaseIndex` failure with NO in-flight error still throws (existing behavior: the last lines of `runPurchase` for the clean-run path, and PB-family tests stay green — `C4`/'hand-edited' and F8 cases cover index/sum reads).
- All 53 tests in `purchase-domains.test.ts` pass; `run-fixtures.ts` green; `skills:typecheck` clean.
- You write and edit no test.

## 3. Read-first list

- `scripts/purchase-domains.ts` — `runPurchase`: `acquirePurchaseLock(lockPath, now)` → `try { preflight block; for (const site of workSet) {…} } finally { releasePurchaseLock(lockPath); rebuildPurchaseIndex(networkRoot, ledger.network_id, ledgerSiteIds, indexPath); }` (~lines 349-555). The preflight block's catch fills `siteOutcomes` + `error.site_outcomes`.
- `libraries/domain-purchase-core.ts` — `rebuildPurchaseIndex`, `readLivePurchaseLog` (throws `PURCHASE_LOG_INVALID`), `DomainPurchaseHalt`.
- `ponytail.md` in this skill folder — smallest correct change.

## 4. Change list

In `runPurchase`, restructure so a failure inside `finally` cannot mask an in-flight error:

```ts
let thrown: unknown;
acquirePurchaseLock(lockPath, now);
try {
  // … existing preflight block and site loop, unchanged …
} catch (error) {
  thrown = error;
  throw error;
} finally {
  releasePurchaseLock(lockPath);
  // D16: rebuild from the live logs; an in-flight halt keeps its own
  // outcomes — a rebuild failure here names the same bad file on rerun.
  if (thrown === undefined) {
    rebuildPurchaseIndex(networkRoot, ledger.network_id, ledgerSiteIds, indexPath);
  } else {
    try {
      rebuildPurchaseIndex(networkRoot, ledger.network_id, ledgerSiteIds, indexPath);
    } catch { /* in-flight error wins */ }
  }
}
```

Simpler equivalent forms are fine (e.g. catch the rebuild error and rethrow only when `thrown === undefined`). Keep the D16 comment semantics: the index still rebuilds on every run that reaches the end normally, and on the failure path the same file error resurfaces on the next run. One short comment is enough; match file comment style.

Rationale: on a thrown path the rebuild error is a duplicate diagnostic naming the same malformed file (PB5), while on a clean run an index failure must still surface (unchanged behavior).

## 5. Do-not, reasons and exceptions

- Do not edit `test/purchase-domains.test.ts` or any test — PB5 is already committed; a test staying red after correct code is a mismatch returned to A.
- Do not swallow the rebuild error when no in-flight error exists — that changes the corrupt-log contract (PURCHASE_LOG_INVALID must still surface on clean runs).
- Do not change `releasePurchaseLock` order — the lock releases first, as today.
- Do not run `git stash` — shared stash; WIP commit + `git reset --soft 45360ea7f1` instead.
- Do not run the full suite or `akrogon verify` — only section-7 commands.
- If PB5 stays red with correct code, return a mismatch with evidence — never force it.

## 6. Ordered steps

1. Apply the restructure in `runPurchase` (~10 lines).
2. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` absent.
3. Run section-7 commands; PB5 green, all other tests green.
4. One commit `fix(preflight-before-spend): preserve the in-flight halt and site outcomes through the index rebuild` — no test file touched, no Test-Change trailer needed.

Advisory: 1 file, under 15 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>`; cite `check <label>: <exit> <path>` lines.

- `bun test --isolate ./.claude/skills/dev-cf-domain-purchase/test/purchase-domains.test.ts`
- `bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`
- `bun run skills:typecheck`

## 8. Done-when, evidence and report

PB5 + all purchase tests green, run-fixtures green, typecheck clean, one commit, report below filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

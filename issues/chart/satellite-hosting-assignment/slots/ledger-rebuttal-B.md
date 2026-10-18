# Slot B: ledger rebuttal

## R1. Rows replace the network record only with an atomic whole-network guard

Items 8 and 12 (`ledger-merged.md:13,19`) omit a case: two callers both read no rows for network N. One submits sites `[s1]`, the other `[s2]`. Sequential batches can both commit because neither `(network_key, site_id)` nor `(network_key, account_id)` conflicts when they choose different accounts. N now contains the union of two incompatible requests. Comparing rows before the write does not prevent this. I reproduced these accepted inserts in an in-memory SQLite database using item 12's constraints.

**Exact fix:** Keep two tables and drop my stored manifest, but make the first assignment insert in each fresh-network batch fail if *any* row already exists for that network, including released and legacy rows. Its required account value can use:

```sql
CASE WHEN EXISTS (
  SELECT 1 FROM assignments WHERE network_key = ?
) THEN NULL ELSE <pinned account or SQL-selected candidate> END
```

Apply that guard only to the first insert, then insert the remaining sites in the same atomic batch. This uses item 5's existing failure mechanism. SQLite documents [EXISTS and scalar subqueries](https://www.sqlite.org/lang_expr.html#subquery_expressions) and [NOT NULL constraints](https://www.sqlite.org/lang_createtable.html#not_null_constraints). Keep the live REST rollback proof in item 18. A local constraint probe does not establish REST batch rollback.

On a retry or a competing commit, read the complete stored mapping and compare the exact site set, explicit pins resolved to full account IDs, and release state. Return the existing allocation only when compatible and unreleased. Never overwrite a changed pin or resurrect released rows. This also handles transport replay after a successful write whose response was lost: `requestCf` retries 5xx responses (`.claude/skills/_shared/libraries/cf-transport/index.ts:103-108`). Add the disjoint-site-set race and changed-pin retry to the existing P2 proof. No third table is required for this fix.

## R2. The partial index needs a constrained legacy import path

Items 12 and 15 (`ledger-merged.md:19,22`) permit importing any existing network as `legacy = 1`. A newly allocated network also becomes an existing network after init. An upsert that changes its rows from 0 to 1 would silently remove uniqueness protection. Even without an update, `(N,s1,A,0)` and `(N,s2,A,1)` can coexist. So can a row with `legacy = 2` under the proposed `INTEGER NOT NULL` declaration. I reproduced both cases locally. This is expected behavior: a [partial unique index](https://www.sqlite.org/partialindex.html#unique_partial_indexes) protects only rows matching its predicate.

**Exact fix:** Keep the partial index, add `CHECK (legacy IN (0,1))`, and use literal 0 in fresh assignment. Treat legacy import as a separate operation with existing frozen config/ledger evidence. If the network already has fresh rows, import may verify identical bindings but must not append legacy rows or change flags. A legacy import may fill missing legacy bindings only after checking inside its write batch that no fresh rows exist. Creation of a previously unrecorded legacy network must use R1's whole-network guard too. Never upsert an existing assignment's account ID, legacy flag or release state. Conflicting evidence halts.

Also make `accounts.account_id`, `assignments.network_key` and `assignments.site_id` explicitly `NOT NULL`. Ordinary SQLite text/composite primary keys do not imply that constraint. Item 12 as written accepted two `(NULL,same_site,same_account,0)` rows in my probe. [SQLite primary-key documentation](https://www.sqlite.org/lang_createtable.html#the_primary_key) explains this exception. These are small schema and write-contract corrections, not a reason to restore the `networks` table. Extend P4 with fresh-network reimport, mixed-mode import and invalid/null-key rejection.

## R3. Reporting unresolved legacy sites does not make their usage count complete

Item 15 reports unlabelled legacy sites but omits them from assignments (`ledger-merged.md:22`). Item 6 then ranks accounts using only imported external counts and recorded assignments (`ledger-merged.md:11`). An account serving unresolved legacy work can therefore appear least-used. The old picker can still allocate an unlabelled site from its pool (`.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:51-61`), and preserving that behavior is required (`issues/open/satellite-hosting-assignment/frozen-assignment/frozen-assignment/brief.md:7,17`).

**Exact fix:** Do not let a partial backfill imply complete team coverage. For this two-table design, disable the affected legacy pool accounts for fresh allocation in the same import operation, using the existing `accounts.enabled` field. Report the unresolved sites and affected accounts. Keep those accounts disabled on ordinary account reimport until the operator supplies resolved bindings and explicitly re-enables them. Existing frozen networks continue unchanged. This avoids inventing assignments, adding placeholder rows or another table, while making the unknown usage visible and preventing it from winning the ranking. Add partial and zero-labelled legacy imports to P4, including a later sheet refresh that must not silently re-enable the pool.

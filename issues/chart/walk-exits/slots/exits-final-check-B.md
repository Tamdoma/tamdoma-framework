# Final-shape check, slot B: exits (2026-12-03)

Read: forks/exits.md section Taken, and current source. Paths are relative to `.claude/`. `WSC` = `skills/write-satellite-content`. Q1: no failure found.

## Failures

**X1 · Q2 leaves a stuck state when the site already holds a rejected idea for the withdrawn URL.** The apply pass acts on pending ideas only (`WSC/scripts/verify-network.ts:1208`, filter `outcome.status === 'pending'`). A stored `rejected / NO_REPLACEMENT_CHOSEN` idea for a URL that is, or later becomes, withdrawn is never dropped. Two ways to reach it:
- A network that hit #1003 before the fix (the reported state).
- A voluntary refresh rejected with a null choice, which the Taken shape keeps as a reject with the live link, followed later by a withdrawal of the same URL.

The halt's remedy is a predeploy rerun. That rerun halts `REBALANCE_SAME_CANDIDATES` when the site holds a rejected idea for the same URL and pages with identical candidates (`WSC/scripts/predeploy-dilutor-swap.ts:327-329`, rule at `WSC/scripts/dilutor-opener.ts:583-597`). An empty candidate list matches an earlier empty list, so the new empty-list idea makes this more likely, not less. The Taken text also says the halt stays "only for a withdrawn link whose site has no idea yet". Read literally, a site with a rejected idea then neither halts nor drops, and verify passes with the dead link planned. Either reading fails. The shape needs the drop to also cover a stored reject whose `replace_url` is withdrawn, as the merged option 2b stated ("or a stored reject") and the Taken text omits.

**X2 · Q2 contradicts tests the Taken section does not name.** The Taken section names no tests. These pin behavior it changes:
- `WSC/test/predeploy-dilutor-swap.test.ts` asserts `PREDEPLOY_NO_CANDIDATES` at ten places (`:846`, `:857`, `:942`, `:1261`, `:1952`, `:1999`, `:2025`, `:2059`, `:2066`, `:2126`). Each zero-candidate case among them turns false when the script opens an empty-list idea instead.
- `WSC/test/verify-network.test.ts:7175`: "a deployed site's uncovered withdrawn link halts naming the swap command; its own pending idea gives no exemption". Under "halt only when the site has no idea yet", a deployed site with a pending idea no longer halts.
- `WSC/test/verify-network.test.ts:7253` and `:7281` (rejected idea still halts, empty or tainted repairs still halt).
- `workspaces/seo/satellite-network/runbook.md:47` documents the predeploy command and its halts and needs the same change.

**X3 · Q2's empty-list idea meets code that treats an empty candidate list as "nothing to do".** `verify-network.ts:1078-1081` emits no repair and covers nothing for an empty or tainted list, by design, and the apply pass today needs a choice file (`:1215`, `r.choice !== null`). The Taken shape works only if the apply pass drops on the list condition alone, with no choice file. The Taken text says this ("or its candidate list holds no non-withdrawn URL"), so this is not a failure of the shape. It fails if a leaf implements the drop only on the null-choice branch. State it as an acceptance case.

**X4 · Q3's escape rule refuses the test spec root.** `resolveRepoPathField` maps `.spec/...` to `specBaseDir()`, which is an arbitrary directory when the test env var is set (`skills/_shared/libraries/repo-paths/index.ts:146-149`, `:172-174`). A check written as "the resolved path must sit under the repo root" refuses every `.spec/...` argument in fixture runs. The network config in #1005 is a `.spec/...` path. The rule must test the input for a `..` escape, or accept the spec root as well as the repo root.

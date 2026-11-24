# Signposts missed angles (slot C)

## M: Missed signposts questions

1. **Merge-suite isolation vs. concurrency**: How to break the loop where parallel merge load triggers timeouts, retries, and more load (73 red / 77 merged, Nov 21–23)? *Options*: (a) Delete nested suite reruns and heavy cold-imports, banning timeout tuning; (b) Serialize heavy lanes; (c) Split fast merge gates from scheduled integration runs. *Steers*: #849–#851, #798, recurring reds. *Why open*: Throughput vs. coverage vs. concurrency policy.

2. **Autonomous spend and edge authority**: What recurring financial and DNS commitments may satellite runs make? *Options*: (a) Default `auto_renew: false`, require billing preflight, ledger `always_use_https` + `www` redirect; (b) Keep `auto_renew: true` with approval/log visibility and zone-only redirects; (c) Leave renewal and routing outside framework. *Steers*: #852, #853, #855, #801. *Why open*: Expiry vs. silent-renewal risk and ledger ownership.

3. **Client and batch isolation**: How to stop cross-client reads and cross-batch overwrites under Bash? *Options*: (a) Mechanical path confinement to repo root and unit paths; (b) Gate provenance checks (fetch receipts, unit write manifests) plus skill rules; (c) Prompt rules and post-run audits. *Steers*: #856, #800, #836, #858, signpost 4. *Why open*: Confidentiality vs. sandboxing cost and false positives (#836).

4. **Consumer toolchain and customization**: Who owns consumer deps and local flags across `framework:update`? *Options*: (a) Framework installs/preflights tools and absorbs proven flags (`--list`); (b) Preflight plus an extension surface; (c) Preflights only. *Steers*: #803, #799, #851. *Why open*: Platform vs. thin-kit boundary.

5. **Satellite multi-defect repair flow**: Should review gates batch defect classes or keep staged halts? *Options*: (a) Fail stale inputs pre-review, persist halt logs, route photo and design findings together, forbid photo `filter` CSS; (b) Keep photo-first halts to conserve design-repair allowance, adding halt logs and save-time 360px/staleness checks. *Steers*: #854, #857, #860–#863, #848. *Why open*: Repair-allowance stock vs. full-network rebuild cost.

## S: Last session's signposts to change

- **1 (One home)**: Extend to deterministic build/state inputs (#860 timestamps staling 10 sites, #802 leaked `held_files`, #800 placeholder hashes).
- **2 (Unit)**: Scope to website; add satellite site-incremental unit so one-page edits leave untouched sites fresh (#860, #861).
- **4 (Hooks)**: Clarify whether isolation (#856, #800) stays a hard guard while workflow hooks (#801, #802, #836, #858, #859) narrow/move to scripts; unify halt logging (#848, #854).
- **5 (Done-criteria)**: Add a load-stable, PATH-independent, no-nested-suite bar (#849–#851) and extend fixture-vs-live splits to Cloudflare/VPS APIs (#852, #853, #855, #799).
- **6 (New walks / N3)**: #837–#846 are Buffalo-verified (no N3 hold); keep `framework:update` and existing consumer runtimes (#799, #803, #851) in scope.
- **7 (Order)**: Merge-suite truth is the throughput constraint taxing every merge, ahead of satellite safety/spend bugs and website seeds overlapping open charts.

## N: Foreseeable operator-only needs

- **Cloudflare & live cleanup (#852, #853, #855)**: API tokens + test zone/spend grant (or mocked-API approval); disposition of `auto_renew: true` domains (`gill-aesthetic`) and unledgered `www` Workers (`everis`).
- **VPS & consumer (#799)**: Screaming Frog VPS access if live proof required; cleanup in `face-med-store`.
- **Paid quota & launcher**: 16/30 daily sessions used; confirm host allows paid captures.
- **Buffalo, N3, `akrogon` (#835–#846, #849)**: Canonical Buffalo ref, N3 sign-off unblocking `page-data-by-script`, `akrogon` concurrency coordination.

## D: Drop or already delivered

- **#798 (drop; delivered)**: `83bee6e9`/`f3afaeff0b` already rewrote `deploy-core.test.ts` to `try/catch` (105–128 s -> 0.92 s) with lesson logged. Keep only if auditing other browser-heavy `.rejects` tests.
- **#835 (subsume)**: `page-data-by-script` deletes extraction and `unit-outcomes.ts` records; fold image-prop ownership into script derivation (target #837 there, not `content-extraction.md`).
- **#849, #850 (stale logs)**: Failures predate `akrogon#148` tmpfs and `18669087e4` (`verify-history-free` 33 s at load 11–65). Drop timeout tuning; re-measure structural causes on `HEAD` (`cd021adb3d`).

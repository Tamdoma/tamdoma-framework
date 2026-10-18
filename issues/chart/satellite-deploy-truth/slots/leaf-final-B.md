# Slot B final check: satellite-deploy-truth

Agree: the substantive fixes for F1–F7 have landed in the leaf contracts. No remaining implementation-blocking disagreement. This confirms the drafts, not an implementation or a completed live proof. url-serving remains held for its live grant.

Paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sdt/`.

| Finding | Confirmation |
|---|---|
| F1 | `url-serving/url-serving/brief.md:11` now defines a routing/config proof using real renderer output, the shared writer and Wrangler 4.54.0 with workers.dev enabled and no custom domains. It explicitly excludes the full satellite entry point. |
| F2 | `url-serving/url-serving/brief.md:14` requires the smoke to gate the satellite success paths, rejects old receipts without smoke evidence, and tests production disconnection. `design.md:29` owns that wiring and receipt rule. |
| F3 | `dilutor-liveness/dilutor-liveness/brief.md:11` through `:13` makes verdicts total, gives the selected `cf-mitigated: challenge` signal precedence over 2xx, and states that challenges without that header remain undetected. `design.md:26` includes ordinary 200 and header-marked 200 cases. The readiness record still honestly says no live challenge was observed. |
| F4 | `dilutor-liveness/dilutor-liveness/brief.md:10` separates one logical probe/evidence record from attempts and redirect hops. It names retryable failures and retains the direct-success deduplication check. |
| F5 | `dilutor-liveness/dilutor-liveness/brief.md:14` requires failed readiness, report output and readable evidence after the failure rename. `design.md:35` and `:37` specify `CheckResultHalt` and the narrow loader-error adapter. |
| F6 | `account-access/account-access/design.md:25` labels response bodies synthetic and limits the historical capture to operation, identity, status and code. |
| F7 | `pages-replay/pages-replay/design.md:55` includes deterministic attempt tags and timestamps, verbatim successful streams, real pending writes, successful crash recovery and unrelated-version refusal. |

Two non-blocking draft corrections remain:

- **F1:** `url-serving/url-serving/design.md:25` still says the live routing proof needs account-access because its preflight calls whoami. That proof no longer invokes satellite preflight. Replace this rationale with: “The live routing proof needs the scoped grant. The local satellite integration proof needs account-access merged.” Keep the leaf dependency.
- **F3:** `dilutor-liveness/dilutor-liveness/design.md:28` says treating 403 as pass makes criterion 4 red. The revised 403 criterion is **3**. Change that reference to criterion 3.

Current local `origin/main` is `a050863d7548f06f3ac6194746bcd636867d5428`. Its diff from `162fa4a30` changes hook infrastructure/tests and the technical-SEO schema guide/tests only. None of the source files cited by these drafts or F1–F7 changed, so those source line references remain valid.

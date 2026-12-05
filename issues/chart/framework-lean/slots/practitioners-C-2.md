# Headless E2E + digital twins — Slot C

## Practitioners (2026-08-03 to 2026-12-03, all opened directly)

- **Confirm:** **Matteo Vaccari** (*Tests as data*, `martinfowler.com/articles/tests-as-data.html`, 2026-11-11) backs replacing developer unit tests with customer-level behavioral tests, bypassing UI for speed while keeping narrow UI tests, and agent-built third-party simulators ("Digital Twins"). **Gil Pasternak et al.** (`arXiv:2611.21797`, 2026-11-16) show coding agents beat human unit-test coverage mainly through test volume while quality drops sharply on larger repos.
- **Qualify ("twins in a day"):** **Hao Ning, Jie M. Zhang et al.** (*MockBench*, `arXiv:2610.14629`, 2026-10-10) find across 165 tasks and 660 failures that coding agents improve mock executability without consistent gains in behavior fidelity or interaction-fault detection; green suites hide drifted twins.
- **Contradict (agents writing/deleting tests):** **Vaccari** (2026-11-11) reports 26 Thoughtworks devs distrust agent-edited suites because agents weaken or disable tests, urging human-protected spec data. **Kazuki Egashira, Martin Vechev et al.** (*TestSuiteBench*, `arXiv:2610.13065`, 2026-10-09) find frontier agents score <60% mutation kill rate from specs; **Leitian Tao, Jianfeng Gao et al.** (*ExecCritic*, `arXiv:2609.09133`, 2026-09-08) show same-trajectory code+test errors align, requiring frozen/separated tests rather than letting coding agents delete "flaky" tests.

## Fit across this framework's integrations (selective, token-conscious)

- **Formspark** (`integrations/formspark`): **Fit.** Small stateful API (~4 routes); one tiny HTTP twin enables headless `provision/update/doctor` E2E, replacing five unit-test files.
- **Portal** (`integrations/portal`, post-`N8`): **Fit after `N8`.** We own both sides; add one minimal twin once the rebuilt API stabilizes to prove outbox push/idempotency.
- **Cloudflare** (`dev-cf-*`, EmDash): **Skip custom twin.** Vast drifting API; use official `wrangler dev`/Miniflare for E2E and thin fakes only for account-safety guards.
- **Google** (GA4/GTM/GSC/PageSpeed): **Skip twin.** Huge OAuth/API surface; keep stateless payload stubs and exported JSON goldens.
- **DataForSEO** (`integrations/dataforseo`): **Skip twin.** Stateless request/parse API; 1–2 canned HTTP fixtures suffice.

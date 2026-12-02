# Signposts angles — slot B

## 1. Session signposts

### S1. Drop bar for speculative `/learn-issues` "Checkable" reports
37 of 45 reports (`#960`–`#996`) plus `#1001` were generated from historical lessons or review theory; several have zero live impact, retired emitters, or already-present checks (`#981`, `#1001`, `#961`, `#979`, `#983`, `#986`, `#992`, `#963`, `#969`, `#972`, `#977`).
- **A (Recommended):** Drop/close zero-live-impact and contradicted filings unless fixing them *deletes* code or collapses an existing abstraction (e.g., removing dead `kit/thank-you.astro` in `#979` rather than patching it); refuse new static lint/ban gates unless a recurring live failure proves simplicity alone cannot prevent the class.
- **B:** Chart every reachable Checkable filing into a small preventive check/guard leaf so lesson-to-gate coverage stays complete.
- **C:** Defer all speculative lesson-hardening filings into one low-priority backlog bucket, charting only live-hitting defects now.
- **Steers:** Drop-vs-chart calls across `#961`, `#963`, `#967`, `#969`, `#972`, `#976`, `#977`, `#979`, `#981`, `#983`, `#986`, `#992`, `#1001`; whether charts add new static scans or shrink surface area.

### S2. Blocking-gate authority: retire/soften strict vetoes vs. patch edge cases
Multiple high-pain failures (`#957`, `#995`, `#1000`, `#975`) are deadlocks or infinite loops created by strict, un-overridable gates (`residueDisposition` manifest-SHA voiding, DONE-log `log-collision`, `DESIGN_REPAIR_ALLOWANCE = 1` + pairwise model variety gate, `checkpoint: false` auto-advance).
- **A (Recommended):** Narrow hard-blocking authority to deterministic invariants backed by one source of truth; retire redundant vetoes (`#995`, `#996`), bound subjective model loops (`#1000`) to hand off to `network-human-gate`, and give every remaining blocking gate one uniform supersession/operator-accept exit (`#957`).
- **B:** Keep every existing gate's strictness and add per-gate surgical fixes (manifest rebinding, per-gate waiver files, extra `log-collision` exemptions, smarter variety-repair routing).
- **C:** Perform removals only where the operator already approved them (`#995`, `#996`) and keep all other gate semantics conservative.
- **Steers:** Architectural direction in `#957`, `#975`, `#995`, `#996`, `#1000`, and whether `#973`/`#993` prune unused `inputs.variants[]` features vs. add validator complexity.

### S3. Consolidation strategy for the Bun / test-harness cluster (15 reports)
One-third of the queue (`#958`, `#964`, `#965`, `#968`, `#971`, `#972`, `#974`, `#976`, `#977`, `#978`, `#982`, `#984`, `#987`, `#988`, `#997`) is test-runner, lint-noise, or Bun 1.4.x runtime friction.
- **A (Recommended):** Consolidate into one systemic test-harness simplification chart: enforce isolated test execution (`#974`/`#988`/`#997`), fix `biome lint` error visibility (`#968`), and route build/tmp/cleanup helpers through one shared harness primitive (`#958`, `#964`, `#978`, `#987`, `#992`), dropping bespoke static test-shape bans (`#972`, `#977`).
- **B:** Patch each test file and helper in place with no shared runner or harness consolidation.
- **C:** Fix only active CI/suite-breaking friction (`#968`, `#988`/`#997`, `#964`) and tolerate Bun-version quirks (`#958`, `#965`, `#978`, `#982`, `#987`) until Bun changes upstream.
- **Steers:** Whether 15 seeds collapse into 1 chart or fracture across 4–5 charts; whether `#974`/`#988`/`#997` change runner defaults vs. edit individual test files; whether `#958`/`#978`/`#987`/`#992` share one helper.

### S4. Charting and handoff order (since every chart runs `akrogon next` + pings `w-framework`)
Handoff order directly determines what lands first.
- **A (Recommended):** Unblock active consumer walks first (`#957` + `#995` walk/veto recovery; `#1000` + `#975` + `#998`/`#999` + `#990` satellite convergence, provider-link truth, and config defaults), then land the test-harness & lint-visibility chart (`#968`, `#974`/`#988`/`#997`, etc.), then small schema/CLI cleanups.
- **B:** Land the test-harness & lint-visibility chart first so every subsequent leaf verifies under isolated tests and clear biome errors, then unblock consumer walks.
- **C:** Land a pure-deletion chart first (`#995`, `#996`, `#979`, dead temp/kit paths) to shrink the codebase before any behavioral change.
- **Steers:** Sequence of chart handoffs into `akrogon next`, timing of consumer unblocking vs. developer-loop speed.

### S5. External-repo boundary (`Tamdoma/blepsis` in `#959`, `akrogon` in `#967`)
`#959`'s root cause is missing owner/idle-lifecycle tracking in `Tamdoma/blepsis` (`scripts/cdp-core.mjs`), and `#967` targets leaf `plan.md`/`report.md` proof-command verification (akrogon workflow territory).
- **A (Recommended):** Refuse framework-side wrapper workarounds for external-repo bugs: route `#959`'s browser ownership/lifecycle fix to `Tamdoma/blepsis` (keeping only trivial clean-quit hygiene in framework skills, if needed) and drop/route `#967` to `akrogon` rather than adding framework code.
- **B:** Build defensive wrappers inside this framework (browser lease/reaper layer around blepsis, local proof-command linter) so framework users are unblocked without waiting on external repos.
- **C:** Park `#959` on the session needs sheet alongside N5–N9 until the operator settles the `Tamdoma/blepsis` fix.
- **Steers:** Ownership and chart placement of `#959` and `#967`; prevents adding a second browser-ownership layer on top of blepsis.

### S6. Investment ceiling on legacy-migration and low-frequency compat surfaces
Several reports (`#966`, `#991` in `migrate-to-baseline.js`; `#979` old `kit/thank-you.astro`; `#969` emdash backup manifest schema gate) ask to harden migration or backward-compatibility machinery.
- **A (Recommended):** Delete unused legacy surfaces (`#979`) and only fix active migration scripts (`#966`/`#991`) if an already-installed parser/validator replaces ad-hoc regex scanning with less code; for `#969`, prefer one stored-fixture read test over expanding `schema-producer-gate.ts`.
- **B:** Fully harden legacy migration (`migrate-to-baseline.js` comment-aware parsing + parse-checked preflight) and expand `schema-producer-gate.ts` to all skill `data/*.schema.json`.
- **C:** Freeze `migrate-to-baseline.js` (`#966`, `#991`) and drop unless a live client migration is currently blocked.
- **Steers:** Design and keep-vs-drop calls for `#966`, `#969`, `#979`, `#991`.

---

## 2. Foreseeable operator-only needs

- **External repo change & host binary update (`Tamdoma/blepsis`)** — *Purpose:* add owner/activity metadata or per-session/idle-reap lifecycle in `scripts/cdp-core.mjs` and update the installed `blepsis` tool on the host, since `Tamdoma/blepsis` is outside this repository. *Consuming report:* `#959`.
- **External repo routing (`akrogon`)** — *Purpose:* if `#967` is not dropped, checking or re-running quoted proof commands in leaf `plan.md`/`report.md` belongs in `akrogon` skills/harness rather than `tamdoma/framework`. *Consuming report:* `#967`.
- **Redacted live state snapshots / consumer repo remediation (conditional)** — *Purpose:* `#957`'s origin repo is withheld by operator request, and `#998`/`#999`/`#1000` occurred in client consumer repos (`new-beauty-company-aesthetics-academy`, `maintenance-bar`); framework fixes can be charted from repo code and synthetic fixtures, but reproducing exact blocked `.hook-state.json` / `08-review/repairs.json` state or applying immediate manual unblocks to those live client repos requires the operator. *Consuming reports:* `#957`, `#998`, `#999`, `#1000`.
- **Paid-capture / live-replay budget grant (conditional)** — *Purpose:* only if a chart requires live Anthropic-billed `network-rendered-review` / `network-homepage-design` proof rather than fixture/recorded replay. *Consuming reports:* `#1000`, `#994`.
- **Host Bun version pin/upgrade (conditional)** — *Purpose:* only if any chart chooses a host Bun upgrade (which also affects frozen renderer `runtimes.json`) instead of repo-side harness fixes. *Consuming reports:* `#965`, `#978`, `#982`, `#987`.
- **Live Portal / Formspark API credentials (conditional)** — *Purpose:* only if `#986` is kept and requires a live API round-trip instead of mocked `fetch` unit tests. *Consuming report:* `#986`.
- *(Note: Existing needs rows N5–N9 for held reports `#795`, `#809`–`#811`, `#848`, `#855`, `#856`, `#858` remain carried on the session needs sheet as noted in `INTAKE.md`.)*

---

## 3. Strongest loop across the reports

The dominant reinforcing loop is **guard sprawl with split truth and broken recovery**: every historical defect writes a lesson (`LESSONS.md`) that `/learn-issues` converts into a new point-check or strict veto, stacking independent state checks on top of duplicated sources of truth instead of simplifying the underlying contract. Because producers and verifiers read different models—stale manifest SHAs vs. live edits (`#957`), DONE logs vs. `unit-outcomes.json` (`#995`), `dilutor-fit` vs. exact-host `PROVIDER_WEBSITE_LINKED` (`#998`/`#999`), raw JSON vs. Ajv schema defaults (`#990`), `ManifestVariant` TS types vs. YAML frontmatter (`#993`), and single-site blind redesign vs. ~260 pairwise model checks (`#1000`)—strict gates deadlock legal work while real bugs slip through the seam between them. Meanwhile, the system's balancing loop (automated verification) is clogged by the same proliferation: 15 of 45 reports are test-harness and lint-noise defects (`#968` buries real errors under ~29.5k biome warnings/infos, `#974`/`#988`/`#997` fail by shared-process file order, `#996` breaks valid refactors via source-regex pins), turning verify into false-red churn that spawns even more lessons and workarounds. Breaking this loop requires subtracting before adding: collapse each split contract to one canonical reader/store, retire redundant guards and dead surfaces (`#979`, `#995`, `#996`), bound subjective gates to hand off to the human gate (`#1000`), and fix the shared test/lint feedback loop (`#968`, `#997`) once at the runner layer.

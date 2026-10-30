# Blind notes B: settle-boundary

HEAD `be6bb957cf`, 2026-10-30 local time. No other fork notes read.

## Q1. Current-document load boundary

### Pick, reason and cost

**D1. Prefer Playwright's existing current-frame load state after `goto(..., {waitUntil: "commit"})`, inside the existing settle-timeout race.** The candidate is `page.waitForLoadState("load", {timeout: 0})` before request settlement. Remove the custom `loaded` variable, its load listener and its reset. Keep navigation pruning separate because it still excludes abandoned requests. Keep request-finish accounting, response-chain settlement and the existing timeout diagnostic.

Playwright already clears lifecycle state on a committed new document, independently of capture's `docNavSinceFramenav` predicate. The upstream implementation handles an already-loaded document too. This removes duplicate load-state bookkeeping without adding browser polling or another timeout policy. Cost: a small library change, a reproducing regression and representative verification. **This is my preferred boundary, not a proven repair of the retained failure. Do not lock the causal explanation before the traced red.**

### Rejected options

- **O1. Add `document.readyState` polling immediately.** It may be viable, but first establish why the existing commit-scoped Playwright load state cannot carry the requirement. Another custom readiness rule is unnecessary unless the upstream state is the defective boundary. Reading readyState also does not establish that Node has observed every load-triggered request.
- **O2. Change `goto` to `waitUntil: "load"`.** As currently structured, the settle timer starts after `goto`. This moves load-blocking failures outside the shared settle bound and loses its route/width/pending-URL diagnostic. A restructuring could avoid that, but the separate existing load-state API needs less change.
- **O3. Reset the Boolean earlier, add document flags, or enlarge the quiet window.** Earlier resetting already failed once. More custom state preserves competing lifecycle authorities, and a wider window adds route-by-width cost without proving event delivery has finished.
- **O4. Use load alone as settlement.** It drops the delayed-response chain. Keep the existing `/a` then `/b` digest assertion at both widths.

### Evidence

- **E1 — better-than-training, installed primary source, inspected 2026-10-30:** Playwright **1.63.0**, matching `package.json` and `bun.lock`; `node_modules/playwright-core/lib/coreBundle.js`, `FrameManager.frameCommittedNewDocumentNavigation` → `Frame._onClearLifecycle`; `FrameDispatcher` forwards lifecycle removals before navigation; client `Frame.waitForLoadState` reads the maintained state or awaits its next event. The upstream boundary exists already.
- **E2 — better-than-training, inspected code, 2026-10-30:** `unchanged-output.ts:captureRoute` installs `context.route("**/*", invoke)`; `handle` fulfills the document only after fetching its bytes. Playwright `FrameManager.requestStarted` emits the request **before** invoking route handling; `BrowserContextDispatcher` forwards it, and client `BrowserContext._onRequest` emits the page request. Therefore “the intercepted main-document request arrives after its commit” needs a concrete trace. General cross-emitter delay does not establish that sequence for this path. A load-triggered subrequest is a different case.
- **E3 — better-than-training, scratch diagnostic, 2026-10-29T23:41Z:** one headless, traced invocation of the existing previous-document/250 ms iframe scenario through unchanged `captureSite` captured `/loaded.txt?w=390` and `?w=1440`. Main-document request preceded commit at both widths. The load-triggered request appeared after the page load event at 390 and before it at 1440. **No failure reproduced.** This green diagnostic cannot choose the repair. Its script and trace were removed as the brief requires.

### Pitfalls and removal

- **R1. Fixing the load latch may leave the actual failure untouched.** Establish whether the missing digest means load had not occurred, fetch was never issued, request observation was late, or a started response was discarded. Use the failing trace before claiming causality.
- **R2. Removing `onFramenav` wholesale can strand abandoned requests.** Remove its load-state responsibility only. Preserve the existing navigation-away behavior and test.
- **R3. A second load timeout changes the failure contract.** Put the upstream wait inside the existing race with its own timeout disabled. Existing hung-before-load, hung-after-load and blocked-load-handler tests guard this contract.

### Question missing from the fork

**Q3. Does the failing trace show stale load state, or correct load completion followed by a missed request/digest?** A current-document boundary only removes the first class. An untraced load-state rewrite must not be presented as solving both.

## Q2. Sufficient proof

### Pick, reason and cost

**D2. Collect the already-running traced stress result before creating another reproduction.** Use the existing named test and its real server/browser to turn the observed failing sequence into the smallest red-first reproduction. Its base failure must remain the missing current-document digest, then pass with the fix. If the existing stress run is green throughout, retain that uncertainty rather than invent an event order and call it the historical bug.

After the targeted red/green proof, run the existing deploy component suite and one representative `bun run framework:verify` with the repository's normal parallelism. Keep trace evidence for the relevant browser run and record the full-verify log, SHA and observed host concurrency. The historical reds all came from full verification, while isolated cases already pass. This costs a targeted browser run plus the existing component/full checks, not a new runner or permanent stress lane.

### Rejected options

- **O5. Another isolated green as closure.** It already happens on the defective head.
- **O6. Arbitrary delayed `page.emit("request"/"load")` as the only red.** It can prove a simulated state-machine defect while modeling an order interception prevents. Tie any controlled ordering to the observed real failure.
- **O7. Build a scheduler, stress harness, telemetry subsystem or new test command.** The existing fixture, spies, Playwright tracing and full verify can carry this proof. Standing design forbids a leaf building its own proof machinery.
- **O8. Retry to green, serialize verification or increase timeouts.** Those alter exposure rather than demonstrate the boundary is correct.

### Evidence

- **E4 — better-than-training, retained logs and prior local execution, inspected 2026-10-30:** map-B E3/E4 and INTAKE “Agent findings”: post-repair full-verify reds `35769d81`, `74191bf1`, `07b2d190`, each followed by a same-tree green. The two named cases pass in isolation. A representative full run supplies evidence a narrow green lacks.
- **E5 — better-than-training, inspected tests/config, 2026-10-30:** `deploy-core.test.ts` already covers delayed-response chains, abandoned navigation requests, hung requests before/after load and a load handler blocking page tasks. `issues/config.yaml` has full verification in `merge_checks.verify`; `checks.cheap` does not run this component. Run targeted proof explicitly during implementation, then let the existing merge check enforce full verification.
- **E6 — better-than-training, process inspected 2026-10-30:** `standing-design.md` “Standing design lines” requires a bug's failing-before/passing-after test, the cheapest sufficient boundary check, and existing proof machinery. No new infrastructure is justified by this report.

### Pitfalls and removal

- **R4. A green full run is evidence, not proof that an intermittent failure is impossible.** Pair it with the causal red-first regression and report actual outcomes without a zero-flake claim from a finite sample.
- **R5. Over-testing consumes the same host budget this report seeks to recover.** Use the stress run already in progress to locate the defect, preserve existing regression cases, and broaden only when a new failure or changed behavior requires it.

### Question missing from the fork

**Q4. Which preserved trace event separates the base failure from the fixed pass?** Name that observation before handoff. If neither the existing case nor a smaller real reproduction fails on base, the causal repair remains unresolved.

# Sub-brief 1: capture-sw-settle repair unit — secure dist origin, register options transparency, per-poll registration fold, document-read abort boundary

## 1. Goal

Repair the four product defects review-B proved in `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (the only file you edit), each with its red-first reproduction test already committed on the branch:

- F1: dist captures run at the insecure `http://192.0.2.1`, where service worker registration cannot even start, so the unchanged-output gate passes builds that register a worker.
- F2: the init-script wrapper drops `register()`'s options argument, so a module worker that registers with `{ type: "module" }` rejects inside a capture and the capture resolves a page that really registers.
- F3: the one-by-one merge lets a rejected registration of one URL overwrite a *different live call's* pending entry for the same URL, so a capture can resolve while a registration is still pending.
- F4: after `await nav.text()` the width loop enters `settle()` without rechecking the abort flag, so a failure landing before polling starts still issues page calls after `context.close()` began.

Plan decisions corrected by A on 2026-11-29 in `plan.md` implementation notes: D1/D18's insecure-origin premise, D1's transparency rule, D2/D3's fold, D7's abort check set.

## 2. Numbered acceptance criteria

These tests exist in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` at your worktree's HEAD and are red on it. Your repair turns them green. You write and edit no test: a test that stays red once your code is correct returns a mismatch to A, never a test fix.

1. `capture refuses a dist capture whose built page registers a service worker` — green: dist captures run at a secure origin, the registration runs and resolves, and the capture is refused naming `/sw.js`.
2. `capture refuses a module worker that registers only with its options` — green: the options argument reaches the native call, the module worker registers, and the capture is refused naming `/swmod.js`.
3. `capture's settle bound survives a rejected sibling registration of the same URL` — green: a live pending registration is never erased by a sibling's rejection; the test-driven bound fires and the message names the pending `/sw.js` URL.
4. `capture issues no page call after close begins when a route failure lands before polling starts` — green: zero page evaluates after close begins.
5. Every capture test that was green before this repair stays green — in particular `capture records a load-handler fetch on a dist capture with no service worker API` (the deletion-driven absence test), the criterion 1–3 and 5–6 proofs, and `URL capture equals dist capture` (the browser-free dist reader now mirrors `https://capture.invalid`).

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` — the whole file; the areas are the init script (around line 900), `mergeRegs`/`regRecord`/`attachEvents`/`pollsIssued` (around 725–1000), the width loop (around 1060–1100), and `LOCAL_ORIGIN` (line 564).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- The reproduction tests in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — read them, never edit them; they are your contract. Search for the test titles from section 2 and read the comment blocks above them.

Existing pattern to copy: the abort checks already present in the width loop (`if (aborted) return;` at width entry, after `page.goto`, before the `NAVIGATED_AWAY` continue).

## 4. Change list and needed interfaces

One owned path: `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`. Nothing else may change — the test-file constant `DIST_ORIGIN` was already moved to `https://capture.invalid` by A in the lane commit your worktree is detached at.

Worktree creation commit: `5d2f0401f4` (detached). No chunks must land first; no shared test resource beyond `sharedCaptureBrowser`, which the reproduction tests already serialize by running in one file.

Concrete changes:

1. **F1 — secure dist origin.** `LOCAL_ORIGIN` becomes `https://capture.invalid`. Probed 2026-11-29 by A: `https:` is a secure context in Chromium regardless of the host, `register()` resolves there against routed fulfillment, and `.invalid` is unresolvable by RFC 2606, so traffic escaping the interception dies in DNS exactly as it did against the unroutable `192.0.2.1`. Nothing else about the disk-serving branch changes — it keys on `requestUrl.origin === LOCAL_ORIGIN` and adapts on its own.
2. **F2 — forward options.** The init-script wrapper currently calls `originalRegister.call(navigator.serviceWorker, scriptURL)`. Change it to forward the options argument too: `navigator.serviceWorker.register = function (scriptURL, options) { ... originalRegister.call(navigator.serviceWorker, scriptURL, options) ... }`. Everything else about the wrapper — counters first, presence check, absolute URL recording, in-place state flip, returning the original promise unchanged — stays exactly as it is.
3. **F3 — per-poll fold.** Replace `mergeRegs` with a fold that first computes the state of each URL *within the current poll* across all live frames — resolved wins over pending wins over rejected, because separate live calls can only diverge — and only then touches the cross-poll record. The cross-poll record is memory for entries absent from the current poll (dead frames, width resets) plus an absorbing resolved state. Exact shape:

   Implement exactly this:

   ```
   mergeRegs(entries):
     // First fold within this poll: for one fragmentless URL, entries seen
     // in the same round-trip can come from separate live calls, so their
     // states combine as resolved else pending else rejected. Two entries
     // with the same fragmentless key differ only in fragment, so the
     // first-seen URL speaks for all of them.
     const poll = new Map<string, { url: string; state: "pending" | "resolved" | "rejected" }>();
     for (const entry of entries) {
       const key = fragmentless(entry.url);
       const existing = poll.get(key);
       if (existing === undefined) {
         poll.set(key, { url: entry.url, state: entry.state });
       } else if (entry.state === "resolved") {
         existing.state = "resolved";
       } else if (entry.state === "pending" && existing.state === "rejected") {
         existing.state = "pending";
       }
     }
     // Then update the cross-poll record: a key present in this poll is
     // live, and its folded state is the truth — except that resolved is
     // final once observed (registrations are global and never unresolve).
     // A key absent from this poll keeps its record untouched: its frame
     // is dead or its document was reset, and memory is all that remains.
     for (const [key, folded] of poll) {
       const prev = regRecord.get(key);
       if (prev !== undefined && prev.state === "resolved") continue;
       regRecord.set(key, { url: folded.url, state: folded.state });
     }
   ```

   Remove the old one-by-one fold entirely, including its "rejected retires pending" transition — per-poll folding makes it impossible for one call's outcome to overwrite a different live call's state, and a terminal flip of the same call arrives inside the same poll fold. Rewrite the explanatory comment above `mergeRegs` to match the new semantics in two or three lines, including one sentence on the residual: a cross-width terminal entry for a URL with no live call is memory that a fresh same-URL call replaces. The decision loop, the quiet gate, the bound message, and the attach-excuse logic all read `regRecord` unchanged — do not touch them.
4. **F4 — abort at the document-read boundary.** In the width loop, after `if (width === WIDTHS[0] && nav) html = await nav.text();` and before `settle()` is entered, add `if (aborted) { clearTimeout(timer); return; }`. The `clearTimeout` is mandatory: at that point the sentinel timer is already armed, and a bare return would leave a live timer whose rejection becomes an unhandled rejection — `expectNoUnhandledRejection` in the reproduction test catches exactly that. Check whether the same armed-timer leak exists at the existing post-goto abort return and the `NAVIGATED_AWAY` continue return (look at where the timer is armed relative to each; the timer is armed only after `page.goto` returns, so the post-goto check predates arming — verify and act accordingly, fixing only real leaks).

## 5. Do-not, reasons and exceptions

- Do not edit any file other than `unchanged-output.ts` — the tests are A's reproduction proofs and any change to them invalidates the red-first evidence. Exception: none; a test you believe wrong returns as a mismatch with evidence.
- Do not weaken the refusal contract, the settle decision order, or any message shape: the refusal text stays `service worker registered during capture: <url>` and the bound message format is byte-identical. Reason: brief hard limit "never weaken production contracts" and the criterion-6 tests pin the exact message.
- Do not change `DEFAULT_SETTLE_TIMEOUT_MS`, timeouts, budgets, or retry anything. Reason: signpost 2a — remove the cause, never move a clock.
- Do not touch `deploy-core.ts` or any consumer: the F1 repair lands entirely in `captureSite`'s dist mode, per the plan correction.
- Do not add fallbacks, extra catches, or defensive checks beyond what this brief names. Reason: repository invariant rules — trust upstream invariants.
- Return a mismatch with evidence to A instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- You never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 5d2f0401f4` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout set above its expected run time and wait on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line. The reason is that no human answers your commands and you read only this brief; there is no exception.

## 6. Ordered steps

1. Read the product file areas and the four reproduction tests plus the criterion-4 deletion test.
2. Apply the four changes in one editing pass (they are independent regions of one file).
3. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first (fresh worktree, needed once).
4. Run the targeted cluster command from section 7. All five reproduction/criterion tests must pass. Iterate on your own code until they do; a test that is wrong returns as a mismatch.
5. Typecheck: `bun x tsc --noEmit -p tsconfig.skills.json` must exit 0.
6. Commit once with the message `fix(capture-sw-settle): repair the review findings — secure dist origin, register options, per-poll registration fold, document-read abort boundary` and a body naming each fix in one or two lines. Do not amend or rewrite anything already committed.

Advisory size: 1 file, under 25 turns.

## 7. Commands

Run each through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line:

```
akrogon run-check --name u1-repro-cluster -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --timeout=30000 -t "refuses a dist capture whose built page registers|module worker that registers only with its options|rejected sibling registration|route failure lands before polling starts|dist capture with no service worker API"
```

```
akrogon run-check --name u1-capture-cluster -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts --timeout=30000 -t "capture"
```

The second is the regression sweep over every capture test in the file (the `-t` pattern matches the capture cluster); it must be green. If runtime budget forces a choice, prioritize the first and report the second as unrun — never skip it silently.

## 8. Done-when, evidence and report

Done when: all five section-2 criteria pass in the targeted run, the capture cluster is green, the typecheck exits 0, and exactly one commit exists on top of `5d2f0401f4`. Report with pasted command results and the `check <label>: <exit> <path>` lines, the commit ID, changed files and reasons, known limitations, and unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

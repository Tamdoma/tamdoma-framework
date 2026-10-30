# Opening map, slot A (written before reading B)

HEAD be6bb957cf, 2026-10-30.

## 1. Per report

- #495 confirmed, narrowed. `akrogon flaky` flips (red then green on the same tree), listed with dates via `flips()` in akrogon src/flaky.ts: the "previous document loads during goto" case (deploy-core.test.ts test at 10213, assert 10259) flipped 5 times before 8f093c9246 (01:08Z) and 3 times after (2026-10-29T10:54Z, 16:35Z, 19:44Z). The "fetch chained off a delayed response" case flipped once (00:06Z) and not after the fix. Tier better-than-training, measured 2026-10-30.
  Mechanism (inspected, unchanged-output.ts captureSite): `loaded` is set by `page.on("load")` and reset only in `onFramenav` when `docNavSinceFramenav !== null`, i.e. only when the main-frame document `request` event reached Node before `framenavigated`. The code's own comment says requestWillBeSent rides a different CDP emitter and can arrive late under load. When it does, framenavigated returns early, `loaded` stays true from the previous document, the late document request finishes, pending empties, the 100 ms quiet window passes, and settle returns before the new document's load handler fetches /loaded.txt: "received undefined". The quiet window cannot cover a stale flag. Hypothesis from code, not traced.
- #505 confirmed. verify.md copy-judgment step is session work over 00-network/copy-evidence.json; no round counter or verdict memory in verify-network.ts (loadCopyVerdict, routeCopyVerdict); the per-page limit was removed by b6c428d8e6 (2026-10-28) on the claim that the shared HALT round bound (common-boilerplate.md, 2 rounds per check) bounds churn, but no code enforces that bound for copy repairs. No operator disposition exists for cross_site_copy_review (operator_dispositions only for development-render-verify and rendered_review in gate-repairs.ts). Repairs group by site (verify-network.ts groupKey site_id); routeCopyVerdict puts the colliding peer passage into the item detail, so writers see the collision but not each other's rewrites.
- #434 partly. No deleting command found again (22 transcripts mention the network; every scratchpad rm found targets a named subfolder; variable-expanded paths unexpanded). validate-fork-scratch.ts (30eb2e894c, 2026-09-26, before the 10-27 report) confines fork Write/Edit to `<scratchpad>/<agentId>/`; it does not cover Bash, and the reported fork files at the scratchpad root (render.ts, shots/) can only have come through Bash. pretool-bash-lease.ts checks no scratch path.

## 2. Proposed charts (all destination framework, independent)

1. `capture-settle-order` (#495): capture settles only after the current document's load, whatever order CDP events reach Node.
2. `copy-judgment-convergence` (#505): content-verify reaches an accept or operator decision in a bounded number of judged rounds.
3. `fork-scratch-bash` (#434): a forked skill cannot change files in the parent's scratchpad outside its own folder, by Bash as well as Write/Edit. Alternative: recorded only a third time (no actor found).

## 3. Forks

capture-settle-order
- Q: where does "current document loaded" come from? (a) in-page `document.readyState === "complete"` read by the existing pageTask round-trip, deleting the `loaded` flag, onLoad and the reset in onFramenav (removes the ordering class; readyState flips to complete in the same task that dispatches load, so load handlers have run before pageTask can return complete); (b) keep the flag and also reset it on any main-frame framenavigated (narrower; still event-ordered); (c) widen the quiet window (does not fix a stale flag; slower captures everywhere).
- Q: proof. A red-first reproduction must force the late document request; the stressed full-suite flake is not a test. Options: a test that delays the request event deterministically (e.g. route handler holding the document request across commit is not possible; a wrapped page whose request listener is delivered late), or reasoning plus the existing case run repeatedly under load (not a done-criterion).
- Pitfall: page.evaluate during a navigation throws "Execution context was destroyed"; pageTask already carries this risk today.

copy-judgment-convergence
- Q: what bounds the loop? (a) a recorded judged-round count: after N judged repair rounds, residual cross_site_copy_review findings go to an operator disposition (accept or rework) through the existing operator_dispositions route; (b) verdict memory: later passes judge only repaired passages against the finding they were repaired for, plus new deterministic findings; (c) make the model judgment advisory and gate only on the deterministic floor (sentence, heading, chrome repeats); removes the cost but drops the shape catch. Product risk: shared framing across PBN sites is a footprint.
- Q: coordinate repairs network-wide (one writer per finding across sites) or keep per-site batches.
- Practitioner: Anthropic "Building effective agents" (2024-12) evaluator-optimizer loops need clear criteria and a stop; Hamel Husain on LLM judges (binary pass/fail on named criteria, aligned with a human). An open-ended "find shape similarity" judge with no memory has no fixed point. (practitioner, from memory; to be cited with URLs in the fork round.)

fork-scratch-bash
- Q: extend the fork private-scratch rule to Bash (refuse a forked Bash command whose text names the parent scratchpad path outside `<scratchpad>/<agentId>/`) or record only.
- Pitfall: forks that legitimately read a parent handoff file under the scratchpad via Bash would be refused; check where design handoffs live before choosing.

## 4. Feedback loop

- #495: each fix adds a timing assumption (networkidle, then request completion, then a quiet window) on Node-side event order; the class goes away only when settle reads document state from the page.
- #505: every removal of a bound (the per-page limit) relied on a bound that only exists in prose; a model gate with no stop and no accept path never ends.
- #434: rules enforced per tool lane leave the other lane open.

## 5. Surprises

- The 10-29 satellite-package-seams chart recorded #495 as "no red after the covering repair"; three flips have since happened.
- b6c428d8e6's message names an enforcement that does not exist.
- C's map failed: pi returned 403 client_attestation_denied (billing), no file written.

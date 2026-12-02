# Review A — emdash-consent-gate (initial, blind)

- Base: `01b06a57e2e2637d84465fdfa3e1c21bffc66176` (merge-base)
- Reviewed head: `7591617731` (test-citations trailer commit)
- Pass: check.review slot A, initial round
- `akrogon verify` receipt: run `064811e3-394e-4973-8214-849c2dcd5dbb`, green on reviewed head (leaf scope)

## Scope covered

Whole initial diff (40 files): the wrapper `gate-script-execution.ts` (server switch + scratch isolation), `verify-script-execution.js` (self-verifying dispatch + self-test cases), `verify-consent-lifecycle.js` (window-target regex), the blepsis stub window-target modeling, 22 fixture listener moves, `spine.test.ts` runtime minting, both `verification-gates.json` entries, quickref step 9, the lesson retirement, all proofs in `implementation/report.md`.

## Verification evidence

- `implementation/check-proof-gate-selftest-1796122453201-3935235.log` — 18/18 pass, includes both new fail cases and the positive leg
- `implementation/check-proof-lifecycle-selftest-1796122453445-3936200.log` — 21/21 pass
- `implementation/check-proof-route-fidelity-v2-1796125559109-1236272.log` — 3/3 pass
- `implementation/check-proof-concurrent3-1796126231069-1261334.log` — 5/5 pass: full four-stage spine (110 s) beside route-fidelity (83 s); conversion's script-execution green. This covers criteria 1 and 2 in end-to-end form.
- `implementation/check-leaf-check-verify-cheap-1796126271976-1713967.log` — pass
- Red-first base evidence: `implementation/check-concurrent-base-red-1796120834685-2967141.log` — both red with the consent_dispatch signature, matching the bug-fix fail-before/pass-after requirement
- Proof currency checked: `2cc7fa3ae0` (the isolation revision) predates proof-route-fidelity-v2 and proof-concurrent3, which exercise it; the two self-test proofs ran at `98f770193e` and their files are untouched by later commits; `7591617731` is metadata-only after all proofs, and `akrogon verify` ran green on exactly that head. No planned test skipped or filtered.

## Judgment points checked

1. **Isolation correctness** — the scratch copy semantics are sound: `cp -a` real bytes for everything except `node_modules` (in-place rewrites of `.build-published.json`, `.emdash/wrangler.local.jsonc`, `.wrangler` SQLite cannot reach the consumer), `cp -al` hardlinks for `node_modules` (package inputs are read-only in practice; any replace-style cache write lands in fresh copied directories because directories are never hardlinked). Scratch sits beside the project, same filesystem guaranteed. Cleanup covers start-failure and stop-failure paths via nested finally. Probe and verifier still read the real project (dist binding on true artifacts). Verified against the reproduction evidence in the report.
2. **Dispatch expression semantics** — the eval measures `dataLayer` length before dispatch and scans the appended slice; synchronous-dispatch contract matches the written contract in `consent-lifecycle.md` (listener body forwards directly). `(window.dataLayer||[])` guard correct for bridge-less pages.
3. **Regex parity** — lifecycle checker, gate stub, and fixture contract all agree: `window.addEventListener` or bare accepted, `document.`/element receivers refused. `CONSENT_LIFECYCLE_OPEN: external_cmp lacks consent_update listener bridge` names the bridge — criterion 3's "naming the bridge" holds.
4. **Lesson retirement** — the mechanism is stopped on both reachable paths (runtime gate refuses unfired bridges; static checker refuses non-window targets), `Applied` line appended in the same diff. Retire exit satisfied.
5. **Docs** — quickref step 9 accurate; emdash gates entry updated including timeout 300000 (verified large enough for build+boot+verify in the proofs: 83–110 s worst); astro gates entry names the new refusal. No AREA.md in the diff. No other doc page describes the wrapper (grep of skill docs).
6. **No model-choice step** — every new pass/fail decision is mechanical (regex, eval string comparison, exit codes).
7. **Test locking** — test-side changes match the red-first plan; proofs reran after the product changes they exercise.

## Findings

### Fixes

None.

### Nits

- **N1**: `node_modules` hardlink sharing means a tool that truly writes a file in place inside `node_modules` (truncate+write rather than replace) would corrupt the original project's tree. No such writer is known in the astro/wrangler/bun toolchain — all observed caches write new files in fresh directories — so this stays a concern without a realistic source. Would promote if any build log ever shows corruption in a source project's `node_modules` after a gate run.
- **N2**: One spine-solo run during implementation failed `containerGlobal=false loaderRequest=true` (shim requested, global absent) under heavy machine load; unrepeatable since (three green full-spine runs after). The parser-blocking shim ordering makes this theoretically impossible once the page loads, so the one observation is unexplained. Reported in the report's limitations. Would promote if it recurs with a reproducible path.
- **N3**: A crash mid-run leaves a `.gate-script-execution-*` scratch sibling beside the project, which a later run's copy would then recursively copy (inert waste, not corruption). Bounded because the tree is small and visible. Would promote if a real consumer ever fails because of residue.

## Verdict

**ready**

Criteria 1–3 all proven on the reviewed head in end-to-end form; the plan revision is documented in plan.md implementation notes with evidence; reports, citations and receipts are in order. No paid operations in this leaf (browser tests are local), so nothing to reconcile there.

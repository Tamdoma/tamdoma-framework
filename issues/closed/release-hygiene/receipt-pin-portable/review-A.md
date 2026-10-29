# Review A: receipt-pin-portable

Base `867f672f99e92e22e2489c2060563b73a6aecaf0`, reviewed head `723c961575090745db4b1629a6ef7d6f83cb67a7` (single commit `723c96157`).

## Evidence

- Diff inspected: one file, `.claude/hooks/tests/gate-receipts-live-replay.test.ts`, +23/−10. Matches plan D1–D5: probe is the exact read object (`git cat-file -e "<source_revision>:.claude/skills/test-verify/SKILL.md"`, `cwd: repoRoot`), parsed receipt and probe hoisted to one module-load spawn, `test.skipIf(!epilogueSourceObjectPresent)` wraps the pin, pin body byte-identical in behavior (`git show` same spec, same `epilogueShaOf`, same comparison), provenance builder reuses `committedReceipt`.
- `check c2-pin-green: 0` (head): `3 pass 0 fail`, pin `(pass)` — criterion 2.
- `check c3-handpatch-red: 0` (head): receipt patched to current epilogue hash under live sidecar → pin `(fail)` `d1c34cc4…` vs `958d5c5c…`, both replay tests `(pass)` — criterion 3, and pin still discriminates recorded vs current.
- Clone proof (criterion 1): depth-1 clone of head `723c96157` (`git cat-file -e` → exit 128, object absent), `bun install`, `bun test` → `(pass)` ×2, `(skip) receipt epilogue_sha256 matches the epilogue recorded at source_revision`, `0 fail`. Reported skipped, not passed — matches design ("never an early return").
- `akrogon verify`: `verify leaf 723c961575090745db4b1629a6ef7d6f83cb67a7: green`.
- `Test-Change:` trailer present on the head commit, cites brief criterion 1, states no existing expectation changed. Trailer format satisfied.
- Docs: no doc names the pin's reach (`check-gate-run-receipts.ts` header and `.claude/hooks/AREA.md` describe the replay only) — no documented behavior changed, plan's one-line doc statement holds.
- Env/credentials: none required; `akrogon status` shows no `Missing:` lines.

## Findings

### Nit N1 — probe has no `timeout`; a stalled promisor fetch can hang module load

`spawnSync('git', ['cat-file', '-e', …])` carries no `timeout` while the file's other checker spawns use `timeout: 60000`. In a partial clone (blob/tree-filtered, named by the design) `cat-file -e` attempts a lazy promisor fetch; a hanging remote would block the file's module load indefinitely — `bun test --timeout` cannot preempt synchronous `spawnSync`. Reproduction: needs a real promisor remote that accepts the connection but stalls the fetch — not constructible here without that integration, so this stays a Nit. Deferred because the named consumer scenario (depth-1 clone) never lazy-fetches and the worst realistic outcome is a bounded-by-git/http-layer stall, not a wrong verdict. Promotion evidence: an observed stall of `git cat-file -e` against a real partial clone, then a one-line `timeout:` addition.

### Nit N2 — commit-present/object-absent now skips where it previously failed

If `source_revision` resolves to a commit that exists locally but whose tree lacks `.claude/skills/test-verify/SKILL.md` (a hand-edited `source_revision` pointing at an early commit, or path drift), the probe exits nonzero and the pin skips where the old `git show` failed loudly. This is exactly the design's locked choice (C R1: probe the object the test reads so skip and read cannot disagree), and a forger able to edit the committed receipt could equally edit or delete the test itself — the pin guards inadvertent hand-patches, not a writer willing to rewrite both fields. Concern recorded because it is a real behavioral edge the criteria do not name; deferred as theory-only. Promotion evidence: a real `source_revision` rewrite or a receipt whose recorded commit provably exists while the blob is absent in a consumer.

## Verdict

`nits` — no Fix: every done-criterion has a passing proof on the reviewed head, `checks` (`akrogon verify`) green, diff matches the plan, both findings lack a realistic source reachable today.

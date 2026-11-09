# Implementation report: repair-brief-projection

Base: 654ed8b6a2 (origin/main). Head: 9b79ac3695.
Branch commits: 77e34ed6e2 (criterion tests, red-first), 96f4c55f59 (U1 helper + prep delegation), 93442732c1 (U2 repairBrief projection + halt validation), 9b79ac3695 (A's test-expectation correction).

## Changed files and reasons

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — new export `projectWriterClientLink(link)`: fresh `{url, anchor_type, anchor_text, position:'body'}` for a body-position link, else null (D1).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `clientLinkFor` delegates to the helper; output unchanged (D2).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `repairBrief` deletes `base.client_link` then assigns the projected link for every shared-path base (copied and synthesized, every page kind); synthesized page base emits the five-field `editorial_identity` (drops `about_title`); `validatePageBrief` compiled beside `validateManifest`; brief composition moved inside `main`'s try so a schema failure throws `haltErr('REPAIR_BRIEF_SCHEMA_INVALID: <site>/<slug>: <spec path>: <errors>')` into the existing catch → halt, FAILED log, no briefs/findings/repairs written, no emit (D3-D6).
- `test/verify-network.test.ts` — `describe('repair-brief-projection')`: criteria 1-4 (committed red-first in 77e34ed6e; expectation corrected in 9b79ac3695).
- `test/prepare-briefs.test.ts` — `describe('repair-brief-projection prep guard')`: criterion 5 case (committed red-first in 77e34ed6e).

## Delegation

Wave 1, two workers (config `implement: subagents`), disjoint paths:
- U1 `brief-1.md` → sa-1 → commit 7e205bbb81 (u1-b11: 0, u1-prep-invalid: 0, u1-contract: 0; worktree removed).
- U2 `brief-2.md` → sa-2 → commit 97a54046aa (u2-c1: 0, u2-c2: 0, u2-c4 product assertions green; worktree removed).
- Cherry-picks landed serially; the helper conflict (both workers wrote `projectWriterClientLink` per the brief's fallback rule) resolved keeping U1's multi-line version — identical semantics.
- A's own commit 9b79ac3695 corrects the C4 test's `parseLogFacts(log)` call to `parseLogFacts(log, null).outcome` (real signature, cited in the Test-Change trailer). Product behavior was already correct — exit 1, named code, no writes.

## Commands run and results

Refresh: fetched origin, rebased onto origin/main — already current at 654ed8b6a2.

Criterion proofs (all through `akrogon run-check`, on head 9b79ac3695):

| Criterion | Check | Exit | Log |
|---|---|---|---|
| 1 topn copied+synthesized bases assemble | `check c1-topn-repair-assembles: 0` | 0 | implementation/check-c1-topn-repair-assembles-1794148948754-2323377.log (1 test, 25 expects; real assemble-page exit 0, `ASSEMBLY_OK`, client link in written body, update.cycle_id='cycle-1') |
| 2 non-topn projection + stale-copy drop | `check c2-non-topn-projection: 0` | 0 | implementation/check-c2-non-topn-projection-1794148949330-2323792.log |
| 3 every emitted page-unit base passes schema | `check c3-bases-schema: 0` | 0 | implementation/check-c3-bases-schema-1794148949951-2324214.log (3 tests incl. full-identity persona) |
| 4 invalid composed brief halts | `check c4-invalid-brief-halts: 0` | 0 | implementation/check-c4-invalid-brief-halts-1794148934307-2315066.log (exit 1, named code/site/slug/path/errors in stderr, no files, log outcome FAILED) |
| 5 prep projection retained + invalid reject | `check c5-prep-projection: 0`, `check c5-prep-invalid-halt: 0` | 0 | implementation/check-c5-prep-projection-1794148950959-2324995.log, implementation/check-c5-prep-invalid-halt-1794148950439-2324631.log |
| Regression | `check suites: 0` | 0 | implementation/check-suites-1794148956575-2326647.log (201 pass / 0 fail across both touched suites) |
| Configured checks | `akrogon verify` | green | `verify leaf 9b79ac3695...` green |

Wall time: each criterion check under 1s of test time; suites run 3.14s; `akrogon verify` ~4 min.

## Known limitations

- `dilutor_choice`, display and chrome repair envelopes are not schema-validated (design exclusion).
- A stale prep field outside the projected set now halts the run by design (criterion 4); the repair loop cannot re-dispatch until the stale field is removed. Recorded in plan.md notes.
- The criterion-5 reject case was green at planning (the guard already existed); it is regression coverage, not a fixed defect.

## Unverified criteria

None. All five done-criteria have green proofs on the committed head.

## check.fix, 2026-11-08 — red merge handoff

Prior reviewed base: `654ed8b6a2d920d8d03204aa5ca57e1d715e2786`. Prior reviewed head: `9b79ac3695544d5544bd6db3e5a2387c1eadb225`.
Handed-off base (post-rebase): `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`. Handed-off head: `da9092d74c68b304232f199ec2a0f317a70ab1f8`.
Input: B's `### Red merge handoff` in review-B.md. Refresh: `git fetch origin` — origin/main still `03d6c3fa78`, worktree clean, no rebase needed.

Rejected merge run: `akrogon verify --attempt 91bc3757-8de6-4b38-820e-818b1e42db0f` run `8e99a1d6-2c60-4426-aa3d-0cc3b0e1ad99`, head `da9092d74c68b304232f199ec2a0f317a70ab1f8`, target `03d6c3fa786c6e6f1c74d55c8e237c420a9f913a`, configured command `bun run framework:verify`. Failing output in `test:remote-image`:

```text
test:remote-image | [FAIL] no network attempts during build: GET /; GET /
test:remote-image | remote-image: 1 assertion(s) failed
```

Reproducing command (narrowest, recorded by B): `bun run test:remote-image` = `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`.

Reruns on the unchanged handed-off head `da9092d74c68b304232f199ec2a0f317a70ab1f8`, cwd worktree:

- `check checkfix-remote-image: 0` → implementation/check-checkfix-remote-image-1794150466410-3845567.log
- `check checkfix-remote-image2: 0` → implementation/check-checkfix-remote-image2-1794150485316-3855536.log

Both exit 0, all assertions pass. The trailing `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` in each log is the proxy control's own child run: `proxy-control.js` injects a build-time fetch that must be refused, asserts `run.js` exits 1 and itself exits 0 — expected output, not a rerun failure.

Disposition: `inconsistent`. The proxied-build request capture is nondeterministic (the rejected run caught `GET /; GET /`; B's earlier verify caught `CONNECT cdn.shopify.com:443`; the same command exits 0 twice on the identical head). No remote-image, fixture, runner or leaf file is involved; the leaf diff is five write-satellite-content files and B's conflict resolution joined main's withdrawn-link halt inside the same try.

No code or test changes this pass (nothing to repair; check.fix adds no commits). No done-criterion proof inputs changed since their green runs on this leaf.

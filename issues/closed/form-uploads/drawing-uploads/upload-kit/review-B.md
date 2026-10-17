# Review B: upload-kit

Date: 2026-10-15
Phase: check.review (initial, blind)
Base: 28d1f011c533ef9cd30bf86c6ecb561652dc11db
Reviewed head: 5fede81364f5442f8a79f84f29f84c556955cbc8
Verdict: fix

## F1 — Fix: inherited properties bypass the extension allowlist

Location: `.claude/skills/dev-cf-workers-deploy/kit/upload-worker.mjs:69-72`.

Realistic source: the public upload POST accepts an untrusted URI-encoded filename in `x-file-name`. A caller can send `drawing.constructor` or `drawing.__proto__`, the site's Origin, and nonempty raw bytes. The design explicitly treats Origin as a browser filter, not authentication. Both names survive `safeFileName`; their extensions index inherited properties of the ordinary JSON object `settings.types`.

Trace: request header → `decodeURIComponent` → `safeFileName` → extension → `settings.types[extension]` → truthiness check passes → `r2.put`. `constructor` yields a function and `__proto__` yields an object, neither a server-selected MIME string. With the standing-design fake-binding boundary, both POSTs return 200 and issue a link whose GET returns 400 because `KEY_PATTERN` permits only own allowlist entries. Real R2 receives invalid metadata rather than the required refusal. No claim about real R2 coercion or exception behavior is needed to establish the broken allowlist.

Consequence today: attacker-controlled disallowed extensions reach storage with invalid Content-Type metadata instead of being refused. The fake-binding contract also reports successful uploads with unusable download links. This violates brief done-criterion 2 (disallowed extension refused), What's server-chosen Content-Type, and plan D8. The existing `.exe` case does not catch inherited properties.

Required repair: check membership in the settings object's own extension entries before reading the MIME value, and add a reproduction test at the existing fetch/fake-R2 boundary proving these requests are refused without calling `put`.

Probe: `akrogon run-check --name 'upload-kit-B-allowlist' -- bun -e '<inline fetch probe>'`, run `efd35e05-e887-4399-9939-4234a1f908b9`, exit 0. The probe imports the actual Worker/settings, supplies allowing limiter fakes and a recording R2 `put`, POSTs `drawing.<extension>` with the site's Origin and raw body, then GETs returned links. Recorded output:

```json
{"extension":"exe","uploadStatus":415,"r2PutCalls":0,"metadataType":""}
{"extension":"constructor","uploadStatus":200,"r2PutCalls":1,"metadataType":"function","downloadStatus":400}
{"extension":"__proto__","uploadStatus":200,"r2PutCalls":1,"metadataType":"object","downloadStatus":400}
```

The inline probe can be replayed from the worktree:

```sh
akrogon run-check --name 'upload-kit-B-allowlist' -- bun -e '
import worker from "./.claude/skills/dev-cf-workers-deploy/kit/upload-worker.mjs";
import settings from "./.claude/skills/dev-cf-workers-deploy/kit/upload-settings.json";
const origin = "https://site.example";
for (const extension of ["exe", "constructor", "__proto__"]) {
  let puts = 0;
  let metadataType = "";
  const env = {
    ASSETS: { fetch: () => new Response("assets") },
    [settings.r2Binding]: { put: async (key, bytes, opts) => { puts++; metadataType = typeof opts.httpMetadata.contentType; } },
    ...Object.fromEntries(Object.values(settings.rateLimits).map(({ binding }) => [binding, { limit: async () => ({ success: true }) }]))
  };
  const response = await worker.fetch(new Request(origin + settings.uploadPath, { method: "POST", headers: { origin, "x-file-name": encodeURIComponent("drawing." + extension), "cf-connecting-ip": "1.2.3.4" }, body: "drawing bytes" }), env);
  const result = await response.json();
  const download = result.url ? await worker.fetch(new Request(result.url), env) : null;
  console.log(JSON.stringify({ extension, uploadStatus: response.status, r2PutCalls: puts, metadataType, downloadStatus: download?.status }));
}
'
```

## Verification and scope

- Read brief, design, plan, implementation report, ponytail guidance, reference index, skills AREA, deploy SKILL and quickref. Debate is off, so no positions/rebuttal artifacts are expected. No peer review was read.
- Reviewed all three changed files. No AREA.md changed. No documented behavior changed: the new kit is inert until later leaves integrate it, and the existing deploy docs describe current deploy actions.
- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0 before the dependency-using probe.
- Current-head criterion run: `akrogon run-check --name 'upload-kit-B-criteria' -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts`, run `83a4bc84-a211-45bb-b3ad-ddfdf718fee3`, exit 0, 25 pass, 0 fail, 59 expectations. Uses the exact command named by the plan, after the latest test/helper changes.
- Reused A's reported green `akrogon verify` on the reviewed head and inspected `implementation/check-cheap-1792097642512-3330807.log`. No code changed and no concern requires repeating that full check. The earlier red lint run was repaired before this green run. No tests or runner configuration were skipped, filtered or disabled by the diff.
- Planning's module-not-found red run supplies fail-before evidence for the new module. The added tests exercise the actual fetch implementation with fake external bindings, not a mocked unit under test. F1 identifies a reachable failure the existing suite misses.
- No live mutation, credentials, fixture cleanup, or operator action is needed. No code edits or commits made during review.

## Test-Change trailers

Path classification checked against `/home/ivan/Work/infra/akrogon/src/test-files.ts`; the test file matches its `test` segment rule. Target is the base above.

1. `1320ed21e75dcccdc08a1accccd77167254b21fa`:
   `Test-Change: .claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts corrected a wrong expectation in the planned criterion-3 test: the shared limiter fake recorded keys from all three bindings, so the site key 'site.example' failed the per-IP assertion; real output showed received 'false' with 24 other tests green — each binding now gets its own fake, no existing expectation changed`
   Accepted. Inspected the diff and the recorded 24-pass/1-fail run in `implementation/check-upload-kit-tests-1792097496902-2658830.log`. The shared fake mixed site and IP calls, contradicting D3's distinct binding keys. Separate fakes preserve the criterion and strengthen the IP assertion rather than hiding product failure.
2. `5fede81364f5442f8a79f84f29f84c556955cbc8`:
   `Test-Change: .claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts biome lint/useIterableCallbackReturn error on the forEach mock-restore callback and noNonNullAssertion warnings; braces around mockRestore and optional chains replace stored!, no expectation changed`
   Accepted. The diff changes cleanup callback syntax and stored-object access syntax only. Existing presence, metadata and response assertions remain. The required lint run was red before the fix and the reported verify is green afterward. B's fresh criterion run covers the final test contents.

No other Test-Change trailers occur in base..HEAD. The initial test-file addition does not modify an existing test file.

## Nits and operator actions

None.

## 2026-10-15 check.repair

Starting head: `5fede81364f5442f8a79f84f29f84c556955cbc8`.
Repaired head: `6d1241b86fead995a6015f3935b5a88716272920`.

Read both initial reviews. A has no blocking finding; B's F1 is the only Fix. No locked decision, test-expectation correction, widened live action, missing proof machinery, or operator action is involved. No items are handed to A. B retains no reusable Nit requiring a lesson entry.

F1 repaired in two commits:

- `487def2f6f06cd7902168c30d7570c72c497f23a`: one reproduction test exercises the real fetch boundary with `drawing.constructor` and `drawing.__proto__`, requiring `[415, 415]` and an empty fake R2. Its Test-Change trailer cites the public x-file-name source and F1. Existing assertions and fixtures are unchanged.
- `6d1241b86fead995a6015f3935b5a88716272920`: `Object.hasOwn(settings.types, extension)` now rejects non-allowlisted properties before reading Content-Type. This uses the native ownership check and preserves the JSON settings contract and existing error response.

Setup ran under the configured install lock before proofs. No Cloudflare API or binding contract changed. The workers-best-practices skill's runtime guidance was read; the brief's fake-binding proof design remains authoritative.

Fail-before proof: `akrogon run-check --name 'upload-kit-B-F1-red' -- bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/upload-worker.test.ts`, run `e17b100a-9574-48b7-a786-bc1dff7f5b93`, exit 1 on the original Worker plus the reproduction test:

```text
expect(statuses).toEqual([415, 415])
Expected: [415, 415]
Received: [200, 200]
25 pass / 1 fail / 60 expect() calls
```

Pass-after proof: same test command, run-check name `upload-kit-B-F1-green`, run `222698ff-9cc8-4a65-b9ea-d16347e7dcd2`, exit 0. Final committed-head proof: same planned test command, run-check name `upload-kit-B-repaired-criteria`, run `94e19d7e-e9a9-4450-869a-3f5f6fe4e53b`, exit 0:

```text
(pass) inherited type-map properties are refused without writing to R2
26 pass / 0 fail / 61 expect() calls
```

All five done-criteria proofs were rerun because the Worker changed. A's original 25 tests, which B did not write, pass alongside the reproduction on the committed repaired head. The existing round-trip, byte-cap, Origin, method/path, rate-limit, retention and no-log checks remain intact. `git diff --check` passed and the worktree is clean after the two repair commits.

Required verification: `akrogon verify`, run `9db32165-10fb-47d7-852a-4155f7b2d547`, exit 0 on `6d1241b86fead995a6015f3935b5a88716272920`:

```text
verify cheap: 0 implementation/check-cheap-1792097829838-209522.log
verify leaf 6d1241b86fead995a6015f3935b5a88716272920: green
```

No merge_checks were run. F1 is resolved; no open Fix, operator action or handoff remains. Ready for merge.

## 2026-10-15 merge

Attempt: `46449fa8-6a74-48bf-b16b-243ffb461048`, applied memberless top.
Built on: `efb654cb7efd57fe2f6f46929003f6652df19ec3`.
Tested top: `53a93507b89424e4944dbd2e598c2748d3634c34`.
Prior repaired head: `6d1241b86fead995a6015f3935b5a88716272920`.

The command already applied the rebase. B fetched nothing, rebased nothing and committed nothing during merge. Worktree is clean, HEAD matches the handed-off top, and `git diff --check` passes.

Computed `git range-diff 28d1f011c533ef9cd30bf86c6ecb561652dc11db..6d1241b86fead995a6015f3935b5a88716272920 efb654cb7efd57fe2f6f46929003f6652df19ec3..53a93507b89424e4944dbd2e598c2748d3634c34`: all six commits are unchanged (`=`), including the regression test and allowlist fix. No conflict resolution changed reviewed behavior.

Read the drawing-uploads ISSUE, form-uploads EPIC and their available leaf briefs for completion context. Other drawing-uploads leaves remain unimplemented, so this merge does not itself complete that issue or epic. No external proof fixtures or live mutations are involved beyond the command-owned repository push.

Full merge verification started with `akrogon verify --attempt 46449fa8-6a74-48bf-b16b-243ffb461048`, run `8375d842-f21c-49be-87f3-a07750e74877`.

Result: exit 0, `verify merge 53a93507b89424e4944dbd2e598c2748d3634c34: green`. Full configured merge command passed; output is saved in `implementation/check-verify-1792098491544-1866457.log`. Setup also passed in `implementation/check-setup-1792098118631-1866457.log`. No advisory commands are configured.

`akrogon phase upload-kit merged --slot B --check --attempt 46449fa8-6a74-48bf-b16b-243ffb461048` returned `ok`, accepting the green receipt and Test-Change trailers for the tested top.

`akrogon phase upload-kit merged --slot B --attempt 46449fa8-6a74-48bf-b16b-243ffb461048` exited 0 and printed `moved merged` and `deployed efb654cb7efd..53a93507b894`. The tested head was pushed and the leaf reached merged. No issue-complete or epic-complete line was printed, so no completion broadcast is due.

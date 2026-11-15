# Review B: recorder-local-probe

Date: 2026-11-13. Phase: check.review. Verdict: ready.

Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`.
Reviewed head: `ab87e03ee8307a0f6e9da8656e10c105fe79a1a7`.
The implementation report names `d5159e1f78a67aa02764cb7bf2760b4d8648d1e0`; the subsequent commit changes only commit metadata. Both heads have tree `8fc0a6b59f0fcd6779e814c0500b0e35edf8a534`, so the earlier green evidence still covers every reviewed file and dependency.

## Findings

No Fixes or Nits. No operator actions.

The request handler ignores only targets starting with `/` whose Host exactly equals either allowed address with the server's bound port. Its reporting callback receives method, target, Host, User-Agent and remote port. Both current callers supply that callback. Other requests retain the counted log entry and 502 response. CONNECT retains its separate counted handler. `run.js` still points the build's proxies at this listener and fails on any counted entry after closing it. The accepted cost and HTTP/1.1 missing-Host exclusion match the design.

The raw-socket test exercises both allowed addresses, verifies each report's fields, and checks the five required counted request shapes. The package chain includes the test between the unchanged planted-fetch control and clean build. No planned test or runner was skipped, filtered or disabled. Existing build assertions and fixture expectations are unchanged.

## Verification evidence

Read the brief, locked design, plan, implementation report, skill references, reference index, skill entry page, skills area page and testing guide. Reviewed all four changed files and all three commits independently, without reading the peer review.

- Criterion 1: reviewed `probe-ignore.js` assertions and the saved green implementation run. To complete the deliberate-break evidence for this outcome, copied the current test and recorder into a temporary directory and disabled only the ignore condition. The unchanged test failed at `self-addressed probe was counted: GET /probe-127`, `1 !== 0`. The temporary directory was removed in `finally`; the worktree was untouched.
  `check review-probe-ignore-count-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/recorder-local-probe/implementation/check-review-probe-ignore-count-break-1794602411425-3383630.log`
  This is an intentional diagnostic red on a broken copy, not a failing check on the reviewed head.
- Criteria 1 and 2: reran the current raw-socket test after that diagnostic; all assertions passed.
  `check review-probe-ignore-current: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-review/recorder-local-probe/implementation/check-review-probe-ignore-current-1794602417031-3385330.log`
- Criterion 2 deliberate break: read back `implementation/check-plan-probe-ignore-deliberate-break-1794602196164-3321599.log`. Ignoring all path-only requests fails at `request was not counted: GET /other-host`, `0 !== 1`.
- Criterion 3 and chain wiring: read back `implementation/check-impl-test-remote-image-1794602272992-3347615.log`. `bun run test:remote-image` exited 0. The planted-fetch control recorded `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`, checked the expected child exit 1, and passed. The raw-socket test then passed, followed by the clean build's `[PASS] no network attempts during build` and final success.
- Required checks: verify receipt `541e94d9-63cf-46e2-85ec-329b0a96435d` records the reported implementation SHA and identical reviewed tree, setup, and configured `cheap` command, with status 0. Read back `implementation/check-cheap-1794602311474-3358181.log`; the completed run is green. The check command and its configuration are unchanged. No full-suite rerun was needed. Merge checks were not run during review.

All cited check logs were read through `akrogon log`. The implementation proofs ran after the last content change to their test, recorder, wiring and package chain. No proof-command correction or known-red judgment applies.

## Test-Change trailers

Path rule inspected: installed akrogon `src/test-files.ts`, which matches files under a `test` path segment. Trailers in `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7..HEAD`:

- `d5159e1f78`: `Test-Change: .claude/skills/dev-build-astro/test/remote-image/run.js recorder extraction to recorder.js per plan D1; no existing expectation changed`
  Accepted: plan D1 explicitly requires the listener extraction. The diff preserves the existing build gate and all downstream expectations.
- `ab87e03ee8`: `Test-Change: .claude/skills/dev-build-astro/test/remote-image/recorder.js new module holding the listener and its classification per plan D1; no existing expectation changed`
  Accepted: plan D1 owns the new module. This is an additional citation in an empty commit, not a changed existing expectation. The new `probe-ignore.js` test requires no existing-expectation citation.

## Documentation and operation audit

No documented behavior changed. The opened skill entry, area page and testing guide contain no claim about this listener's request classification. No AREA.md, index pointer, lesson line, check configuration or unrelated code changed.

`grants: []`, no required environment names, no paid or outside stage, and no covered operation launched. The six earlier completed check logs match the six corresponding check-start/check-end timing pairs. The two review runs also produced completed check lines and logs. No abandoned capture, unexplained activity, overrun, retained resource or cleanup blocker was found. No reusable Nit remains to record.

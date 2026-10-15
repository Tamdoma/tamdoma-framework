# Merge verify comparison — first run

Attempt: `3f9851ac-d087-4d2f-85da-8c98315ea93b`
Leaf revision: `63fab20bf284f605d62bbf037aae9fdb8f789a55`
Counterpart/batch base: `adee5774a722a3e95ffc48cd08021b114ba41fa3`
Cwd: `/home/ivan/.akrogon/worktrees/framework/schema-capture`
Scope: full configured verify command, no filters.
Material conditions: same host, Bun/configured setup, concurrent leaf load and configured check admission. No code or environment changes between runs.

Command and arguments:
```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

First run: complete, exit 1, run `8d38f964-9cfc-4ba9-af6a-b14e58b6fb4f`, 432289 ms.
Log: `implementation/check-verify-1791956997234-3643626.log` (and `implementation/merge-3f9851ac-verify.log`).
Failing unit: test:playback-probe / pause persistence observes the page re-entry callback inside the window. Output: `error: click did not pause the video`; test fail after 41607.93ms. Full verify:core and verify terminate exit 1.

Attribution: stack diff changes only seo-spider integration, SEO subroutine prose, and crawl/recording fixtures. Playback unit and its browser helper are unchanged and have no plausible dependency on those changes. One identical full-command retry is authorized by the merge comparison rule.

Retry: not yet completed. Counterpart: not run. Unit disposition pending; not a base-defect claim.

## Retry result

Identical full command, same cwd, scope and material conditions; no code/configuration changes. Complete, exit 0, run `57447038-c240-44ed-90f6-bc6065a5da34`, 487275 ms. Log: `implementation/check-verify-1791957567918-857853.log` (and `implementation/merge-3f9851ac-verify-retry.log`). The previously failing playback unit passes. Unit disposition: **inconsistent**. No base run is needed under the green-retry rule, and no base-defect claim is made.

# Design: dedicated-profile

## Binding decisions, verbatim

### browser-core-runtime/forks/dedicated-profile.md · Taken
Operator 2026-09-18, verbatim: "4a - I just want to make sure that Chrome is not blocking this and is not sending the pop-up to allow for automated control. It needs to be automatic." Missing directory: Chrome creates it on launch. Locked, corrupt or unreadable: error naming the directory. Foreclosed: throwaway empty profile on any failure.
Condition carried into the leaf (B, round 3, Chromium source read 2026-09-18): `--remote-debugging-port` starts CDP in default mode with no per-connection approval (remote_debugging_server.cc:332-364); the approval dialog belongs only to the chrome://inspect auto-connect route. The "controlled by automated test software" infobar appears only with `--enable-automation` (infobar_utils.cc:89-92,184-192), which `launchBrowser` does not pass, and it has no buttons. Connector doc `browser-automation.md:30` claiming an Allow click per tab is wrong for this path and is corrected in the leaf. Enterprise policy can disable remote debugging; that is an error, not a fallback.

### browser-core-runtime/forks/attach-or-launch.md · Taken
Attach only to browser-core's own instance on the dedicated directory, else launch there. Personal-profile scanning at cdp-core.mjs:245-278 is deleted.

Carries: Chrome 136+ requires a non-default user-data-dir for remote debugging; Google may refuse sign-in under automation; Chrome Sync does not carry site logins.

Excluded here: install story and daemon ownership (in-repo-adapter), policy exception (policy-segments).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: the live zero-click run is the evidence, with Chrome version recorded; unit test on the flag set; negative tests on locked and corrupt directories. Agent-owned. Signing the dedicated profile into sites is an optional per-machine human step owned by the operator and is not a prerequisite for this leaf.

## Leaf architecture

Owned surfaces: `.claude/browser-core/scripts/cdp-core.mjs` (:245-278 deleted, :326-353 attach-or-launch, :364-390 pin binding, :446-520 launch, :2227 and :2483 messages (B)), `.claude/browser-core/tests/`, `.claude/skills/_shared/subroutines/connectors/browser-automation.md:30` and the `dev-cf-workers-setup` copy, `.claude/docs/browser-default.md` prerequisites paragraph.

Interfaces: `CDP_PROFILE_DIR` env override, default `~/.tamdoma/browser-core/runtime/browser-profile`; launch flag list above; error shape `{code: 'profile-unusable', dir}`; (B) pin record `{profile_dir, port, host, adapter_path}` checked on every attach.

Exclusions: no personal-profile attach, no fallback profile, no `--enable-automation`.

Dependencies: none. Independent of in-repo-adapter (different code regions; the later to land rebases).

Credentials: none required. Optional: `CDP_BROWSER_BINARY` to pick the browser binary.

# Dedicated signed-in profile

## Question

Q4 Which user-data-dir does browser-core always use, and what happens when that directory is missing versus locked, corrupt or unreadable?

### Carries
- Operator 2026-09-18, verbatim: "5 - What I actually want to do is to create a separate profile that is actually logged in, that runs this by default. Is that possible? I would put a unique email and create a unique Chrome profile where browser-core would alway run. If that profile is not available for any reason on the consumer's PC, then open an empty new profile."
- Taken `forks/payload-source.md` (in-repo adapter, daemon ownership rule, stale-UUID fix). Related: `forks/attach-or-launch.md`, `forks/policy-identity.md` Q4.
- Chrome 136+ ignores `--remote-debugging-port` on the default user-data-dir (Will Harris, developer.chrome.com/blog/remote-debugging-port).

## Findings

- (both) Possible. A separate `--user-data-dir` is exactly what Chrome 136+ requires for CDP, and signing into an account inside it does not make it the default directory. `launchBrowser` (cdp-core.mjs:471-478) already takes `CDP_PROFILE_DIR` or `<runtime>/browser-profile`, creates it, and passes `--user-data-dir`. Chrome initialises an empty profile in a new directory, so "empty new profile when missing" is the same launch path, not a fallback branch.
- (A) Discovery (cdp-core.mjs:245-278) still scans personal Chrome/Brave/Edge profiles and a shared runtime pin. "Always this profile" means: resolve the dedicated directory first; if its own DevToolsActivePort is alive, attach; else launch on it; never scan other profiles. This also settles `attach-or-launch.md`: attach only to browser-core's own instance.
- (B) Chromium forbids two running instances sharing one user-data-dir (chromium.googlesource.com docs/user_data_dir.md). Missing is therefore different from locked, corrupt or unreadable.
- (B) An email is an account identity, not a profile locator. Chrome Sync carries bookmarks, passwords and settings, not site login sessions (support.google.com/chrome/answer/165139). Each machine needs one manual sign-in.
- (both) Google may refuse sign-in in an automated browser ("This browser or app may not be secure", support.google.com/accounts/answer/7675428). Sign in once in plain Chrome on that directory without a debug port, close it, then let browser-core reuse it. Human-only prerequisite per machine, owner: operator. Use regular installed Chrome, not Chrome for Testing (Mathias Bynens, developer.chrome.com/docs/automation-and-testing/chrome-for-testing).
- (B, R4) Erroring on a locked or corrupt directory narrows the operator's "not available for any reason". Both readings are presented as options.

## Taken

## Taken
Operator 2026-09-18, verbatim: "4a - I just want to make sure that Chrome is not blocking this and is not sending the pop-up to allow for automated control. It needs to be automatic." Missing directory: Chrome creates it on launch. Locked, corrupt or unreadable: error naming the directory. Foreclosed: throwaway empty profile on any failure.
Condition carried into the leaf (B, round 3, Chromium source read 2026-09-18): `--remote-debugging-port` starts CDP in default mode with no per-connection approval (remote_debugging_server.cc:332-364); the approval dialog belongs only to the chrome://inspect auto-connect route. The "controlled by automated test software" infobar appears only with `--enable-automation` (infobar_utils.cc:89-92,184-192), which `launchBrowser` does not pass, and it has no buttons. Connector doc `browser-automation.md:30` claiming an Allow click per tab is wrong for this path and is corrected in the leaf. Enterprise policy can disable remote debugging; that is an error, not a fallback.

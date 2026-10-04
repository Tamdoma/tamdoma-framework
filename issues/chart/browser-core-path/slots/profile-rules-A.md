# profile-rules: slot A (2026-10-04, framework 14cd7b667, blepsis 90e325e)

## Evidence
- L4 already lives in blepsis. Default profile `<runtime>/browser-profile` (`cdp-core.mjs:283`). A port file outside the runtime is rejected (`:370`). CDP_HOST must be loopback (`:378`). `--port` must match the dedicated profile's port (`:476-483`). The only override is `CDP_PROFILE_DIR` (`:283`, SKILL.md:118).
- Chrome 136+ ignores `--remote-debugging-port` on the default user data dir (Will Harris, Chrome security, developer.chrome.com/blog/remote-debugging-port, 2025-03-17). Even a `CDP_PROFILE_DIR` pointed at the personal profile cannot give CDP on it.
- L3 is now the fallback-gate `ask` prompt on claude-in-chrome (fallback-gate 1a, 3a). The approval prompt is the explicit request. `browser-default.md:67-70` still says "explicit operator requests only" for chrome-cdp and claude-in-chrome.
- Seed urgency (logged-in research): the dedicated profile keeps logins after you sign in once (blepsis-repo cutover step 3).

## Round
### 1 · Does the framework add its own profile guard, or trust blepsis's built-in dedicated-profile rule?
- **1a (recommended)** Trust blepsis. It already rejects foreign ports and non-loopback hosts, and Chrome itself refuses CDP on the personal profile. The framework keeps no profile rule beyond the claude-in-chrome gate.
- **1b** The hook also blocks `CDP_PROFILE_DIR`, `CDP_PORT_FILE` and `CDP_HOST` overrides in Bash. That duplicates a guarantee blepsis and Chrome already give.
Pitfalls: a `CDP_PROFILE_DIR` pointed at a copy of the personal profile would carry cookies. Cookies are app-bound encrypted on Windows but not on Linux, so this is a deliberate act, not an accident.

L3 needs no question. The fallback-gate prompt is the explicit request, and `browser-default.md` is rewritten to say so (restatement).

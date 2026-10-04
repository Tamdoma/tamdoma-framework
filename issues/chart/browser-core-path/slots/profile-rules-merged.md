# profile-rules: merged (A: profile-rules-A.md, B: profile-rules-B.md), 2026-10-04
- Locks settle ownership (A,B): L4 lives in blepsis (`cdp-core.mjs:283,367-381,468-487`). L3 is claude-in-chrome behind the fallback-gate prompt.
- Chrome 136+ refuses CDP on the default personal data dir (Will Harris, developer.chrome.com/blog/remote-debugging-port, 2025-03-17) (A,B).
### 1 · Profile overrides
- **1a (recommended) (A,B)** No framework profile guard. blepsis owns profile binding and errors. Framework callers use `CDP_PROFILE_DIR`/`BLEPSIS_RUNTIME_DIR` only for dedicated automation dirs, including isolated measurement runs (`page-measure.mjs:253-295`) (B). Personal-tab requests go through the claude-in-chrome gate.
- **1b (A,B)** Block the override env vars in the hook (A), or permit a personal dir through blepsis (B). Duplicates guarantees, breaks isolated renders, or adds a second personal route.
- Pitfalls (B): the connector's foreign-port-file advice (`browser-automation.md:177-182`) is stale and is replaced in the 5a migration. `--port` is not permission to attach to any browser. (A) A copied personal profile would carry cookies. That is deliberate, not accidental.
- Restatement (A,B): `browser-default.md` L3 text is rewritten to name the gate.

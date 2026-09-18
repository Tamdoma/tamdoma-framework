# Review B: dedicated-profile

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65`
Reviewed head: `acf6fb15b`
Verdict: **nits**

## Criteria verification

1. Personal-profile scanning deleted (`devToolsCandidatePaths` → 2 owned paths). Attach bound to pin record verified against `{profile_dir}/DevToolsActivePort` + `probeCdpVersion` on every `getWsUrl`. Foreign/stale/mismatched pin → relaunch, never attach. Foreign `CDP_PORT_FILE`/non-loopback `CDP_HOST` → `incompatible_override`. Negative tests cover profile change, foreign adapter, stale pin, foreign port file, foreign host. ✓
2. Exact spawn arg list asserted including absence of `--enable-automation`. ✓
3. `ProfileUnusableError` names dir in message + `context.dir`; file and 0o000-dir cases tested; no throwaway profile. ✓
4. `browser-automation.md` prereq, `cdp-core.mjs` :2227/:2483, header comment, `browser-core.mjs` comment, `SKILL.md` env docs all corrected to measured behavior. ✓
5. Live run evidenced in report: Chrome 153.0.8010.47, clean-runtime `list_tabs` auto-launched, navigate+snapshot zero clicks, second op reused port 46571, personal Chrome untouched. ✓
6. `npm test` 169 pass 0 fail (2 skipped, parity fixtures absent). ✓

Blocking checks: `hooks:parity` 13/0, `contracts:verify` ok, `hooks:selftest` 1441/0 — all green at reviewed head.

## Findings

- N1 (Nit): `ChromeNotFoundError` and `devToolsCandidatePaths` are now dead production code — nothing in `scripts/` throws/calls them; only tests import them. Plan N4 sanctioned keeping `ChromeNotFoundError` exported; same logic extends to the candidates helper. Deleting both plus their tests would shrink surface, but no behavior is wrong.
- N2 (Nit): `daemon_start_failed` message at cdp-core.mjs:2227 reads awkwardly — it explains that no approval dialog exists rather than why the daemon failed to start. Cosmetic; criterion 4 only requires removing the false Allow claim.
- N3 (Nit): `getWsUrl` reads `launchedLines[1]` from the launch port file without a length check; a non-conforming `launchImpl` would yield `ws://host:port/undefined`. Internal contract only — production `launchBrowser` always writes both lines.

## Notes

- No AREA.md files in the diff; no area-path check owed.
- `render.mjs` untouched — it manages its own headless instance, correctly out of scope.
- Tests are real (http stub servers, temp fs, injected `launchImpl` seam); no mocks of the unit under test.

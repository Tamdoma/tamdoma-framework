# Merged notes: registry-env

## Shared facts

- A registry set outside committed project config (`NPM_CONFIG_REGISTRY`, `npm_config_registry`, `BUN_CONFIG_REGISTRY`, `$HOME/.npmrc` registry, `$XDG_CONFIG_HOME/.bunfig.toml`) rewrites tarball URLs whenever bun saves the lock. (B E6, C PA1-PX1)
- The consumer CI oracle does not catch it: plain `--lockfile-only` leaves a poisoned lock byte-identical. So it cannot fail the #316 CI step; the harm is wrong download URLs shipped silently. (B E7, C PA2) This corrects the carry from C's map rebuttal.
- The exposure predates this chart (today's rebuild path inherits env and reads disk config). (A,B,C)
- This machine, the only recorded updater host: no registry variable in env, `~/.npmrc` holds only a default-registry auth token line, no user bunfig, framework `bunfig.toml` has no registry key. (A, checked 2026-10-21, values not printed)

## Options

- O1 keep inheriting (A,B). Reason: the destination (CI lockfile step passes) holds either way; a shield is a new configuration policy with no failing case on record. B: staging and the final `runInstall` must share one policy, and committed files are not an inventory of CI config (private-registry routing, scoped auth, interpolated tokens). Cost: a host with a registry override can ship wrong tarball URLs, unchanged from today, wider under lock-shape O1.
- O2 targeted shield in `buildStagedLock` (C): strip the three registry variables, temp `HOME`/`XDG_CONFIG_HOME`, project config from HEAD committed bytes. Reason: the lock should be reproducible from committed files. Cost: a denylist, loss of `~/.npmrc`-only private auth (fails loud before writes), cold default cache, policy differs from `runInstall` (C Q2), unprobed system config paths (C Q3).
- Rejected by B and C: full isolation, `--registry` flag, strip env only, shield HOME only (C); infer CI env (B).

## Differences

- A,B: off this chart; record the exposure, no new mechanism. C: shield now because O1 widens exposure.

## Questions raised

- Should the post-staging `runInstall` share any shield? (B R2, C Q2)
- Is the URL poisoning worth its own report? (A)

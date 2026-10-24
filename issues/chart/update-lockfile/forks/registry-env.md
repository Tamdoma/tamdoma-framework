# Registry settings in the staged lock build

## Question

Q1. When `buildStagedLock` runs bun to write the consumer's `bun.lock`, should it shield that run from registry settings that consumer CI does not have (process env such as `NPM_CONFIG_REGISTRY`, user-level `~/.npmrc` or `~/.bunfig.toml`, uncommitted project `.npmrc`/`bunfig.toml`), or keep inheriting them as today?

### Carries

- Lock-shape fork: [lock-shape](lock-shape.md). Every update that plans a lock finishes it with the staged bun run, seed choice unchanged.
- C's rebuttal (`slots/map-rebuttal-C.md` D2, D4): a registry set only in the updater's environment rewrites every tarball URL whenever bun saves, so CI rewrites them back and fails. The exposure exists in today's rebuild path.
- Operator values: simplicity, function over form, removing over adding, systems thinking, speed and price.

## Findings

Notes: [B](../slots/registry-env-B.md), [C](../slots/registry-env-C.md), [merged](../slots/registry-env-merged.md), rebuttals [B](../slots/registry-env-rebuttal-B.md), [C](../slots/registry-env-rebuttal-C.md).

- Registry overrides (`NPM_CONFIG_REGISTRY`, `npm_config_registry`, `BUN_CONFIG_REGISTRY`, `$HOME/.npmrc` registry, `$XDG_CONFIG_HOME/.bunfig.toml`, project config) can rewrite public-registry-origin tarball URLs when bun saves; explicit local-registry URLs stayed. Result depends on seed entries and effective config. (B E5-E6, C PA1-PX1, B R1) bun 1.4.3, 2026-10-21.
- The demonstrated rewrite passes the CI lockfile check silently (plain `--lockfile-only` left the poisoned lock byte-identical). No reproduction ties registry overrides to #316. (B E7, C PA2, B R2)
- A poisoned lock fails a later cold-cache `bun install --frozen-lockfile` with ConnectionRefused, so the harm is real and deferred. (C rebuttal D2)
- The exposure exists today on the rebuild path. Under [lock-shape](lock-shape.md), bun saves only when the seed lock disagrees with the merged manifest (C D3: a consistent seed writes nothing), which is exactly the set of updates that today ship a CI-failing lock. (A)
- The recorded updater host has no registry override: no registry variable in env, `~/.npmrc` holds only a default-registry auth token line, no user bunfig, framework `bunfig.toml` sets no registry. Checked 2026-10-21 without printing values. (A) C D2: consumer hosts may differ; one host does not bound them.

## Taken

A's pick under autopilot, 2026-10-21: O1, keep inheriting the updater's environment and on-disk project config in `buildStagedLock`, as today.

- Reason: the destination, a CI lockfile step that passes, holds either way. The new saves lock-shape adds happen only on updates that today ship a lock CI rejects, so the trade is a loud CI failure for every host against a silent URL rewrite only on a host with a registry override, which none on record has. The shield would be a hand denylist of bun registry settings (the same class lock-shape removed), would drop the operator's own `~/.npmrc` auth under a temp `HOME`, leaves system config paths unprobed (C Q3), and adds a new configuration policy outside the reported failure.
- Rejected: O2 targeted shield (C), for the reasons above. Full isolation, a `--registry` flag, env-only or HOME-only stripping, and inferring CI config, as both peers rejected them.
- Standing dissent (C): this chart widens a known silent-corruption path and should own a mitigation or explicit operator acceptance; staging and `runInstall` need not share one policy; committed files are the right reference for staged bytes. Recorded for the operator under the chart's Autopilot section.

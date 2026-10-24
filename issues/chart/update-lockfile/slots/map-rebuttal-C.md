# Rebuttal C: update-lockfile merged map

Disagreements only.

## D1: O1 does not remove the field list

Merged O1 claims "no field list exists to go stale" while keeping today's seed choice. Seed choice is the `depFieldsOf` comparisons at `root-files.ts:618-630`. O1 removes the list from the consistency question only. A future resolution-changing field the list misses still picks the HEAD seed on the keep rule, staging then re-resolves from consumer pins, and the release's pin changes in the incoming lock are silently dropped. That contradicts the binding point "incoming carries release pin changes". Evidence: practitioner, `.claude/skills/admin-factory-update/scripts/root-files.ts:567,612-630`, read 2026-10-21. O1's real claim is narrower: CI consistency no longer depends on the list. Pin provenance still does.

## D2: O1's stated cost misses registry-env rewriting, and the binding points are incomplete

Merged dismisses A's tarball-URL rewrites as "consumer CI would do identically". True only for committed config. Staging inherits the updater process environment (`buildStagedLock` spawn has no `env` option, `root-files.ts:722` section) and reads `.npmrc`/`bunfig.toml` from disk whether committed or not (`diskText` in `run-factory-update.ts`). CI has neither the developer's env nor an uncommitted `.npmrc`. Probe (better-than-training, fresh /tmp copies of framework `package.json`+`bun.lock`, bun 1.4.3, 2026-10-21, dirs deleted): with a save forced by a trusted change, `NPM_CONFIG_REGISTRY=http://127.0.0.1:9/` alone rewrote all 742 tarball URLs (2971 diff lines); a project `bunfig.toml` registry did the same; with no save needed, bun changed nothing. So any staging save under a locally-set registry produces a lock CI rewrites back and fails. This exposure exists in today's rebuild path, O1 widens it to every planned lock that needs a save, and no merged option or binding point mentions stripping registry env (`NPM_CONFIG_REGISTRY` and bun equivalents) in `buildStagedLock`. Until that is decided, the agreed CI-oracle proof can pass locally and fail in CI for an environment reason, under O1 and O3 alike.

## D3: "Case A fixture must kill the registry another way" is unproven

Merged states O1 breaks Case A because its dead-port `.npmrc` rewrites tarball URLs. URL rewriting only happens when bun saves. Probe above: a complete seed lock with only non-lock changes (Case A's script-only shape) exits "no changes" and writes nothing, dead registry or not. Merged gives no measurement that bun saves under Case A's staging conditions, so the fixture-change cost is asserted, not measured. It may pass unchanged under O1. Evidence: better-than-training, same probes as D2, 2026-10-21. This cuts against my own O3 preference too: the offline objection is answered for complete seeds, as merged says. The remaining O1 objection is D2, not network access.

## D4: O1 versus O2/O3 is not the only open fork

Per D2, registry-env sanitization in `buildStagedLock` is a second fork, independent of lock-shape: strip registry-bearing env vars for staging runs, or inherit them and accept environment-dependent locks. It affects the destination directly because a trusted-only rebuild under O3 hits the same staging save. Evidence: practitioner (`root-files.ts` `buildStagedLock` spawn, read 2026-10-21) plus D2 probe.

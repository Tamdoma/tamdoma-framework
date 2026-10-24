# Rebuttal C: registry-env merged notes

Disagreements only.

## D1: "Off this chart" does not hold, because this chart widens the exposure

Merged puts A,B at "off this chart; record the exposure" while its own O1 cost admits "wider under lock-shape O1". The widening is this chart's own Taken decision: every lock-planning update now finishes through `buildStagedLock`, so saves that cannot happen today (a trusted-only change currently keeps HEAD bytes and never runs bun) become new saves exposed to host registry settings. A change that widens a known silent-corruption path owns the mitigation or an explicit operator acceptance of the widening, not a chart-external record. Evidence: practitioner, `forks/lock-shape.md` Taken (always finish with the staged run) and `root-files.ts:618-630` (today's keep rule never runs bun), read 2026-10-21.

## D2: "No failing case on record" and the clean-host check carry little weight

Merged O1 rests on no failing case and this machine being clean. Two problems. First, the harm is silent by merged's own shared fact (CI leaves a poisoned lock byte-identical), so no case would be recorded until a fresh install fails elsewhere, unattributed. Probe today (better-than-training, fresh /tmp copy of framework `package.json`+`bun.lock`, bun 1.4.3, deleted after): a lock poisoned to `127.0.0.1:9` URLs made a cold-cache `bun install --frozen-lockfile` fail with "ConnectionRefused downloading tarball", so the URLs in the lock are authoritative and the breakage is real, just deferred and invisible to the CI step. Second, `framework:update` runs in consumer repos on consumer hosts (operator tier: `INTAKE.md`, the #316 update commit landed in the consumer repo, read 2026-10-21), so an inventory of one host's current env does not bound the hosts that will run lock-shape O1.

## D3: Staging and `runInstall` do not need one policy

B's reason for O1 says staging and the final `runInstall` must share a policy. They do different jobs. Staging writes the bytes that get committed and shipped to every other machine. `runInstall` runs after those bytes are staged, frozen, and only populates local `node_modules`; the developer's local registry serving that install affects only their machine. Shielding the step that writes history while letting the local install inherit local settings is a consistent policy, not a split one. Evidence: practitioner, `run-factory-update.ts` update sequence (shared writes staged before `runInstall`, commit from the index), read 2026-10-21.

## D4: "Committed files are not an inventory of CI config" points the wrong way

B uses CI-side config (private routing, scoped auth, interpolated tokens) against HEAD-sourced staging config. Lock bytes can only change when bun saves, and the only save in this flow is the updater's staged run on the updater host. Whatever extra config CI holds cannot change the bytes of a field-consistent lock, per merged's own shared fact that plain `--lockfile-only` leaves such a lock unchanged. So CI's config inventory is irrelevant to the risk; the updater host's uncommitted settings are the whole risk, and committed files are exactly the right reference for staging. Interpolated tokens are unaffected either way under O2, which strips only URL-setting variables.

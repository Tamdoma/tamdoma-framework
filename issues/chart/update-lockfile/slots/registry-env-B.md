## Q1. Registry settings in the staged lock build

### Pick, reason and cost

Keep today's inherited process/user configuration and on-disk consumer project configuration for this leaf. The staged builder and final consumer installer should use the same effective registry settings. Neither the updater nor this fork has an authoritative description of the consumer CI environment, so it cannot identify settings “CI does not have” automatically.

This preserves the taken lock-shape contract and private-registry access without introducing a second configuration policy. Cost: registry differences between the updater and CI remain an operator/environment responsibility. The consistency claim must be scoped to matching effective Bun configuration. Inheritance does not guarantee identical output or successful downloads across arbitrary environments.

A registry mismatch is real, but “CI rewrites the URLs back and fails” is not yet established generally. My public-registry-seed probe wrote the override URL, then a second run with the public registry left those URL bytes unchanged. The retained wrong URL can still be an installation problem. Do not use lock byte stability alone to claim registry portability.

### Rejected options

- O1: Strip registry environment variables and isolate user configuration unconditionally. This can remove legitimate private-registry routing, credentials, certificates and scope settings that CI supplies through its own environment. It invents a public/default registry policy without an operator requirement. It also makes staging differ from the current final installer unless that installer changes too.
- O2: Copy only committed project configuration. Committed files are not an inventory of effective CI configuration. A project config can interpolate environment credentials, and an untracked project config can be the intended local installation setup. Silently dropping it changes existing behavior.
- O3: Strip a short list such as `NPM_CONFIG_REGISTRY` only. Other Bun environment variables, global config and project config still affect resolution. This creates an incomplete configuration isolation mechanism while retaining its incompatibility risk.
- O4: Automatically infer or reproduce the CI environment. CI secrets, generated configuration, job-specific environment and workflows outside this repository are not available inputs. That is a separate feature, not this lockfile correction.

### Evidence with tier, source and date

All reads and probes: 2026-10-21.

- E1 — operator: `issues/chart/update-lockfile/INTAKE.md`, Scope and imported #316. The destination is a consistent merged manifest/lock after the update. It does not authorize a new registry policy or specify the consumer's full CI configuration. Intake content retained from the opening map.
- E2 — operator/process record: `issues/chart/update-lockfile/forks/lock-shape.md`, Taken. The accepted design explicitly retains consumer `.npmrc`/`bunfig.toml`, uses staging before checkout and proves the consumer CI command. `forks/registry-env.md`, Question and Carries, raises environment isolation as a new decision.
- E3 — better-than-training, live source: `.claude/skills/admin-factory-update/scripts/root-files.ts:722`, `:727`, `:730`, `:738`. Builder copies project config and invokes Bun without an explicit replacement environment. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:641`, `:652`, `:965`, `:966` reads config from disk and runs the final install with inherited environment. Read relevant locations 2026-10-21; implementation details retained from the opening map.
- E4 — practitioner, official Bun docs: https://bun.sh/docs/pm/npmrc and https://bun.sh/docs/runtime/bunfig . Bun supports user/project configuration, registry environment variables, scoped credentials and environment interpolation. These sources describe the configuration surface. They do not establish which settings this consumer CI has.
- E5 — better-than-training, actual Bun 1.4.3 calls in fresh `/tmp/registry-env-b-*` directories, all deleted. Generated a real `left-pad@1.0.0` seed through the existing registry helper. With the local worker-registry seed, overriding `NPM_CONFIG_REGISTRY` or `BUN_CONFIG_REGISTRY` to synthetic `http://127.0.0.1:9/`, with and without project `.npmrc`, added changed trust metadata but did not replace the seed's local tarball URLs. All commands exited 0.
- E6 — better-than-training, actual Bun 1.4.3 calls, separate fresh scratch directories deleted. Generated a genuine seed from `https://registry.npmjs.org/` with the existing `genRegistryManifest` helper, then added `trustedDependencies: ["left-pad"]` to force changed metadata. Four separate settings, `NPM_CONFIG_REGISTRY`, `BUN_CONFIG_REGISTRY`, project `.npmrc` and project `bunfig.toml`, each pointing at the synthetic dead port, produced lockfiles containing that override URL. All four `bun install --lockfile-only --ignore-scripts` calls exited 0 with empty per-case caches. No home config or secret values printed.
- E7 — better-than-training, follow-up actual Bun 1.4.3 calls, fresh scratch deleted. Starting with the genuine public seed, the updater-like environment override plus trust addition changed the lock and saved the synthetic URL, exit 0. The subsequent lockfile-only run with `NPM_CONFIG_REGISTRY=https://registry.npmjs.org/` exited 0 and left the entire lock byte-identical, including the synthetic URL. This is a counterexample to a universal claim that CI restores registry URLs automatically. It does not establish behavior for every dependency shape or Bun 1.4.2.

### Pitfalls and what removes each

- R1: Treating tracked configuration as equivalent to CI. Remove the assumption by defining the verification environment explicitly, using matching effective configuration for update and CI-oracle fixtures.
- R2: Running staging with stripped settings but final installation with inherited settings. Keep the current shared inheritance. Any future isolation decision must cover both invocations as one policy.
- R3: Testing registry rewriting only with custom-registry seeds. Include a public-registry-origin seed in the synthetic override probe. Local explicit URLs and default-registry entries behaved differently here. Normal blocking checks can use a committed real capture if needed, without public network access.
- R4: Claiming URL stability means packages can be installed in CI. Retain the real final frozen installation and test fresh installation where registry portability is the claim. Lockfile-only accepts complete seed metadata even when saved download URLs point to a dead port.
- R5: Logs leak config credentials. Fixtures use synthetic values. Return status and boolean comparisons, never dump user config, inherited environment or complete real registry URLs.

### Questions missing from the fork

- Q2: What exact effective configuration is the consumer CI oracle expected to share with the updater? Does the requirement include successful installation under a different registry, or only manifest/lock consistency under matching settings?
- Q3: Can the claimed CI rewrite-back failure be reproduced using the actual Bun 1.4.2 command and a representative public-registry seed? My Bun 1.4.3 counterexample changes the risk from guaranteed CI diff failure to potentially retained, unusable download URLs.
- Q4: If registry isolation is required despite the compatibility change, must the final frozen install use that same policy, and which explicit consumer inputs supply private registry routing and credentials? Resolve that before planning isolation code.

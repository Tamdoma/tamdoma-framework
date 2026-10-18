# Leaf review B

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/el/`. Code paths are relative to the framework repository.

## F1. The prep move contradicts the copied mutation rule

`launch-inputs/launch-inputs/brief.md:5` moves all of `runPrep`, while `design.md:10` requires checks before the first mutation and says mutations do not move. EmDash prep writes the deploy config at `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2222` and evidence at `:2237`. Those writes therefore move too. This is a contract ambiguity, not an identified gate dependency: the EmDash prep branch at `:2153-2239` uses local inputs and makes no provider call, and its handoff at `.claude/skills/dev-build-emdash/scripts/launch-core.ts:577-605` uses no gate output.

Exact fix: clarify the Inputs Taken decision and its copied text to say checks precede the first **external** mutation, local prep config/evidence writes move before Access, and external mutations retain their order. State that the conversion-receipt validation moves but `commitExactFiles` at `launch-core.ts:637` stays after gate proof. This makes the proposed whole-prep move explicit without introducing a second validation implementation.

## F2. The build ownership excludes the caller that must supply SITE

`launch-inputs/launch-inputs/design.md:31` owns `buildEmdashProject` only. That helper receives just project root and build command (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2670`), so it cannot read the already-parsed `emdash.site_url`. The caller has that config at `:2778`, uses its URL at `:2797`, and invokes the helper without it at `:2805`.

Exact fix: include the helper signature and its `runEmdashBringUp` call site in owned surfaces. Pass the configured site URL into the helper and set it in the child environment there. Do not add another config loader or a global environment write to obey the current helper-only restriction.

## F3. The no-SITE build criterion needs a separate, controlled negative run

`launch-inputs/launch-inputs/brief.md:12` requires the repaired helper's real spawn to fail when given no SITE. But criterion 1 requires that helper to inject SITE even if the parent omits it. Also, absence of SITE alone is insufficient: `.claude/skills/dev-build-astro/test/emdash-kit/site/site-url.cjs:2` accepts `CF_PAGES_URL` or a file-supplied SITE. A normal repaired invocation cannot prove the stated negative.

Exact fix: make criterion 2 distinguish the successful real `buildEmdashProject` invocation from a deliberate-break run with the helper's SITE injection removed. Run that negative in an isolated fixture with SITE and CF_PAGES_URL absent and no env files copied or loaded. Require `SITE_URL_MISSING` from that negative, and retain the diagnostic recording for `require is not defined`. The configured URL must remain valid in the helper input so the negative tests the missing injection, not invalid configuration.

## F4. Moving the receipt block leaves an existing package-path refusal after Access

`launch-inputs/launch-inputs/design.md:10` includes package-path checks before mutation, but the owned move at `:31` only covers the conversion-receipt block. `.claude/skills/dev-build-emdash/scripts/launch-core.ts:626-630` checks that `packagePath` is a nonempty string and resolves it. The existing existence check is in `scripts/import.ts:196`, reached through `launch-core.ts:777` after gate opening, bring-up and claim. A valid receipt naming a missing package still leaves the gate open.

Exact fix: include reuse of the existing import package-existence check in the leaf scope and run it before `openGate`. Add a criterion-3 case with a structurally valid receipt whose package does not exist. It must refuse before any Access mutation. This needs no new package-content validation or import execution before the gate.

## F5. The production CSP proof has neither a specified runnable path nor a media assertion

`admin-csp/admin-csp/design.md:38` leaves criterion 4 to an unspecified preview or e2e harness. The existing wrapper test substitutes the entire upstream adapter (`.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts:58-76`), while e2e uses `startLocalEmDash`, which runs `astro dev` (`kit/emdash/local-dev.ts:82`). Core installs the admin policy only outside dev mode (`node_modules/emdash/src/astro/middleware/auth.ts:324`). Neither named test route currently proves criterion 4.

The input state matters too. Fresh DB state redirects admin requests to setup before auth supplies the admin CSP (`node_modules/emdash/src/astro/middleware/setup.ts:53-55`). A successful media response supplies the sandbox only after storage download (`node_modules/emdash/src/astro/routes/api/media/file/[...key].ts:78-104`). Merely requesting a media path, as `brief.md:13` permits, could prove only a missing-file response.

Exact fix: name the production build/serve commands, local bindings, fixture preparation and owning test in the design before transfer. Specify a real setup HTML response in uninitialized state, a real core admin-policy response in initialized state with its expected status and redirects not followed, and a successful response for a fixture object in local media storage whose sandbox CSP is preserved byte-for-byte. Use real core middleware and auth. Include the necessary test surface in ownership. If this requires a new runner rather than direct invocations using existing fixture helpers, make that runner a prerequisite under the standing design instead of leaving machinery creation implicit in this leaf.

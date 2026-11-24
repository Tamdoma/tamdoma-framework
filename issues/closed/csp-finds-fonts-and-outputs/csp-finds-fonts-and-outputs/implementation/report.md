# Implementation report — csp-finds-fonts-and-outputs

## Commits

- Base: `79ddb36cf2` (origin/main at implement time; refresh fetched and
  found the branch already on the tip — no rebase needed)
- Test commit (plan pass): `0058d6a77c test: CSP writer discovers font
  notes and owns fixed outputs`
- Head: `a792e7f68f feat: CSP writer discovers font notes and owns fixed
  outputs`

## Changed files and reasons

U1 (code):

- `.claude/skills/_shared/libraries/csp/discovery.ts` (new) — shared
  `discoverFontDeliveryNotes(project)`: returns `<project>/font-delivery.json`
  plus sorted `<project>/src/offers/<slug>/font-delivery.json` entries;
  readdir misses collapse to empty.
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` —
  dropped `Args.fontDelivery`, `outHeaders`, `outPolicy`, `FLAG_MAP`
  entries, `resolveOutput` and `ContributionInputs.fontDelivery`; added
  `REMOVED_FLAGS` checked before value handling (`removed flag <flag>`
  → exit 2); `collectContributions` iterates discovered notes; outputs
  fixed at `<project>/public/_headers` + `<project>/csp-policy.json`;
  writes `src/emdash/csp-policy.json` when `src/emdash/` exists.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` —
  dropped `--font-delivery` (REMOVED_FLAGS → exit 2); `hasInputs` counts
  discovered notes via the shared module.

U2 (callers):

- `phases/setup.md` — invocation drops all removed flags; prose names the
  two discovery locations and fixed outputs; EmDash second-run sentence
  replaced by the conditional `src/emdash/csp-policy.json` write.
- `phases/build-verify.md` — `font_delivery_path` input removed; CSP
  step names discovery instead of the flag; restore-on-dropped-source
  prose removed.
- `phases/post-build-gate.md` — freshness command drops the flag; prose
  names discovery.
- `libraries/csp-security-guide.md` — contribution list names
  `font-delivery.json` locations; sample invocation and `--out-*` prose
  replaced; freshness sample updated; EmDash line updated.
- Five blueprints (`website` x3, `landing-pages` x1, `global/_template`)
  — `font_delivery_path` binding removed from `development-build-verify`.
- `dev-cf-workers-deploy/scripts/deploy-core.ts` — remedy string is now
  the flag-free writer invocation (`--project <project>` only) with a
  comment noting the writer produces `src/emdash/csp-policy.json` itself.

## Done-criterion proof results (head a792e7f68f)

Criterion 1+2 — `bun test --isolate ./.claude/hooks/tests/csp-compiler.test.ts`
→ `check impl-csp-compiler: 0 implementation/check-impl-csp-compiler-1795355663833-3192161.log`
(36 pass / 0 fail: discovery grants root + offer origins, malformed note
exits 1 naming it, `_font-delivery.json` and non-discovery paths contribute
nothing, cwd-independent fixed outputs, conditional emdash copy, all three
removed flags exit 2 naming the flag).

Criterion 3 — observation sweep
`rg -uu -- '--font-delivery|--out-headers|--out-policy'` filtered to
exclude `recordings/` transcripts, `*.test.ts` rejection assertions,
fixture scripts, the two CLIs' own rejection/docs lines, and `issues/`:
empty output → `check impl-removed-flag-sweep: 0
implementation/check-impl-removed-flag-sweep-1795356406028-4122986.log`.
Blueprint binding + remedy halves proved by the green test files below.

Criterion 4:

- `bun test --isolate ./.claude/hooks/tests/csp-headers-freshness.test.ts
  csp-headers-region.test.ts csp-build-materialization.test.ts
  blueprint-phase-split.test.ts` → `check impl-csp-batch: 0
  implementation/check-impl-csp-batch-1795355667128-3193134.log`
  (54 pass / 0 fail).
- `bun run test:csp-spine` → `check impl-csp-spine: 0
  implementation/check-impl-csp-spine-1795355670228-3195325.log`
  (20 pass / 0 fail).
- `bun test --isolate --timeout 60000
  ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` →
  `check impl-write-profile-t60: 0
  implementation/check-impl-write-profile-t60-1795356366236-3988569.log`
  (55 pass / 0 fail, ~125 s).
- `bun test --isolate --timeout 60000
  ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` →
  `check impl-deploy-core: 0
  implementation/check-impl-deploy-core-1795356403132-4085791.log`
  (467 pass / 0 fail, ~34 s).

Also green: `bun run hooks:typecheck` (tsc --noEmit, no output).

## Verify

`akrogon verify --known-red` ran a full head verify on `a792e7f68f` →
`verify leaf a792e7f68fae9b36e548dbf983fa067c88813b0b: green`
(whole cheap suite; several minutes). No base pass was needed — the head
was green, so `--known-red` had nothing to compare.

## Inconsistent check record

`bun test --isolate ./.claude/skills/dev-build-emdash/test/write-profile.test.ts`
ran red twice under run-check with per-test `beforeEach/afterEach hook
timed out` failures (11 then 3 tests, different tests each run) while the
host load average sat at ~39 with heavy swap; one assertion failure in the
first run showed a partial fixture copy (ENOENT on fixture files), and the
leaf diff touches nothing the failing paths exercise (the file's only
writer call was already flag-clean at the test commit). Same command with
`--timeout 60000` on the same head: 55/0 green
(`check-impl-write-profile-t60-*.log`). Status: `inconsistent` —
environmental timeout flakiness; red logs kept:
`check-impl-write-profile-1795355965937-3197583.log`,
`check-impl-write-profile-retry-1795356188423-3717100.log`. `deploy-core`
was given the same `--timeout 60000` headroom preventively and passed at
default-speed.

## Known limitations / unverified criteria

None unverified. Preserved scope: `font_delivery_path` stays on
`phases/font-setup` and the `development-data-extraction-prep` route
bindings (design-stage note); `--embed` stays until csp-embed-notes; a
caller on an old checkout passing a removed flag gets exit 2.

## Count lines

`grants: []` — no paid, live or credentialed operation ran; no count
lines required.

# Plan: env-example-sources (slot A, plan.synthesis)

Base: 77f7d1c9b0c6591f6db916a5860e03c07ab436fc (worktree HEAD == AKROGON_BASE).
Design source of truth where it differs from the brief: brief item 1 says the pin test lives in
`deploy-core.test.ts` under the name "emdash env template carries all eight env names"; the design
says `deploy-core.test.ts`; live checkout confirms `deploy-core.test.ts:6432`. No conflict.

## Read-first

- `brief.md`, `design.md` (locked P1/P2/P3, catchers K1/K2, exclusions).
- `.env.example` — sections: EmDash agency note line ~31, `EMDASH_TOKEN` row ~58, Lens partner key ~65, Portal partner key ~74.
- `.claude/skills/_shared/libraries/secret-env/index.ts` — `FRAMEWORK_DEFAULT_SECRET_NAMES` (line 30).
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` + `verify-secret-env-index-shared.ts` — verifier takes repo root from `process.cwd()`, reads `argv` only for `--self-test`; `frameworkDefaultSecrets` is `Object.values(FRAMEWORK_DEFAULT_SECRET_NAMES)`; `LIVE_COVERAGE_EXPECTATIONS` is subset-of, so a third key passes without an edit.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` — `EMDASH_ENV_DOC_HINT` (line 139), halts at 151 and 342.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — pin test at 6432 inside the last `describe` block.
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` — hint assertions at 460 and 557.
- `.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts` — literal key at 288.
- `.claude/skills/dev-build-emdash/scripts/admin-session.ts` — literal key at 345, 347 (message text), 409.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-accounts.example.yaml` — the registry the verifier reads (K1 catcher).
- Standing design: `/home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md`.

## Decisions

- D1. Delete `dev-cf-workers-deploy/data/emdash-env.template` and the pin test "emdash env template
  carries all eight env names" in `deploy-core.test.ts` (the whole `test(...)` block at 6432-6446).
  Reason (deletion of a now-false expectation): the file it pins is deleted; coverage is replaced by
  the two catchers K1 (index verifier reads the shipped `deploy-accounts.example.yaml`) and K2
  (preflight catches a missing configured name or value), which are named in the design.
- D2. `EMDASH_ENV_DOC_HINT` becomes `" (values documented in .env.example)"`. Both halt sites keep
  the existing code and `env_var` context; only the constant text changes.
- D3. The two `expect(...message).toContain(" (values documented in .claude/skills/dev-cf-workers-deploy/data/emdash-env.template)")`
  lines (emdash-profile.test.ts:460, 557) are deleted; the code and `env_var` assertions beside them
  stay. Standing design: tests assert behaviour (code, env var), not a doc sentence.
- D4. `.env.example` EmDash note: the line `Names follow the accounts registry: <LABEL>_ matches the
  account's label.` becomes one sentence: `Names come from each account's *_env fields in deploy-accounts.yaml.`
- D5. `.env.example` "Per client site" gains, directly beside `EMDASH_TOKEN=`:
  `# Site admin passkey: written by the launch setup claim.` then `EMDASH_ADMIN_PASSKEY=`
  (empty value; "Per client site" is where the design places it, under "Per client site:" like EMDASH_TOKEN).
- D6. `FRAMEWORK_DEFAULT_SECRET_NAMES` gains `emdashAdminPasskey: "EMDASH_ADMIN_PASSKEY"`.
  Writer and reader take the name from it:
  - `setup-claim.playwright.ts` imports `FRAMEWORK_DEFAULT_SECRET_NAMES` from
    `../../_shared/libraries/secret-env` (same relative shape `admin-session.ts` already uses for
    `../../_shared/libraries/browser-owner/index.mjs`); line 288 becomes
    `[FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey]: JSON.stringify(savedCredential)`.
  - `admin-session.ts` same import; line 345 uses `readEnvValue(envPath,
    FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey)`; line 347 message interpolates the constant;
    line 409 uses the computed key. `EMDASH_TOKEN` at setup-claim.playwright.ts:287 stays a literal:
    the locked scope names only the passkey.
  - The doc comments at admin-session.ts:4 and setup-claim.playwright.ts:11 keep the literal name in
    prose; comments are prose, not a name source.
- D7. `.env.example` Lens section: delete `Used by mint-key, rotate-key, and the ensure-* provisioning commands.`;
  keep `issued via the partner bootstrap chain in integrations/lens/README.md.` Portal section:
  delete `Used by create-info-request and list-modules.`; keep `issued by the portal operator.`
- D8. Importer check (design "Open for the plan"): importers of `FRAMEWORK_DEFAULT_SECRET_NAMES` at
  base are `secret-env/index.ts` (definition) and `verify-secret-env-index.ts` (line 30, uses
  `Object.values` at line 179). A third key flows only into `frameworkDefaultSecrets`; no other
  behaviour changes.
- D9. No new test files, no new proof machinery. Every done-criterion proof is an existing runner
  (`bun run validators:verify-secret-env-index`, `bun run test:cf-workers-deploy`,
  `bun run test:emdash-launch`, `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts`),
  a grep, or a direct `bun` invocation of the product code; the scratch tree is temporary directory
  setup, which standing design counts as not-machinery.
- D10. Broken-run mechanics for criterion 1 (design C): scratch dir under `mktemp -d`, symlink
  `.claude` and `integrations` from the leaf worktree, write `.env.example` from the leaf head's file
  with the target row removed, `cd` there, invoke the verifier by absolute worktree path. Proven at
  planning: symlinks resolve and `FAIL env-example-drift` names the removed row (Evidence E1).

## Waves

Two units, disjoint owned paths, no shared test resource, no dependency. Wave 1 holds both (not
serial-solo; a serial-solo run happens only when every wave holds one unit).

### U1 (wave 1) — shared secret name and `.env.example`

Owns: `.env.example`, `.claude/skills/_shared/libraries/secret-env/index.ts`,
`.claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts`,
`.claude/skills/dev-build-emdash/scripts/admin-session.ts`.

Edits: D4, D5, D6, D7.

### U2 (wave 1) — template retirement and hint repoint

Owns: `.claude/skills/dev-cf-workers-deploy/data/emdash-env.template` (delete),
`.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts`,
`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`,
`.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts`.

Edits: D1, D2, D3.

## Done-criterion proofs

### C1 — index lists EMDASH_ADMIN_PASSKEY; verifier green at head, red naming it with the row removed

Decisions covered: D5 (row present + wording), D6 (name through the constant).

Proof commands (implement report shows both):
- `bun run validators:verify-secret-env-index` at the leaf head — exit 0.
- Scratch broken run: `scratch=$(mktemp -d); ln -s "$PWD/.claude" "$scratch/.claude"; ln -s "$PWD/integrations" "$scratch/integrations"; grep -v "^EMDASH_ADMIN_PASSKEY=" "$PWD/.env.example" > "$scratch/.env.example"; cd "$scratch" && bun "$OLDPWD/.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index.ts"` — exit nonzero, output must contain
  `missing from .env.example: EMDASH_ADMIN_PASSKEY` (shown verbatim in the report).
- Placement/wording evidence: `grep -n -B1 "^EMDASH_ADMIN_PASSKEY=" .env.example` shows the
  "written by the launch setup claim" comment and the `EMDASH_TOKEN=` row adjacent — the wording is
  a literal contract (brief names the sentence), so a text match is script-decidable; reviewer also
  reads the section.

Conditions traced (D5/D6 vs the criterion):
- C1a. The index must list the name the writer/reader use: the verifier reads
  `Object.values(FRAMEWORK_DEFAULT_SECRET_NAMES)` into `frameworkDefaultSecrets`; D6 adds the key
  there. Breaking case = constant present but `.env.example` row absent → env-example-drift names it.
  Case shown red at planning with `EMDASH_TOKEN` as the stand-in row (same mechanism: declared name
  missing from example). Evidence E1: `check plan-c1-scratch-break: 1
  implementation/check-plan-c1-scratch-break-1795003902695-485956.log`, log shows
  `FAIL env-example-drift ... missing from .env.example: EMDASH_TOKEN`. The real EMDASH_ADMIN_PASSKEY
  broken run is the criterion's own command above, run at implementation.
- C1b. A wrong row value (name misspelled) is caught by the same drift check in the extra-name
  direction; the scratch run and the green run together pin both directions. The literal value
  `EMDASH_ADMIN_PASSKEY` is additionally pinned by the scratch output the criterion requires to name
  it verbatim.
- C1c. `LIVE_COVERAGE_EXPECTATIONS` `frameworkDefaultSecrets` names `TAMDOMA_ELEVENLABS_API_KEY`;
  subset semantics, so the third key needs no edit and `EMDASH_TOKEN` already in the constant
  changes nothing at base (verifier green at base: `check plan-c1-base-verifier: 0
  implementation/check-plan-c1-base-verifier-1795003897612-485746.log`).

### C2 — missing EmDash secret or sender domain still halts with code and env var

Decisions covered: D2, D3 (halt sites and tests).

Proof: `bun run test:cf-workers-deploy` — existing tests `emdash account resolve halts on empty
sender...` (code `EMDASH_SENDER_DOMAIN_INVALID`, `env_var`) and `emdash preflight halts
EMDASH_SECRET_ENV_MISSING on an empty secret value` (code, `env_var`) assert exactly the criterion;
they only lose the hint-sentence assertion (D3). No new test.

Conditions traced: D2 edits only the message suffix text; the halt code (`DeployHalt` first arg) and
`env_var` context field are untouched, so the two assertions cannot break through D2. D3 deletes the
sentence assertion itself; the criterion's observable (code + env var) keeps its cases. No
condition this decision can reachably break beyond the message text, which is asserted nowhere after
D3 — the message text is verified by the reviewer through C4's printed halt, not by a test.

### C3 — launch setup and admin-session write and read the passkey under the same name

Decisions covered: D6.

Proof:
- `bun run test:emdash-launch` and `bun test --isolate
  ./.claude/skills/dev-build-emdash/test/spine.test.ts` — `launch-sequence.test.ts` stubs `claimSetup`
  writing literal `EMDASH_ADMIN_PASSKEY=` and `route-cli.test.ts`/`first-boot.test.ts` /
  `client-acceptance.test.ts` read or write the literal name; if writer or reader stopped using
  `EMDASH_ADMIN_PASSKEY` these go red.
- Mechanical same-source check: `grep -n "EMDASH_ADMIN_PASSKEY" .claude/skills/dev-build-emdash/scripts/setup-claim.playwright.ts .claude/skills/dev-build-emdash/scripts/admin-session.ts` — after D6 the only hits are the two doc comments (lines 11 and 4); and `grep -n
  "FRAMEWORK_DEFAULT_SECRET_NAMES.emdashAdminPasskey"` shows the computed key at setup-claim's
  upsert and admin-session's read + upsert. Violation case: grep output shown at planning (pre-fix
  literals at 288, 345, 347, 409): `check plan-c3-literal-prestate: 0
  implementation/check-plan-c3-literal-prestate-1795003905486-486094.log` (grep exit 0 = hits
  present = violation state).

Conditions traced: `EMDASH_ADMIN_PASSKEY` value flows `.env file → upsertEnvValues (writer) →
readEnvValue (reader) → upsertEnvValues (refresher)`; all three touch-points go through the constant
after D6, so drift between writer key and reader key is only reachable by using a different literal —
which the post-fix grep above catches (a `EMDASH_ADMIN_PASSKEY` literal outside doc comments must not
exist). The `readEnvValue`/`upsertEnvValues` key parameters already take any string; no signature
change.

### C4 — nothing live points at the retired template; halt hint points at .env.example; note names *_env; no command lists

Decisions covered: D1, D2, D3, D4, D7.

Proof:
- `grep -rn "emdash-env.template" .claude integrations shared docs` — zero output (exit 1) at the
  leaf head; the template file itself is deleted so no self-reference exists. Violation case shown
  at planning: pre-fix grep returns the four refs (`check plan-c4-templateref-prestate: 0
  implementation/check-plan-c4-templateref-prestate-1795003917834-486797.log`).
- Printed halt message, direct product invocation:
  `bun -e 'import { resolveEmdashAccount } from "./.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts"; try { resolveEmdashAccount({ _schema_version: "1.0.0", accounts: [{ label: "primary", cf_account_id_env: "X", cf_api_token_env: "Y", github_owner: "o", github_provider_account_id: "1", workers_dev_subdomain: "w", emdash: { email_sender_domain_env: "PLAN_MISSING_SENDER" } }] }, { account_label: "primary" }); } catch (e) { console.log(e.code, JSON.stringify(e.context), e.message); }'`
  — prints `EMDASH_SENDER_DOMAIN_INVALID {"env_var":"PLAN_MISSING_SENDER"} EMDASH_SENDER_DOMAIN_INVALID:
  PLAN_MISSING_SENDER must hold the agency sender domain (values documented in .env.example)`
  (verified at planning with the pre-D2 hint showing the template path). The reviewer reads this
  message, the hint constant, and the changed `.env.example` sections; the exact sentence after
  "documented in" is the reviewer's read (the criterion locks the result "points the operator to
  the root .env.example"), asserted by eye, not scripted.
- `.env.example` sections shown in the report: the `*_env` note (D4), Lens and Portal partner-key
  sections without `Used by` lines (D7), passkey row (D5). Reviewer reads; `grep -n "Used by"
  .env.example` must return no hits inside the Lens and Portal sections (the surviving three `Used
  by` lines under Ahrefs/PageSpeed/Monkey Indexer are out of scope).

Conditions traced: D1 removes the file and the pin test — the only in-repo readers of the path are
the hint constant and the two test assertions (grep at planning found exactly 4 refs); after D1/D2/D3
the grep is empty by construction, so a leftover ref can only come from a source outside the grep's
four dirs — none exists at base. `EMDASH_FLEET_FILE` keeps its doc at the reader
(`admin-emdash-fleet/SKILL.md` register line); it gains no `.env.example` row (design B) and the
verifier does not declare it, so drift stays green.

## Proof sizes and rerun triggers

- `bun run validators:verify-secret-env-index` — seconds. Rerun whenever `FRAMEWORK_DEFAULT_SECRET_NAMES`,
  `.env.example`, `deploy-accounts.example.yaml`, or any `resolveSecret` literal changes.
- Scratch verifier run — seconds. Same rerun triggers; the scratch `.env.example` is derived from
  the head's file each run, so it needs no upkeep.
- `bun run test:cf-workers-deploy` — under a minute (623 tests recorded green at base in
  readiness.yaml). Rerun when `emdash-profile.ts`, `deploy-core.test.ts`, or `emdash-profile.test.ts`
  changes.
- `bun run test:emdash-launch` — minutes (146 tests recorded green at base). Rerun when
  `setup-claim.playwright.ts` or `admin-session.ts` changes.
- `bun test --isolate ./.claude/skills/dev-build-emdash/test/spine.test.ts` — seconds (2 tests).
- Greps and the `bun -e` halt print — seconds; rerun on any edit to the owned files.

## Agent and human doc checklist

- `.env.example` — comments updated per D4/D5/D7 (it is the operator-facing doc the leaf edits).
- `.claude/docs/secret-env-operator-setup.md` — read; references `.env.example` generically, no
  template reference, no edit.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` and `data/` — no template references outside the
  deleted file; no doc edit.
- `.claude/skills/admin-emdash-fleet/SKILL.md` — keeps the `EMDASH_FLEET_FILE` doc per design; no
  edit.
- No other agent or human doc is affected (criterion-4 grep scope confirms).

## Env and blockers

No credentials needed (`env_names: []`, `akrogon status` shows no `Missing:` lines). `grants[]`
empty: all proof commands are local, free and read/scratch-only; no paid or live operation.
No human-only steps.

## Planning-time evidence index

- E1 scratch verifier red on removed `EMDASH_TOKEN` row: `check plan-c1-scratch-break: 1 implementation/check-plan-c1-scratch-break-1795003902695-485956.log` (read with `akrogon log`).
- E2 base verifier green: `check plan-c1-base-verifier: 0 implementation/check-plan-c1-base-verifier-1795003897612-485746.log`.
- E3 passkey literal pre-state (violation shown): `check plan-c3-literal-prestate: 0 implementation/check-plan-c3-literal-prestate-1795003905486-486094.log`.
- E4 template refs pre-state (violation shown): `check plan-c4-templateref-prestate: 0 implementation/check-plan-c4-templateref-prestate-1795003917834-486797.log`.

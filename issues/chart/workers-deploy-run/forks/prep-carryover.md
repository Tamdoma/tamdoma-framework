# Prep carryover

## Question
What does prep do with old content it cannot use: placeholder zone ids (#251), operator comments in deploy.yaml (#254), and a project's own Worker entry in wrangler.jsonc (#254)? And may a workers.dev-only project have no custom domain yet (#251)?
- Q1 old placeholder zone ids: 1a prep maps `""` and `UNSET_*` to `null` and go-live treats them as missing (B,C); 1b no mapping, `minLength: 1`, a leftover fails at go-live's first DNS read (A first pick).
- Q2 comments: 2a machine-written file, documented (A,B,C); 2b document-aware patching at every persist site.
- Q3 own Worker `main`: 3a nothing more here (A,B; C no rebuttal); 3b halt when non-framework Worker entries would be dropped (C first pick).
- Q4 empty `custom_domains` before go-live: 4a allow `[]` until go-live, go-live refuses empty (B, A); 4b keep `minItems: 1` (C leftovers).

### Carries
- #251 outcome is settled by its expected behavior (B,C): `zone_id` is `string | null`, prep accepts `null`, go-live requires a real zone before zone-dependent work.
- Headers owner Taken: static sites need no Worker code; `_headers` carries noindex and security headers.
- Form-uploads deploy-shape lock: no hand-edited `main` in the rendered config (C).

## Findings
- 2026-10-16 leftovers exchange: [B](../slots/leftovers-B.md), [C](../slots/leftovers-C.md).
- Settled, no round (B,C): #176 is doc alignment under the locked repo-clone meaning (CHART.md Off route), plus the `INVALID_CONFIG` detail at `deploy-core.ts:345` naming the expected repo-root form (C). #177 is implementation under systemic-structure 4a: prep reads the registry at the derived path `specRootForConfig(project_config_path)/shared/infrastructure/deploy-accounts.yaml` (`deploy-core.ts:1360-1361`), checks the `workers_dev_url` host against `<worker>.<workers_dev_subdomain>.workers.dev` (`:1064`) and halts `INVALID_CONFIG` on mismatch, never overwriting the URL or writing the registry (C); registry schema failures become typed `INVALID_CONFIG` like `readProjectConfig` (`:694-705`) so `writeFailure` replaces the old error file; a successful run clears a stale `workers-deploy-error.json` (B,C).
- `zone_id` readers: only the go-live cutover and canonical-redirect path (`deploy-core.ts:3077-3193`, `libraries/cf-rest.ts:545,561`) (B,C). The framework writes no `UNSET_*` sentinel; it came from a consumer's local patch (A, grep 2026-10-16).
- deploy.yaml is rewritten whole through js-yaml `dump` (`_shared/libraries/atomic-write/index.ts:37-40`) at about 11 persist sites (`deploy-core.ts:727,740,756,1500,1854,1912,2173,2228,2347`), each validating the whole object first (B,C).
- Static prep renders an assets-only `wrangler.jsonc` (`deploy-core.ts:626-638`) and never reads the existing file, so a project's own `main` or bindings vanish without a trace (B,C).
- Merged [view](../slots/leftovers-merged.md); rebuttals [B](../slots/leftovers-rebuttal-B.md), [C](../slots/leftovers-rebuttal-C.md). B R1: A misstated the source; the intake says callers passed placeholders because the contract forced a string, and the consumer patch normalized them; 1b's `minLength: 1` halts existing `""` configs at prep. C: the go-live DNS read fails typed through `haltCodeForPhase` (`cf-rest.ts:464-475`) but shows Cloudflare's zone error, not the cause; prep rewrites the file every run, so 1a configs self-heal. A now recommends 1a.
- B R2: persisted `custom_domains` has `minItems: 1` (`data/project-deploy.schema.json:41`) while the prep handoff allows `[]` (`data/deploy-handoff.schema.json:82-85`). Every `custom_domains` reader is go-live (`deploy-core.ts:646,1836,2937,3083-3184`); `canonical_host` is read at bring-up (`:2653,2689`), so it stays required (A, C). The go-live DNS read sits in a `.map` and is skipped for `[]` (B).
- A check 2026-10-16 while drafting leaf no-zone-yet, at 7995328a3: (1) the handoff admission hook refuses `zone_id: null` and `""` for this skill's prep today, because `zone_id` is a required string in the prep variant of `subroutines/prep/emit-deploy-config.md` front matter (`validate-handoff-schema.ts` `validateManifestInput`: null is "Missing required input", `""` is "string cannot be empty"), while optional string inputs are not type-checked at admission (`manifestInputsToValidate`). So the leaf moves `zone_id` to that doc's optional inputs and the runner schema keeps the key required. `custom_domains: []` already passes admission (`validateArrayInput` has no length rule). (2) The Q1 binding puts `minLength: 1` on both schemas, but on the prep handoff schema it refuses `""` before `projectConfigFromPrep` can map it, the failure B R1 used against 1b. So only the persisted schema gets `minLength: 1`, and the handoff schema takes `["string","null"]` without it. (3) The binding's `contracts.ts` list includes the cutover-plan and pre-cutover snapshot types (`:219,232` at 3bbc65b06). They are built after the go-live check, so under "Downstream code keeps `string`" they stay `string`. These correct the wording to match the chosen behaviour, not a different decision.
- Noted, out of scope: the blueprint seed shows `_schema_version: "3.0.0"` (`local-business-website.md:1046`) while the schema requires `4.0.0`; prep reads only owned regions (`deploy-core.ts:288-300`) and writes `4.0.0`, so nothing fails (A).

## Taken
Operator 2026-10-16: "1a, 2a, 3a, 4a"

Q1, 1a: prep maps the two known placeholder forms to "no zone yet". Reason: old configs heal on the next prep run and every failure names the cause, with no hand edits. Binding:
- `zone_id` is `string | null` in `contracts.ts:101,219,232,269` and `["string","null"]` with `minLength: 1` for strings in `data/project-deploy.schema.json:40` and `data/deploy-handoff.schema.json:81`; the key stays required and `null` means no zone yet.
- `projectConfigFromPrep` (`deploy-core.ts:401`) maps `""` and values starting `UNSET_` to `null` and records the mapping in prep evidence. No other value is guessed or rewritten (B,C).
- One go-live check at the top of `runGoLive` (`deploy-core.ts:3056`), before the DNS preview so dry-run and unconfirmed go-live stop there too, halts `INVALID_CONFIG` naming `worker.zone_id` when it is `null` or one of those placeholder forms (C). Downstream code keeps `string`.
- Blueprint seed (`local-business-website.md:1059`) and `kit/quickref.md:47` show `null` when no zone exists.

Q2, 2a: deploy.yaml is machine-written. Reason: about 11 persist sites rewrite the validated object whole; keeping comments means rewriting persistence. Binding: `subroutines/prep/emit-deploy-config.md` and `kit/quickref.md` say comments are not kept and notes belong in workspace docs. No code change.

Q3, 3a: nothing more in this chart about a project's own Worker entry. Reason: the reported Worker only set headers, which `_headers` now carries (headers-owner Taken), and a guard would need form-uploads' upload entry in its exemption list. Not filed as a separate issue.

Q4, 4a: a project may have no custom domain before go-live. Reason: every `custom_domains` reader is go-live, and requiring one forces an invented domain like the fake zone id. Binding:
- Drop `minItems: 1` from persisted `custom_domains` (`data/project-deploy.schema.json:41`); the prep handoff already allows `[]` (`data/deploy-handoff.schema.json:82-85`).
- The same top-of-`runGoLive` check halts `INVALID_CONFIG` naming `worker.custom_domains` when it is empty, because the DNS read inside `.map` is skipped for `[]` (B).
- `canonical_host` stays required; bring-up reads it (`deploy-core.ts:2653,2689`).

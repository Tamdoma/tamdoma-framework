# Workers-deploy-run leftovers, slot C view

Code at main 3bbc65b06, read 2026-10-16. Paths under `.claude/skills/dev-cf-workers-deploy/` unless absolute.

Verdict up front, details per item below: #176, #177 and #251 need no operator decision; a lock or the expected behavior already fixes the direction and the remaining choices have one shape the code clearly prefers. #254's two side items each hold one small real decision: whether `deploy.yaml` comments are officially unsupported, and whether prep halts or only warns when it would drop an unowned Worker `main`.

## #176 output_dir — settled by the lock, plain doc alignment

The meaning is locked repo-clone-relative (closed workers-subfolder-deploy D3/D9), and the code already enforces exactly that: `assetsDirectoryFor` halts `INVALID_CONFIG` when `output_dir` escapes `repo_subdirectory` (`scripts/deploy-core.ts:340-351`). Accepting the subdirectory-relative form as a second meaning is the semantic change D9 forecloses, and it is genuinely ambiguous when a `dist` exists in both places. What remains is wording in the three places an author meets before the halt:

- Input descriptions (`subroutines/prep/emit-deploy-config.md:86-89`, duplicated at `subroutines/prep/resolve-deploy-target.md:80-84`) say "inside the connected repo clone" then emphasize the emitted subdirectory-relative form, which is how the seed author read it backwards. Say "repo-root relative, e.g. `website/dist`" first.
- `kit/quickref.md:44-45` shows only the `repo_subdirectory: /` example where both bases coincide. Add the subdirectory example beside it.
- The intake seed says `output_dir: <directory>` (`.claude/workspaces/website/blueprints/local-business-website.md:1056`), which carries no base at all. The placeholder becomes `<repo-root relative directory, e.g. website/dist>`.
- The halt at `deploy-core.ts:345` names both values but not the expected form; adding "expected repo-root relative" to the detail closes the loop for anyone who still hits it.

No option needs the operator: every alternative is either the locked meaning or contradicts it.

## #177 registry — direction settled by systemic-structure 4a; the sub-choices have one clear shape

CHART.md records the lock: prep checks registry entries before the checkpoint. Today runPrep never reads the registry (no `readRegistry` call in the prep path; readers are review, bring-up, go-live and join at `deploy-core.ts:1531,2150,2618,3077`), and the eventual failure is untyped because `readYaml` throws a plain schema `Error` (`deploy-core.ts:242-246`), so the `instanceof DeployHalt` catch never writes fresh evidence (`:1930,2725`) and the stale `workers-deploy-error.json` from an earlier run survives (`writeFailure` target at `:238-240`). All four pieces are implementation, in this order:

1. Prep reads the registry at the same derived path join already uses, `specRootForConfig(project_config_path)/shared/infrastructure/deploy-accounts.yaml` (`deploy-core.ts:1360-1361`, used at `:1531`). No new handoff input is needed; the prep variant has no `registry_path` today (`SKILL.md:17-58`) and does not need one, because the path is a function of `project_config_path`. This also removes a possible wrong-registry input class. Resolve the account by the handoff's `account_label` and compare the `workers_dev_url` host against `<worker_name>.<workers_dev_subdomain>.workers.dev` — the same construction expected-target code already trusts (`deploy-core.ts:1064`).
2. On mismatch or missing `workers_dev_subdomain`, halt `INVALID_CONFIG` naming expected and given. Do not silently overwrite `workers_dev_url` with the derived value: the seed is drafted from operator answers, and a mismatch usually means the wrong account label or worker name, which is what the checkpoint exists to catch. Do not auto-fill the registry from the Cloudflare API (the #177 workaround): the registry is an operator-owned shared file the intake phase writes (blueprint `:1044`), and prep writing it would be a second writer with token scope prep does not otherwise need.
3. Wrap the schema failure once, inside `readRegistry`/`readYaml`'s caller, as `INVALID_CONFIG`, mirroring `readProjectConfig` (`deploy-core.ts:695-705`). Every phase then fails typed, and `writeFailure` overwrites the error file.
4. Delete a stale `workers-deploy-error.json` on success. `writeDone` (`deploy-core.ts:217-220` area) currently leaves an old error file beside a DONE log forever, which is the other half of the seed's misdiagnosis. No decision hides here.

The only judgment call inside this is halt-versus-overwrite in step 2; given the checkpoint's purpose I do not think it needs an operator round.

## #251 zone_id — settled in substance; make it explicitly nullable, guard once at go-live

The expected behavior and a working consumer patch already define the shape; I would not spend an operator round re-asking it. Concrete form:

- `zone_id: string | null` in `contracts.ts` (four sites: `:101,219,232,269`), `["string","null"]` in `data/project-deploy.schema.json:40` with the key staying `required` (`:21,82`), and prep's handoff `zone_id` becoming optional in `data/deploy-handoff.schema.json:57,81` and the SKILL.md prep variant (`:49-51` region). Null over an absent key: the field stays visible in every persisted config as a known unknown, and no reader has to distinguish missing from null.
- `projectConfigFromPrep` (`deploy-core.ts:401`) normalizes undefined, `""` and `UNSET_*` to `null` — the consumer patch's sentinels, named exactly, not a format regex (Cloudflare may change id shapes; prep should not be the format police).
- Nothing before go-live reads `zone_id`: every consumer is in the go-live cutover and canonical-redirect path (`deploy-core.ts:3080-3193`, `libraries/cf-rest.ts:545,561`). So bring-up, review and join need no change. One narrowing point at the top of `runGoLive` (before the DNS preview, so unconfirmed and dry-run go-live also stop there) returns the string or halts `INVALID_CONFIG` naming the missing zone; it must treat a leftover placeholder string the same as null, because persisted configs that never rerun prep are the actual danger in the seed. Everything downstream keeps its `string` types.
- One boundary worth stating, not deciding: `custom_domains` and `canonical_host` are not part of this item. Unlike the zone, they are consumed at bring-up (trigger SITE environment and sitemap host verification), and domain names are normally known before any zone exists. A never-going-live preview project is a different feature than "no zone yet".

## #254 side item 1, YAML comments — a small material decision remains

`deploy.yaml` is rewritten whole-object through js-yaml `dump` at least 11 times across phases (`_shared/libraries/atomic-write/index.ts:37-40`, callers at `deploy-core.ts:727,740,756,1500,1854,1912,2173,2228,2347` and more). Comments cannot survive that model, and no option below is free:

- O1. Declare the file machine-owned: comments are unsupported, say so in `emit-deploy-config.md` and the quickref, and point operators at workspace docs for notes. Breaks later: an operator's hard-won annotation (why a placeholder sits there, which account is which) disappears at the first prep write, silently — but that is already true today; O1 only stops promising otherwise. Zero code.
- O2. Preserve comments properly: replace whole-object dump with YAML document patching at every persist site. Breaks later: every `persist*` writer currently constructs a typed object and validates it whole against `project-deploy.schema.json` before writing (`writeYamlAtomic:38`); AST patching splits validation from mutation in 11 places and invites drift between the object in memory and the file. This is a rewrite of the config persistence model to save comments.
- O3. Preserve only a leading comment block: `writeYamlAtomic` (or a deploy-only wrapper) captures the existing file's head comments and re-emits them. Breaks later: it teaches operators comments are kept while key-anchored comments still vanish, which is worse than an honest "unsupported"; and the shared writer is used beyond this skill, so the behavior needs an opt-in the API does not have.

My pick: O1. The file is a validated, schema-versioned machine record that phases rewrite as evidence of state; operators already edit it at declared touchpoints (values, not prose) and lose nothing a run depends on. If the operator says their deploy.yaml comments carry real operational knowledge, that is new information and O3 becomes the fallback, which is why I class this as a small operator call rather than pure implementation.

## #254 side item 2, prep dropping the project's own Worker `main` — support is settled; the guard level is a small material decision

Prep rendering an assets-only `wrangler.jsonc` for static sites is settled deploy shape, and a hand-edited `main` is foreclosed by the form-uploads deploy-shape lock; the #254 loss that mattered (headers) is now owned by `_headers`. Nobody should reopen "preserve arbitrary project Worker code": an unreviewed entry inside a config the deploy skill re-renders through review-off and go-live would sit outside every proof those phases make. What remains open is whether prep stays silent about it. Today `runPrep` writes the rendered config without ever reading the existing `wrangler.jsonc`, so a custom `main`, or bindings like KV/D1 a project added itself, vanish with no trace in evidence.

- O1. Stay silent (status quo). Cost: the next project with real Worker logic (an auth gate, a redirect Worker) loses it at prep and finds out from behavior, the same failure shape as #254's headers.
- O2. Warn in prep evidence only, naming what the render dropped. Cost: a warning nobody is gated on, in a phase whose output the operator approves at a checkpoint they may skim; the loss still happens mid-blueprint.
- O3. Halt `INVALID_CONFIG` when the existing `wrangler.jsonc` declares a `main` or bindings that are not framework-owned, naming them and the route out (declared capability or EmDash). Framework-owned values are a closed set checkable from the persisted config: the Lens review wrapper (`review.wrapper_path`) and, once form-uploads ships, the upload entry on a recorded `worker.uploads`. Cost: a prep rerun during an active review window must pass the exemption correctly, and a project mid-migration needs one manual config cleanup to proceed — which is the conversation the operator should have before the drop, not after.

My pick: O3. Silent config loss is the recurring defect class in this chart (#178's late failure, #254's headers); a halt at the first phase that would cause it, with named exemptions, removes the class for the price of one read of a file prep is about to overwrite. Whether to spend a halt rather than a warning on it is the operator-visible choice, so this one belongs in the round.

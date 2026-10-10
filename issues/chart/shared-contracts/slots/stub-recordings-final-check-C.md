# Stub recordings: final-shape check, slot C, 2026-10-10

Disagreements and missing pieces only. Repo evidence is practitioner tier (HEAD b7ff45e46, read 2026-10-10). Web evidence is better-than-training unless marked.

## F1. Research line attributes practitioner claims to the Cloudflare post

- The Cloudflare launch post (https://blog.cloudflare.com/cloudflare-cf-cli-launch/, datePublished 2026-09-28, read 2026-10-10) states: `npm i -g cf`, JSON default, `cloudflare.config.ts`, `cf deploy`/`cf init`/`cf migrate`, final major Wrangler then 18 months maintenance. It does not state a Node version, a Wrangler command mapping, beta gaps, Pages, exit codes or delete behaviour.
- Node 22.18, `cf auth whoami`, `cf d1 list|query`, `cf r2 buckets list`, the secret/tail/DO-migration gaps and "aborted delete exits 0" all come from https://flaviocopes.com/cloudflare-cf/ (practitioner, 2026-10-05). That article has no `cf kv` command: KV is a binding in `cloudflare.config.ts` provisioned by `cf deploy`. The mapping "d1/r2/kv under `cf d1|r2|kv`" is unsupported for kv.
- Missing from the research: the Cloudflare post says cf "will continue to delegate to Wrangler for dev and deployment for JavaScript Workers" using esbuild. Both deploy skills deploy JavaScript Workers (dev-cf-pages-deploy via `_shared/libraries/cf-workers-deploy/index.ts`, `versions upload` at deploy-core.ts:275; EmDash is a Worker). So after the move, the `deploy` answer still comes from the Wrangler that cf bundles. Taken 1a's "a `cf` pin uses the same layout ... with no new mechanism" needs meta.json to record the delegated Wrangler version, or the pin key is incomplete for `deploy`.
- Pages not being mentioned is not a blocker: the Pages skill already deploys Workers static assets, not Pages projects (deploy-core.ts:275,286,587,599 are `versions`/`deployments` commands).

## F2. Taken 4a and the Binding: `delete` has no production caller today

- No script or subroutine in dev-cf-pages-deploy or `_shared/libraries/cf-workers-deploy` passes `"delete"` to the runner (grep, 2026-10-10). The stub answers it at test/offline-cloudflare/index.ts:219-226 and the banner at :3-5 lists it, so it is a dead stub branch.
- Taken 4a "every command the fakes answer today has a recording, including `delete`" would record argv nothing calls. Either define done as every argv a production caller issues (then `delete` drops out until a caller exists) or name the caller.
- The Binding "a tool that exits 0 on an aborted delete" is documented for `cf` (flaviocopes 2026-10-05), not Wrangler, and the only delete the repo issues is `d1 delete` in admin-emdash-fleet (faked at test/restore-drill.test.ts:150-160). The Binding applies there, not to the Pages stub.

## F3. Taken 2a: "the Workers pin" is two files

- dev-cf-workers-deploy/data/wrangler-version.txt and wrangler-emdash-version.txt are separate pins (both 4.143.1 today). deploy-core.ts:139 selects by runtime; emdash-profile.ts:290 reads the emdash file and :347 asserts it.
- Fleet operates EmDash sites, so 2a should name wrangler-emdash-version.txt as the pin fleet asserts and the recording directory it reads. Taken 1a's pin check must map both Workers pin files to directories, or a bump of one file passes unnoticed.

## F4. Taken 4a: the fleet import argv already exists

- run-restore-drill.ts:216 issues `d1 execute <name> --remote --file <reordered> --yes`, and restore-drill.test.ts:150-160 fakes `d1 create`, `d1 execute` and `d1 delete` returning "". These are recordable now. Only the export sequence waits on emdash-fleet-snapshot. 4a should list create/execute/delete as done-criteria today, not defer the import.

## F5. Taken 4a: REST preload answers

- offline-cloudflare/index.ts also installs a fetch preload with hand-written REST answers (merged X6). "Every command the fakes answer today" should say Wrangler argv only, with REST answers excluded under systemic-structure 3a, or the done-check reads as covering them.

## F6. Taken 3a wording

- "Pages stays on 4.54.0" states a decision the operator answer did not make (merged X3: not decided here). Say the fork does not move the Pages pin, and that the pin bump and the cf move are decided elsewhere with their own live tests.

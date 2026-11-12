# Opening map, client-offboarding, slot A

Written before reading any other slot's map. HEAD 49522eb576, 2026-11-12.

## 1. Verified at HEAD

- No flow exists: workspaces global, landing-pages, pitch, seo, strategy, website, apps hold no handover blueprint; `grep -i handover|offboard` over `.claude/**/*.md` finds nothing. True.
- The closest end-of-client flows are `admin-satellite-network-decommission` and `admin-satellite-decommission*` (satellite networks only: archive, graceful-decay build, retire domains and hosting). They declare `workspace: admin`, and no `.claude/workspaces/admin/` folder exists: an admin skill is already the pattern for a one-off operator flow without a blueprint.
- CSP: `_shared/libraries/csp/scripts/write-policy.ts` is the single author of the whole `_headers` file, compiled from `--analytics`, `--forms`, `--font-delivery`, `--embed` inputs plus a baseline; it also writes a `workers.dev` noindex rule. `effective-policy.ts` `reviewGrantFindings` already refuses a production policy granting a Lens review origin. So the report's `lens.tamdoma.ai` CSP entry is a consumer-copy artifact, not HEAD behavior; agency-origin removal is "recompile without the agency inputs", not hand-editing.
- Forms: `forms.yaml` (`_shared/schemas/forms-config.md`, canonical `.spec/workspaces/<ws>/deliverables/development/forms/forms.yaml`) declares every provider form with `provider`, `form_id`, `spam_protection: botpoison`, `source_ref` to `.spec/shared/business/integrations/formspark.yaml`. Analytics has `.spec/shared/business/integrations/google-analytics.yaml`. Hosting has the hosting ledger (`_shared/libraries/hosting-ledger/`). These records already name most agency services; nothing needs re-detection from source for them.
- Report files: `.indexability-intent.json`, `.page-bindings.json`, `.page-map.json`, `page-map-writer.cjs` are written into the Astro project by `dev-build-astro/subroutines/finalize/page-assembly-finalize.md`; `.render-coverage-report.json` and `.schema-recommendations.json` are named in `dev-build-astro/verification-gates.json`. They are dot-files in the project, so an allowlist must drop them by rule.
- Media: HEAD has no R2 public-media mechanism for site content (`dev-build-astro/SKILL.md`: "Production output must use local, provisioned assets"); R2 exists only for upload sites (`dev-cf-workers-deploy` bring-up, 30-day lifecycle bucket). The Skinsation R2 gallery was project-specific. Generic step: find absolute URLs in source pointing at agency-controlled hosts and let the gate decide.
- Evidence gap: the reporter's export (`.temp/skinsation-website-export/`) and repo `skinsation-aesthetics-website` are not on this machine; `/home/ivan/Work/personal/MDConsultingNY/Skinsation Aesthetics` is an older IA-phase copy.

## 2. Mechanism

The framework builds and runs client sites on agency accounts (Formspark, Botpoison, Cloudflare, R2, Lens) and stamps provenance into the project for its own checks, but has no inverse: nothing turns the project into a client-owned package. Every fact the inverse needs is already in records the build writes (forms.yaml, integrations/*.yaml, hosting ledger, CSP inputs), so the gap is one consumer of those records, not new detection.

## 3. Forks

F1 Container. (a) one `admin-client-handover` skill with a deterministic export script and an operator gate (pick: fewest parts, matches the decommission pattern, signposts 2a). (b) new admin workspace + blueprint: adds workspace, manifest, phase plumbing for a run of one session. (c) extension: extensions attach to blueprints, handover runs after any blueprint. (d) mini-blueprint template: transient, nothing to reuse.

F2 What enters the package. (a) allowlist: `git ls-files website/` minus a fixed exclusion rule (dot-files the framework writes, `.env*`, `node_modules`, build output) (pick: secrets and untracked files cannot enter by construction). (b) denylist of traces over a full copy: misses whatever the list forgot.

F3 Framework traces inside kept files (comments citing `.spec/`, `_comment`/`_source`/`$source` keys, `lens-annotation` values). (a) script strips JSON keys structurally (parse, drop keys, re-serialize) and reports comment lines matching framework markers for the agent to remove, the build diff proving no behavior change (pick). (b) producer change so builds never write them: the provenance keys feed the agency's own checks (test-verify, form provenance), so removing them breaks checks while the site is still served; out of proportion. (c) leave comments in: leaks internals the report names as a risk.

F4 Agency services list. (a) derived from forms.yaml, integrations/*.yaml, hosting ledger and CSP inputs, plus source URLs on agency hosts (pick: one record per fact, 7a). (b) re-detected by grep each run.

F5 Disconnect vs hand over. (a) gate per service: disconnect (form ids emptied, Botpoison removed, CSP recompiled via write-policy without that input) or keep and list for transfer; default disconnect for agency-account services (pick). (b) always disconnect: breaks a client that takes over the Formspark form.

F6 Agency-hosted media. (a) gate per remote host: copy into `public/` and repoint, or keep and list (pick; 460 MB case shows size must be reported before copy). (b) always copy: may blow package size for no reason.

F7 Build comparison. (a) build original and cleaned in scratch, normalize hashed asset names and comments, diff; every difference must map to a gate decision (pick). (b) smoke test only: does not prove no behavior change.

F8 Deploy guide. (a) template filled from the inventory (host kinds, forms to reconnect, remaining third parties, where content lives) (pick). (b) agent writes per run: drifts.

F9 Scope: landing pages, EmDash. Defer built landing pages and EmDash projects (EmDash is server-side with D1/R2, a different package); name them deferred (2a).

## 4. Pitfalls

- Secrets in git history: a zip of files, never the `.git` folder (F2a removes it).
- Client accounts: the client must own Cloudflare/DNS/analytics; the guide lists them, transfer is a human step.
- Licences for fonts and stock images: list provenance from existing image-slot records where present; legal judgment stays human.
- Later framework rebuild while an export exists: the export is a snapshot, dated, with the commit it came from.

## 5. Split

One leaf, `client-handover`: skill + script + template, proven on a synthetic fixture project (and read-only on a real consumer website repo on this machine).

## 6. Outside operations

None needed by the leaf if media copy is a plain HTTPS GET of public URLs and disconnecting is local file edits. Formspark/Botpoison account changes stay human steps listed in the guide.

## 7. Redundant

Nothing found to remove.

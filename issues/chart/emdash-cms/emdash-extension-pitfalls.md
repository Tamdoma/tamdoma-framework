# EmDash integration: the big things to watch out for when you build the extension

From the maintenancebar.com engagement (Aug 2026, EmDash 0.34). This covers the major issues only. The details are in:

- `.claude/skills/dev-integrate-emdash/kit/field-learnings.md`
- `.claude/skills/dev-integrate-emdash/kit/spike-findings-0.34.md`
- `issues/open/cms-capability-packaging.md`, the seed for turning this into an extension (not committed yet)

---

## 1. Turning it into an extension

- **The skill assumes the first project's shape.** It expects someone to have written the archetype map by hand, a preview branch to already exist, a fixed set of field types, and platform quirks to be written up as prose. To work as an extension, it has to produce these itself during the walk or declare them as inputs.
- **The sync-worker template is in a private client-org repo** (`MDConsultingNY/emdash-sync-worker-template`). A fresh framework checkout can't clone it. Someone has to decide where it will live. Its parameterization surface is two files: the `wrangler.template.jsonc` placeholders and the generated `src/site-config.ts`.
- **Operator-only steps must stay checkpoints.** That covers DNS and email setup, uploading secrets, minting GitHub PATs, approving the EmDash device-flow token and sending the Editor invite. Agents can't do these, and some of them can't be done with an agent token at all.
- **Retrofitting a site that's already finished is out of scope.** That goes through the mini-blueprint route instead.

## 2. EmDash platform: pin the version and make each quirk a spike check

- **Pin the version exactly.** The `create-emdash` templates ship `^0.30`. The CLI version must match the server version. The CLI silently ignores unknown flags, and without `--url` it silently targets localhost.
- **The Markdown to Portable Text converter is the biggest constraint on content modeling.** Paragraphs that span several lines and GFM tables don't survive a round trip. Keep table sections out of CMS traffic, and treat METADATA tails as developer-owned, like frontmatter.
- **Reading published content returns draft data** (0.34 bug). Sync `main` only from the `content:afterPublish` payload.
- **The stock webhook plugin has no publish events**, so you need the custom git-sync plugin. Hooks are also skipped silently unless the plugin declares the `content:read` / `media:read` capabilities.
- **There's no per-collection restriction on creating records.** An Editor can create records in any collection, so the worker needs a create-guard that ignores them and alerts the developer.
- **Collections default to `hasSeo: true`.** Left on, Editors can change SEO fields on day one. Create collections without the SEO field group.
- **Auth:**
  - `emdash login` is admin-only. You can only get an Editor-scoped token by running the device flow by hand.
  - Tokens last about 1 hour.
  - Magic link doesn't work without an email sender, so email is a hard prerequisite.
- **Media:**
  - Originals are stored under `meta.storageKey`, not `{mediaId}.{ext}`. The spike got this wrong.
  - `media:afterUpload` doesn't fire for uploads through the API.
- **Type quirks:** the API returns booleans as 0/1 but expects true/false on writes. It rejects an empty datetime, so omit the field instead.

## 3. Sync worker: these must be in the template from day one

- **Skip no-op commits** by comparing tree SHAs. Otherwise every Publish creates an empty commit and triggers a full build.
- **Send all GitHub writes through one serialized queue** (a Durable Object) that retries with backoff and honours `Retry-After`. A bulk publish without it dropped about 40 events and emailed alerts to the owner.
- **Pass webp originals through as they are.** Re-encoding them inflated heroes from about 270 KB to about 1 MB.
- **Make seeding resumable.** Save the record map after every record. An aborted seed left 60 orphaned records.

## 4. CI and Cloudflare

- **Workers Builds has separate build commands for production and non-production triggers.** A stale preview command skipped both the noindex step and the CI guard. Put all branch-specific logic in the repo's own `build` script so it runs under either trigger.
- **One Worker can't call another on `*.workers.dev` in the same account** (404). The webhook receiver needs a custom domain.
- **The GitHub PAT's resource owner must be the org, not the personal account.** Missing access shows up as a 404 and an empty record map, not as an auth error.
- **Disconnect any old Cloudflare Pages integration** from the site repo. Otherwise PR checks stay pending forever.

## 5. Seeding and client handover

- **Images seeded as site references show "Image not found" in the admin.** Run the media-library import before you send the client the guide.
- **Records without a title field are listed by slug** in the admin.
- **Check every UI instruction in the client guide** against the admin package's locale bundle and routes. Don't write them from memory.
- **Warn the site owner before any bulk publish.** It sets off a burst of alert emails.

## 6. Framework problems that came up during the run

- **Declared-output window race:** background `Agent` spawns closed the window before the worker wrote its deliverable. **Fixed** (`9ee8e262`).
- **Deliverable path without a category segment:** the handoff generator produced paths the lane validator rejects, and the corrected path falls outside the window, so both writes were blocked. The deliverable content was kept in logs as a workaround. **Check whether this is closed** (`issues/open/deliverable-lane-window-mismatch.md`).
- **Enforcement rules dropped silently (fail-open):** two rules failed to load and the engine carried on without them. The dead rules were removed (`2ca2e4b9`), but the underlying problem is still there: the engine fails open when a rule won't load.
- **No valid handoff for a flat skill that only writes a log:** the resolver drafts a handoff the validator rejects. This came up during a framework update, not in EmDash itself, but it's still open (`issues/open/logless-handoff-unrepresentable.md`).

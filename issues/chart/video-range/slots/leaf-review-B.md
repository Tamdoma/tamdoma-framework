# Slot B: leaf review, video-range

Draft references below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/vr/media-range/media-range/`. Code references are relative to `.claude/skills/dev-cf-workers-deploy/`.

## F1. The built-media inventory has no defined production or refresh step

`brief.md:6,8` requires exact built paths and comparison against built files, but does not say when those files are produced or tied to the deployed revision. Review deploy commits source and triggers a remote build without building locally (`scripts/deploy-core.ts:2495-2507`). Workers Builds runs the configured build command and then `npx wrangler deploy` (`:2989-2991`). An inventory captured only by prep/go-live can become stale when a later build adds or renames media. An absent local build must not become `media: none`.

**Exact fix:** Define the inventory's producer, artifact location and revision binding in the contract. Refresh the exact routing list from the completed assets build before each static deployment, including Workers Builds, and give the checker the corresponding file bytes or recorded expected window bytes. Require an existing, identified build before recording empty scope. Add a local criterion that builds/deploys the configuration twice, adding or renaming media between builds, and proves the second routing list and checker expectations describe the second build. Missing or stale build input must halt explicitly. This can use temporary consumer directories and the existing runner.

## F2. The owned surfaces omit schemas required to save the promised evidence

`design.md:29` names TypeScript evidence contracts but omits the schemas. `data/deploy-log.schema.json:47,76,166,204` rejects additional evidence properties. Its review-off proof (`:19-39`) allows only assets-only or upload-enabled configurations. The matching TypeScript union (`scripts/libraries/contracts.ts:599-609`) requires R2 and rate-limit fields whenever `main` exists. Neither can truthfully represent a media-only Worker. The proposed new halt code also belongs to `scripts/libraries/halt-codes.ts:3` and `data/deploy-error.schema.json:8-9`.

**Exact fix:** Add those schema and halt-code surfaces to the leaf. Define media-only review-off proof, preserve the upload proof with its combined routing list, and define checked, empty-scope and dry-run media evidence without treating skipped checks as success. Extend criterion 4 to write successful evidence and failure records through the real schema-validating writers for every affected phase, then read them back. Updating types alone is insufficient.

## F3. The checker can accept the wrong bytes

`brief.md:8,17` checks status, Content-Range and body length. A response containing bytes 0–999 while claiming bytes 1000–1999 passes those checks when both windows contain 1,000 bytes. This defeats the stated comparison against the built file and can mark broken seeking successful.

**Exact fix:** Require equality with the requested source-file window, not only its size. Add a same-length wrong-window response to criterion 4 and require the named halt with no phase-success write. Persist the byte-comparison result alongside the existing proposed evidence fields.

## F4. The promised deliberate break is not guaranteed to turn criterion 1 red

`brief.md:19` says replacing the helper with `env.ASSETS.fetch(request)` fails criterion 1. Yet `design.md:24` acknowledges that Miniflare assets may already answer Range. Criterion 1 (`brief.md:14`) only tests response behavior, so native local support can conceal the bypass. It also does not prove the explicit no-buffering/cancellation contract in `brief.md:4`.

**Exact fix:** Keep the real Miniflare integration cases, but add a small module-level case whose ASSETS input always supplies a full 200 stream regardless of Range. Require the requested window to be delivered before source EOF and cancellation after that window. Use enough separate chunks that consuming the whole source is observable. Point the pass-through deliberate break at this case. This uses the existing test runner and a controlled stream, not a new fixture runner, and catches both bypass and whole-file buffering.

## F5. Kit-byte checks do not install or commit the new dependencies

`brief.md:5` mentions new modules and byte checks but does not require their installation and inclusion in deployed commits. Review installation copies only the wrapper and CSP contract (`scripts/deploy-core.ts:533-540`), and its commit list uses `reviewInstalledFiles` (`:513-516,2426-2430`). Upload installation copies the explicit `UPLOAD_KIT_FILES` list (`:545,612-615`). Review-off commits only Wrangler config plus upload files (`:3161-3163`). A local test that copies the new helper manually can pass while a clean remote build cannot resolve its import.

**Exact fix:** Require installation, exact-file commit inclusion, and working/committed-byte checks for the shared module and each required entry. Include the shared module whenever an installed wrapper imports it, including empty-media sites. Add a criterion that prepares a temporary consumer through the production installer, commits through the production file selection, and bundles the entries from a clean checkout without manually copying kit dependencies. Preserve the no-media configuration and existing upload entry.

## F6. The Why section restores claims the Taken decision deliberately qualified

`brief.md:11` asserts universal native Range failure and that iPhones/iPads cannot play whole-file video. The binding source records only an observed review MP4 and presumed assets-only JPEG, reserves the verified assets-only media baseline for live proof, and promises byte delivery rather than iOS playback (`issues/chart/video-range/forks/media-delivery.md:25,31`). The draft itself excludes those proofs at `brief.md:21`.

**Exact fix:** Replace the Why paragraph with: “The observed review MP4 and presumed assets-only JPEG returned full 200 responses to Range requests. The reported iOS playback failure motivates a byte-range delivery contract. Existing deploy checks do not test it. Native assets-only media behavior and device playback remain unproven here.”

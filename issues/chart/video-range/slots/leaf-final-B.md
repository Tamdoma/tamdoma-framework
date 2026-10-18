# F1 remains: committed source does not keep the deployed routing list current

Using `public/` at an identified commit resolves the missing-local-build problem. It does not resolve routing-list refresh.

The revised `brief.md:6` still names only go-live and review-off renderers. Criterion 4 (`brief.md:17`) calls the renderer for a second commit, but does not prove the deployment path calls it. Existing Workers Builds runs `config.worker.build_command` followed by `npx wrangler deploy`, triggered by production-branch changes (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2984-2995`). There is no media-list refresh in that path. A later commit can add `public/new.mp4` while retaining the previous committed Wrangler list. Both files belong to the same revision, yet `/new.mp4` bypasses the media Worker. The same issue occurs when a site gains its first media file and still has no Worker entry.

**Exact fix:** Keep the committed `public/` inventory, but require its routing configuration to be regenerated before every static deployment, including subsequent Workers Builds. Name and own the installed consumer step that performs this, its invocation in the build/deploy command, and the update of existing build triggers. Preserve review routing and upload bindings when regenerating. Extend criterion 4 to invoke that production command from the second commit's clean checkout without manually calling the renderer. Prove both a renamed/added media path and a zero-media-to-first-media transition reach the expected entry and exact path list. The local test can stop before the external Wrangler deployment after inspecting its generated inputs.

F2–F6 are resolved in the revised drafts.

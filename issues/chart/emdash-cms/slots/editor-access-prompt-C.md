Charting round, fork editor-access, slot C. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim) and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/editor-access.md (Question, carries, findings)
- Taken sections of /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/runtime-shape.md (including the attach-point revision), deploy-runtime.md, content-model.md, content-authority.md, verification.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/attach-point-merged.md (setup-gate and editor-acceptance pitfalls)
- Operator field reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md (section 5)
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo
- Framework deploy skill: .claude/skills/dev-cf-workers-deploy/ (accounts registry, secrets handling, cf-rest.ts)

Locks, recorded 2026-09-29:
- Lock 4a: the agency admin completes setup on the workers.dev address with GitHub or Google sign-in, and passkeys are added after go-live.
- The extension attaches after client review and before go-live. Setup, import, first-boot checks and an editor-acceptance checkpoint (sign in, edit, publish, check the page) run on workers.dev. Go-live then attaches the domain.
- EmDash has no setup token. The first caller wins until setup completes (setup/admin.ts:32-69). A verified access gate must cover every reachable hostname and setup route before the empty site is exposed. An unpublished address is not protection.
- Hero and footer are fixed. Every other src/data section is an editable block.
- Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. How is the empty site gated until the agency admin finishes setup? Name the mechanism (for example Cloudflare Access on the workers.dev hostname, a Worker-entry guard, or deploying with setup already completed), the API calls, and how the gate is proven and removed.
2. Who owns the GitHub or Google OAuth app (one agency app with every site's callback, or one per client), and how do client editors get accounts: an email provider for magic links and invites, or copied invite links? Which role does the client get, given editors can create entries in any collection?
3. What does the editor-acceptance checkpoint check, and who performs it (agency or client)?

Deliver at most 3 options per question with a recommendation, pitfalls with file:line or doc evidence, and the external operations and credentials named by env variable. Plain language, under 700 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/editor-access-C.md, then print "editor-access-C finished".

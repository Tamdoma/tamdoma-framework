# Field pitfalls review (slot B, blind)

The operator added two field reports from real EmDash integrations done without our extension:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md (Maintenance Bar, 0.34, satellite git write-back)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md (three sites: full SSR 0.32, hybrid 1.0.1, satellite 0.34)
Operator, verbatim: "These are just the potential pitfalls that we don't want to take in. But keep in mind they didn't have the extension built out, so they were doin it on their own."

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md, taken forks /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/runtime-shape.md and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/content-model.md, open forks in /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/. EmDash source+docs clone (current main, check its version): /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo.

For every pitfall, classify with evidence:
1. Challenges a taken decision (name it). Verify first whether it still holds on EmDash 1.0.1 using the clone (source or docs file:line, or GH issue). Most important: "rpId and site_url are write-once, running the wizard on workers.dev poisons both" vs our 4a (OAuth first admin on the preview address, passkey after go-live); trailingSlash 'always' breaking admin/auth (check the framework's .claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs); hasSeo default; topology advice vs our SSR lock.
2. Belongs in an existing open fork (name it) as a finding.
3. Needs a new fork (state the question in one line).
4. Not applicable to our shape (satellite write-back, sync worker, git PATs) or fixed in 1.0.1 (show evidence).
5. Framework defects in section 6 of the first file: check whether they exist in this repo (issues/open, issues/closed, issues/seeds, git log) and whether they block this chart.

Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/field-pitfalls-B.md as a table plus a short list of top risks, under 1100 words, no provider writes, no other files. Then print "field-pitfalls-B finished".

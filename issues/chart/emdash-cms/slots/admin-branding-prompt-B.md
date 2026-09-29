Charting round, fork admin-branding, slot B. Work independently. Do not read other slots' files for this fork.

Read:
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/INTAKE.md (operator text verbatim, including "If the dashboard is customizable, for example logo of the agency that we are building this for, this also has to be counted in.") and /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/CHART.md
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/forks/admin-branding.md, and the Taken sections of editor-access.md and media.md (logo and favicon are site files; clients are Editors)
- Operator field reports: /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-extension-pitfalls.md, /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/emdash-big-picture-pitfalls.md (section 8: no Croatian admin translation, select fields show raw keys)
- EmDash 1.0.1 source and docs: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c3ccb36d-3d7d-4981-ab36-6386596d029a/scratchpad/em/repo (reference/configuration.mdx:614-636 `admin {logo, siteName, footerLabel, favicon}`, packages/admin branding, i18n and admin locales, setup wizard text #3599, tab title #3476, updateCheck banner, select field labels)

Operator simplicity constraint, verbatim: "just need to make sure this is not complex and doesn't start increasing complexity, costs or speed. Need an elegant solution for this."

Questions:
1. Whose brand shows in the admin (client business, agency, or client with an agency credit), and where do the values come from in the framework (site name and logo files the build already has)? Check that an SVG logo site file works for `admin.logo`.
2. Admin language and labels: which admin locales exist in 1.0.1, how is the locale chosen per user or site, what does a client see when their language is missing, and how do select fields and our collection and field labels read to a client? Should the update-available banner be off for client-facing sites?

Deliver at most 3 options per question with a recommendation and pitfalls with file:line or doc evidence. Plain language, under 450 words. Write /home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-cms/slots/admin-branding-B.md, then print "admin-branding-B finished".

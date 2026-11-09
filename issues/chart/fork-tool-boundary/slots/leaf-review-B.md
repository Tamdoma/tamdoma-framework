# Leaf review disagreements

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/bce7cb5d-3813-4e3a-9f53-83de348f8f34/scratchpad/leaves/`.

## F1: worker-browser-deny criterion names a test assertion

- Leaf/file: `worker-browser-deny/brief.md`, Done-criteria 3.
- Issue: the criterion requires that “The registration test asserts this property by reading .claude/settings.json”. The handoff rules explicitly reject done-criteria naming a test file, assertion or count.
- Evidence: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, “Preflight and validation”. The observable registration property is already stated in the criterion's first sentence, and the design already owns the registration test.
- Fix: keep the matcher/registration behavior in the criterion. Move the test assertion and replacement of the old expectation entirely into the design's proof instructions. Preserve the fork's decision to replace the outdated expectation with its reason.

## F2: worker-browser-deny requires unrelated repo health

- Leaf/file: `worker-browser-deny/brief.md`, Done-criteria 4, and `worker-browser-deny/design.md`, standing-design interpretation for criterion 4.
- Issue: requiring `bun run framework:verify:cheap` to pass makes completion depend on unrelated product areas. The chart names no property requiring that whole command. The design also incorrectly describes `default-browser-policy` as a scan in that cheap command.
- Evidence: `package.json:181` includes backlink, forms, fixture-network and other unrelated suites in `framework:verify:cheap`. The browser policy scanner is exercised by `.claude/hooks/tests/default-browser-policy.test.ts`, which imports `scanDefaultBrowserPolicy` from the infrastructure module. “Preflight and validation” in shapes.md rejects repo-health criteria outside ownership and permits repo-wide commands only when the chart names a property no smaller test proves.
- Fix: make criterion 4 state the browser documentation and enforcement behavior only. Put the focused browser-policy check and relevant handler/registration checks in the design's proof instructions. Leave normal repository checks to the lifecycle.

## F3: providers-maps-read omits existing fixture consumers from ownership

- Leaf/file: `providers-maps-read/design.md`, Leaf architecture, Owned surfaces and Consumers of changed state.
- Issue: the leaf requires the builder to reject observations without Maps read records, but owns fixture updates only under `arch-discover-providers/test/`. Existing consumers outside that directory feed the builder observations without any read record. These will fail once criterion 2 works. The general question about outside readers does not give the implementer ownership of these known affected inputs.
- Evidence: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:193` reads `fixture-network/00-network/provider-observations.json` and calls the real builder at line 196. `.claude/workspaces/seo/satellite-network/test/fixture-network-bookstore.test.ts:118` reads the bookstore observation fixture and calls `buildProviders` at line 123. Both input files contain eight observations, each without a Maps read record. `.claude/workflow/scripts/run-satellite-live-replay.ts:1286` also runs the real build on recorded provider observations.
- Fix: explicitly include the affected outside fixture inputs and their real builder consumers in the leaf's ownership and verification. Label synthetic read records as synthetic for fictional fixtures. For real recordings, follow standing-design's recording rule rather than inventing evidence. Name the live-replay input migration or re-recording as an explicit plan question with its affected consumer.

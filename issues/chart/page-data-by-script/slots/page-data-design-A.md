# page-data-design, slot A notes (written before reading B or C)

Q1 Shape. Pick (c): one schema module that the extractor writes against and the shared reader parses; `_shared/schemas/section-shape-contract.ts` (`SECTION_SHAPE_BY_ROLE`) already exists and the extractor imports it. Each content unit has one key; an unknown key fails the extractor, never the reader. Cost: components that read typed props or ad-hoc block keys move to the reader. Rejected: (a) typed only loses prose blocks; (b) blocks only keeps role logic in every component; (d) keeps #806's fault. Evidence: better-than-training, `extract-template-family.ts` header and imports, `kit/section-content.ts` `toBlock` (drops any block without string `content`), 2026-11-22. Pitfall: recorded fixtures holding agent JSON; removed by regenerating them with the script.

Q2 Where. Pick (a): a prebuild step in the site's build writes generated page data that is gitignored and never hand-edited; nothing stored between builds. Removes #823 (data cannot be older than the writer files). Rejected (b): a stored `src/data` keeps a stale window. Pitfall: the build needs `.spec` writer and composition inputs present; they are in the consumer repo.

Q3 Custom pages. Pick (a) if the CUSTOM N:1 slicing rule in `content-extraction.md` Mode A (heading match, `N1_SOURCE_UNRESOLVED` halt) is deterministic, which its text says it is; then `dev-extract-batch`, extraction unit outcomes (#834) and the agent-output checks go. Rejected (b): keeps the whole agent lane for 8 percent of pages. Low confidence until a custom page is run through a script.

Q4 Misfit. Pick (b): the same parse function runs at the end of the writer and review steps and in the build; one definition, earliest failure. It replaces the manual composition recheck (#817) and `check-extracted-entries.js`'s agent-output role.

Q5 Status pages. Pick (a): through the same script; `STATUS_COPY` seeding and the keep-existing branch deleted.

Q6 Removals. `_approved` mirror and `approved-page-data.js` deleted after `dev-build-emdash` (`build-seed.ts`, `lib/route-families.ts`, `fill-local.ts`) and `render-paragraph-coverage` `route-pairing.ts` read the generated data; `parallel.md` "Selected-page rewrite" loses extraction, finalize and approved save; extraction findings route to the writer page or composition that caused them.

Q7 Proof. A committed fixture copied from one Buffalo family (writer pages, composition, membership) plus one custom page and the status pages; the build from it renders every writer paragraph (render coverage already exists) and a deliberate unknown key fails at the writer step. No paid call.

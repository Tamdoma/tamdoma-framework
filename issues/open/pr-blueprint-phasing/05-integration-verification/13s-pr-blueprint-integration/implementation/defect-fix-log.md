# Defect Fix Log

## Boundary-Test Fixes

### README Artifacts table restored for research article scripts

Surface edited: `.claude/workspaces/seo/data-led-pr-campaign/README.md`

Justifying contradiction: the umbrella README required runtime `research-article.md` with `consumed_research_qa` and named the hard deliverable `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md`, but the same README's `## Artifacts` table omitted the existing research-article script and test rows.

Disk state confirmed:

- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`

Smallest restoring edit: added the three missing Artifacts table rows. No new phase, deliverable, script, behavior, or skill was added.

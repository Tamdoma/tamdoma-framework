# Brief: about-identity-title

## What

Each editorial identity in `.claude/skills/arch-define-entity/data/editorial-identities.json` carries one hand-written `about_title` that names what that identity's about page explains. Personas carry it as an optional field of `editorial_identity`, and `generate-sitemap.ts` sets the about page's `display_title` from it instead of the titleized slug; a persona without it (kept 1.1.0 personas, 1.0.0 peers without an identity) keeps the titleized slug. The about slug still comes from the slug pool. The site-draws preview passes the drawn persona record, with its editorial identity, to the sitemap generator, so it reads the same identity allocation as the committed persona (A,C). prepare-briefs passes the writer-facing identity fields explicitly, so `about_title` reaches writers only as the about page's title. A catalog check refuses duplicate titles and the formulas "About", "About Us", "Our Story" and "About <name>". The fixture network's recorded outputs whose inputs change are re-recorded, never hand-patched, with the fixture-network recorder command that fixture-weave-recorder delivers (its recorder, copy cycle and grant meta are what this leaf consumes).

## Why

In a 10-site network (MDConsultingNY/see-beyond-beauty, sbb-greenwich-ct-2026-11) the about pages used only "Our Story", "About Us" and "About", because the title is the titleized slug drawn from a 3-entry slug pool (Tamdoma/tamdoma-framework#537). A researched title pool was tried at charting and could not supply distinct real titles.

## Done-criteria

1. Planning a 10-site network whose about slug pool holds three slugs gives 10 distinct about `display_title` values, each equal to its site's identity `about_title`; the site-draws preview gives the identity `about_title`, not the titleized slug, and agrees with the committed plan (A,C); schema name, brief title, exact-match anchor copy and rendered page title carry the same value per site, while branded, naked and partial-match anchors keep their current text (A,B); rerunning the plan gives the same titles and no other draw moves.
2. The catalog check refuses a catalog with two titles equal after normalization (lowercase, trim, collapsed whitespace, punctuation dropped) or one matching a formula above, and accepts the committed catalog of 20.
3. A recorded plan keeps its recorded about titles through an update-cycle replan, its drift check and a current dilutor-eligibility pages hash; a 1.1.0 persona without `about_title` still validates and plans with the titleized slug.
4. Every page brief other than those carrying an about title is byte-identical to before the change.
5. The fixture network's model outputs whose inputs changed (found by diffing regenerated briefs and chrome inputs with the recorded ones) are re-recorded with the fixture-weave-recorder under the grant, chrome through its chrome unit (A,B), changed sites' 07-build is re-rendered by the real renderer, homepage-chain/seed is refreshed per its PROVENANCE.md with changed contrast evidence recaptured, and the fixture spine passes.

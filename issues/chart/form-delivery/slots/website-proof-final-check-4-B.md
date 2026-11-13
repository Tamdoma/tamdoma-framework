# Shape 4 check, slot B

## S4-1

none

## S4-2

none

## S4-3

none

## S4-4

none

## S4-5

none

## S4-6

- **F8: Testing the old dist for forms skips a newly added first form.** The closing step is conditional on the dist already having a form, then performs compilation and the build. `_shared/subroutines/targeted/apply-change.md`, **Step 4: Apply One Bounded Edit**, edits the source artifact. It does not rebuild dist. Adding a first form leaves the pre-change dist formless, so the condition skips the exact change that needs compilation and testing. A missing local dist also provides no form to detect. Build before deciding whether there are forms, or run the closing step without this pre-build classifier.

- **F10: Post-go-live rebuild routes remain unchecked.** `dev-build-astro/SKILL.md`, **routes**, exposes both `default` and `build-verify`, not only `apply-change`. `phases/environment-check.md`, **Step 4: Decision Logic**, explicitly supports an existing project with pages by starting at optimize. `phases/whole-skill-default.md`, **Phase 15: Build**, and `phases/build-verify.md`, **Step 1: Run Production Build**, run the canonical build. None gains the new check. Under S4-6's own Workers Builds-on-push premise, a rebuilt live site's commit can ship without a deploy route or targeted apply-change. Attach the post-go-live check to these build paths too, or record their exclusion instead of claiming post-go-live changes are covered.

## S4-7

**F9: The targeted closing step has no website scope.** The deploy attachment is restricted by `project_config_path`, but S4-6 adds the step to any static site with forms. `dev-build-astro/subroutines/targeted/apply-change.md`, **Domain Notes/Input**, scopes edits by the supplied `output_path` and `project_name`, without restricting their workspace. A static landing-page project therefore gains the same new closing block even though S4-7/S4-9 leave landing pages pending. State the website restriction at the targeted attachment as well.

## S4-8

none

## S4-9

See **F9** under S4-7: the targeted attachment currently adds a block outside the approved website scope.

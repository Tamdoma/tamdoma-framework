# Intake: lens-client-images

## Scope

One issue, two parallel leaves: client images named in the pull output and used by the built-site step (#1061 first half); the round file keeping open and resolved comments (#1061 second half). Destination: Tamdoma/tamdoma-framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1061
- Operator: door message 2026-12-12 (switch-on)

## Source: Tamdoma/tamdoma-framework#1061

# Lens built-site review: client-uploaded images on annotations (target.replacement_images) are never surfaced, so "add photo" comments were handled from the comment text alone and five client photos were missed

Source: Tamdoma/tamdoma-framework#1061
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1061

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On a built-site Lens review (round 001, pulls on 2026-12-10 and 2026-12-11, Linux), the client left 17 photo comments whose text was only "add photo" or "replace photo" (in Croatian: "Dodati sliku", "Dodaj slike", "Zamijeniti sliku"). Every one of them carried client-uploaded images in `target.replacement_images[]` (hosted URLs with format, width, height): 18 images in total, 1 or 2 per comment.

None of these images was looked at during the round:

- The agent's comment report listed comment id, page, target element and comment text. It did not mention attachments.
- A photo search then looked only in supplier sources and reported "no further photo exists anywhere" for four products.
- For 13 comments an equivalent supplier photo happened to exist and was attached, so the miss stayed hidden. For 4 comments (5 client images) nothing was attached. The operator noticed a day later, because those four comments were the only ones he could not close.

What the pull shows about the images: the integration keeps `replacement_images` only inside the raw `target` JSON. The pull command result (`count`, `output`), the `- Target:` summary line in `annotations.latest.md` and the skill text say nothing about them. In the markdown they appear only inside the indented "Target payload" dump.

Second thing seen in the same round: after the operator resolved 53 of 57 comments in Lens, a new default pull (open only) replaced both `annotations.latest.json` and the copy at `site-review/round-001/annotations.json`. The 57-comment snapshot was gone, and the attachments of the closed comments could be recovered only with `bun run integration lens pull --status resolved`, which `connectors/pull` does not mention.

## Location

- `integrations/lens/shared.ts`: `formatTargetSummary` (line 887), `buildLensMarkdown` (around line 925), `writeLensArtifacts`.
- `integrations/lens/commands/pull.ts` (result payload, `--status` argument, default `open`).
- `.claude/skills/dev-lens-connector/subroutines/connectors/pull.md` (Step 1 and Step 2 copy-out).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`, Step 1 "Normalize Once".
- For comparison: `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` line 131.

## Reproduction

1. In a built-site Lens review, leave an element comment with the text "add photo" and upload an image in the comment.
2. Run `bun run integration lens pull`.
3. Read the command result and the `- Target:` and `- Comment:` lines of `annotations.latest.md`: nothing says the comment carries an image. Only the raw target payload does.
4. Resolve some comments in Lens, pull again: `round-NNN/annotations.json` now holds only the open comments.

Frequency: 17 of 17 photo comments in this round.

## Expected behavior

A comment that carries client-uploaded images is visibly marked as such wherever the framework summarizes or normalizes it for the built-site route, the same way the mockup refine route already names replacement images in its internal record. An agent or operator reading the pull output should not be able to treat "add photo" as a request with no material attached.

For the snapshot: Not provided beyond the observation that a later open-only pull in the same round removed the only durable copy of the closed comments.

## Urgency

Client-facing. The client did the work of uploading photos and the site did not show them. A client email also told him that the supplier has only one photo per product code, which ignored his uploads. Found by the operator, not by any check. Workaround: read `target.replacement_images` in `annotations.json` by hand for every comment, and pull with `--status resolved` to see closed comments.

## Suspected cause

Supported hypothesis, two conditions:

1. Main, agent-side: the orchestrating agent did not run `dev-build-astro targeted/apply-site-annotations` for this round. It wrote its own brief for a comment report ("comment id, page, element, comment text, date, current text") and worked from that report. The brief did not ask for attachments, so the report had none. The operator did not cause this.
2. Contributing, framework-side: nothing on the built-site route names the field. `whole-skill-mockup-refine.md` line 131 lists "replacement images (`target.replacement_image` / `target.replacement_images`, hosted URLs)" as part of the normalized record. `apply-site-annotations.md` Step 1 says "normalize that in-memory snapshot once" and computes the fingerprint over `{comment, targetType, target}`, but names no replacement-image field and no rule for what to do with an attached image. `formatTargetSummary` returns the selector for element targets and never mentions images. So an agent that had run the framework step would have had the images in `target` but no instruction or summary line pointing at them. This part is an inference from the text, not an observed run of that step.

For the lost snapshot: `connectors/pull` Step 2 copies `annotations.latest.json` byte-identically to `round-NNN/annotations.json` on every pull, `pull.ts` defaults `status` to `open`, and the round number did not change between the two pulls.

Whose view: agent (the orchestrating agent that made the miss), at the operator's request.

Files read: the six paths under Location, in the origin repo's installed copy of the framework. The same two skill files were also read on `Tamdoma/tamdoma-framework` default branch through the GitHub contents API on 2026-12-11: `apply-site-annotations.md` (160 lines) and `connectors/pull.md` contain no mention of replacement images. `integrations/lens/shared.ts` upstream was fetched and has no `replacement` match either. Installed copies of the other files were not compared with upstream.

Not inspected or would disprove: no run of `apply-site-annotations` on a snapshot with replacement images was made, so it is unverified whether an agent following that step alone would surface them. The Lens API side (whether the annotation list endpoint could return an attachment count) was not inspected. Not OS-related as far as seen: the round ran on Linux only.

Related reports: Tamdoma/tamdoma-framework#9 (closed; same subroutine, about site-wide fact changes and image-baked content not fitting the bounded edit model, a different defect). None found covering replacement images. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-12-09` limit 30; "replacement_images" limit 10; "lens pull images" limit 8; "apply-site-annotations" limit 8.

## Source: operator door message 2026-12-12 (switch-on)

Check all the issues that I just pulled but remember where we stopped. Consolidate and discuss with the subagents, please. Full autopilot mode. Run akrogon next after each handoff. For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view. Full autopilot, I'm going to sleep.

## Agent findings

- Lens API at 8b8b402: no-filter list is one query capped at 500 rows, newest first, no paging; status filter applies only for `open`/`resolved` (A, C).
- Live 2026-12-12, Stopsol's Lens project: `--status all` and `--status resolved` each returned 137 resolved comments; 4 carry 6 plural images, none singular (forks/round-record.md `## Charting proofs`).
- The #1061 agent-side cause (orchestrator skipped apply-site-annotations) is addressed by 2a: the pull output itself names the images, so a reader off the skill route sees them.

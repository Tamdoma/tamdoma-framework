# Rebuttal C: content-authority

No disagreements.

Conceded on the draft-read point (line 41): `emdash-runtime.ts:3247-3290` overlays the pending draft revision onto the API `GET` item server-side whenever `draftRevisionId` is set, so the CLI's `--published` flag (`cli/commands/content.ts:143-147`) only skips the CLI's own second overlay. The merge's rule stands: read with `.../compare`, write against the revision token, and prove the fix on the served page.

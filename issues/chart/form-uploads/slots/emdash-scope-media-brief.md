# Fork brief: form-uploads / emdash-scope, EmDash attachments

You are slot B or C, named in the one-line prompt. Slot A (pane wA:pMT) runs the chart. Work blind: do not read slot A's notes or the other slot's return for this exchange. You may read your own earlier emdash-scope notes and the merged file. Do not edit any repository file. Write only your return file.

## Permitted context

- This fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/forks/emdash-scope.md (all sections, including the operator's partial reply at the end)
- Merged notes with rebuttals: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/emdash-scope-merged.md
- Taken in this chart: forks/deploy-shape.md, declaration.md, storage-abuse.md and review-composition.md, section "Taken" in each
- Live code: /home/ivan/Work/infra/tamdoma/framework at main: .claude/skills/dev-build-astro/kit/emdash (EmDash kit, `pattern-emdash-worker.ts`, `pattern-package.emdash.json` pins emdash 1.0.1), .claude/skills/dev-build-emdash, .claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts
- Installed EmDash 1.0.1 source, read-only: /home/ivan/tmp-u11-scratch/landing/node_modules/emdash and /home/ivan/tmp-u11-scratch/landing/node_modules/@emdash-cms (media, plugins, forms, API routes, auth)
- Outside sources you find yourself (EmDash documentation, EmDash repository, plugins). Give URL and date.

## Current question

The operator answered 1a (uploads only on static sites for now) and asked: when a site is EmDash, can attachments keep the same Cloudflare upload approach (the site's Worker stores files in a private R2 bucket), or should they go into the EmDash media library or whatever EmDash offers for this? How much more work is each, realistically?

Answer:
1. How does an EmDash site take a contact or quote form today, if at all (Formspark, an EmDash forms feature or plugin, nothing)? Attachments need a form first.
2. EmDash media library: can an anonymous site visitor upload into it (API route, auth, plugin hook)? Where do files land (bucket, public URL, admin listing), and can they expire?
3. Same Cloudflare approach inside EmDash: what changes (EmDash entry `src/worker.ts`, a second R2 binding in the EmDash render, kit checks, the form path)?
4. Realistic work for each, in leaves and rough size, compared with the static work already settled. Name what an EmDash site would need that does not exist yet.

## Task

Return blind notes in the five parts defined in /home/ivan/.claude/skills/chart-issues/assets/questions.md, section "Blind peer exchange" (pick with reason and cost, each rejected option with reason, evidence with tier, source and date, pitfalls with what removes each, questions the fork does not ask). Cite installed source by path and line. Keep it short.

## Return path

- Slot B writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/emdash-scope-media-B.md
- Slot C writes: /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-uploads/slots/emdash-scope-media-C.md

Write the whole file in one go when you finish. An empty or partial file reads as unfinished.

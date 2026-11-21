# Seed decision #735

## Question

Tamdoma/tamdoma-framework#735: ## Operator decision (Ivan Juras, 2026-11-19)

## Findings

- pull time 2026-11-19T13:05:28Z (`akrogon pull`, framework: 31 open issues pulled)
- `gh api graphql` issue #735: author ivanjuras, lastEditedAt null, userContentEdits totalCount 0
- `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`: admin

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

Accept an optional leading underscore in the name segment of the workspace deliverable pattern in `.claude/hooks/validation/validate-spec-path.ts`:

```diff
-      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
+      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/(_?[a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
```

This was applied locally and verified. The hook tests pass, and two later finalize runs wrote `_variant-notes.md`, `_mockup-notes.md` and `_photo-treatments.yaml`.

Done when: a design-create-mockup finalize run writes its underscore-named notes files under `deliverables/design/mockups/` with no spec-path refusal.


seed decision from Tamdoma/tamdoma-framework#735, taken at import on 2026-11-19, not asked, decided by ivanjuras

# Caveat Banner Contract

## Purpose

Define the shared caveat banner rendered by `report/render-team-report` and `report/render-client-report` when disavow work is not fully justified.

## Trigger Condition

Read `manifest.disavow_justification.status`.

Render the banner when:

```text
status != "justified"
```

Do not render the banner when:

```text
status == "justified"
```

The renderer consumes the status already written by `prep/justification-gate`; it does not re-evaluate justification evidence.

## Banner Template

```markdown
> Disavow caveat: this run does not have a justified disavow status. Treat disavow candidates as analyst-review material only, and confirm the site has a manual action, known PBN/paid-link history, or coordinated negative-SEO surge before upload. Source: [disavow-justification-stance].
```

The bracketed key is resolved through `libraries/citation-resolver-contract.md` before report write.

## Citation Binding

The banner cites `disavow-justification-stance`.

Resolution path:

1. Read `kit/disavow-rules/INDEX.md`.
2. Read its `## Citation resolver entries` table.
3. Resolve the row with `citation_key == "disavow-justification-stance"`.
4. Read `kit/disavow-rules/disavow-justification-stance.md`.
5. Confirm the citation string and `external_source_caveats` required field are present.

## Placement

Team report placement:

- Immediately above the [15] "Per-link toxicity audit (Ahrefs vendor signals)" section.
- Still present above the [16] "Toxic-tier disavow review" section because those sections are adjacent in the team report.

Client report placement:

- Immediately above `## Recommended Actions`.

## Verification Cases

- Case 01: `status == "justified"`; banner absent.
- Case 03: `status == "unjustified-with-override"`; banner present.
- Case 08: missing required caveat field produces `MISSING_CAVEAT_FIELD`.

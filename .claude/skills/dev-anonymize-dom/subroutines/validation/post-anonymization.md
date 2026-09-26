---
name: validation/post-anonymization
parent_skill: dev-anonymize-dom
version: "1.0.0"
description: Validate post-mutation anonymizer outputs before success is reported.
inputs:
  required:
  - key: dist_path
    type: path
    path_class: workspace-artifact-root
    description: Built dist directory to anonymize.
  - key: site_seed
    type: string
    description: Deterministic per-site seed.
  - key: network_config_path
    type: path
    description: Network anonymization configuration.
---

# Subroutine: validation/post-anonymization

## Purpose

Validate anonymized output before success artifacts are trusted by audit or deploy leaves. Verification uses residual scans and schema validation; pairwise cross-site comparison stays in the audit skill.

## Checks

| Key | Failure condition |
|---|---|
| `generator_fingerprints_absent` | Fails when residual generator meta tags or configured framework fingerprint attributes remain. |
| `astro_references_absent` | Fails when `_astro/` or `data-astro` remains in HTML, CSS, JS, or SVG. |
| `primitive_classes_absent` | Fails when HTML/SVG class attributes retain configured primitive class prefixes, excluding reserved semantic carrier tokens. |
| `html_structure_intact` | Fails when HTML structure is invalid, unbalanced, missing direct `head` or `body` elements, or places a page container under `head`. |
| `stylesheets_resolvable` | Fails when a page has no CSS source or any stylesheet reference is unresolvable. |
| `svg_root_preserved` | Fails when an SVG file has an HTML, `head`, or `body` wrapper, or a root element other than `svg`. |
| `summary_schema_valid` | Fails when the required summary artifact is missing or invalid while success artifacts are required. |
| `report_schema_valid` | Fails when the required report artifact is missing or invalid while success artifacts are required. |
| `failure_schema_valid_when_present` | Fails when a present failure artifact does not validate against its schema. |
| `ledger_path_configured` | Fails when no ledger path is configured. |

### Stylesheet contract

Every local `<link rel="stylesheet">` `href` must resolve to a file beneath `dist`; an `href` resolving outside `dist` fails. Remote and protocol-relative `href` values satisfy source presence and are never filesystem-verified. A page with no non-whitespace `<style>` and no stylesheet link fails as styleless. The styleless detail is `no applied inline style or stylesheet link`. An unresolvable failure uses the detail prefix `unresolvable stylesheet hrefs: ` and lists every failing original `href` in document order, with original spelling preserved rather than the resolved absolute path.

### CSS delivery modes

Supported CSS delivery modes are `build.inlineStylesheets: "always"` for inline-only CSS, `build.inlineStylesheets: "never"` for external local links, and `build.inlineStylesheets: "auto"` for mixed CSS. All three are supported, and remote availability is not checked.

## Output

- `verification-report.json` when invoked as a standalone validation target.
- Typed anonymizer halt when any required check fails.

---
name: phases/build-mockup
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Build a review mockup without Astro client routing, rewrite root-absolute
  references for prefix serving, and verify the transformed static output.
inputs:
  required:
    - key: project_path
      type: path
      description: "Path to Astro project"
outputs:
  - key: mockup_dist
    type: path
    description: "Verified prefix-safe mockup dist"
---

# Subroutine: phases/build-mockup

## Purpose

Produce a static review build that can be served beneath an arbitrary path prefix. The output is identical to the production build except that the Astro client router is omitted, one layout-owned bridge emits `astro:page-load` on native document readiness, a mockup-only asset-base carrier is projected per document, and root-absolute HTML/CSS references are projected to per-file-relative references after the build.

## Process

### Step 0: Runtime Scripts Pre-Check (BLOCKING)

Read `<project_path>/package.json` and confirm `scripts.build` exists. Stop before changing `dist/` when it is missing.

### Step 1: Run Mockup Build

Set the server-side build flag only for this command.

POSIX shells:

```bash
MOCKUP_BUILD=true npm run build
```

PowerShell:

```powershell
$env:MOCKUP_BUILD = 'true'
try {
  npm run build
  if ($LASTEXITCODE -ne 0) { throw "Mockup build failed with exit code $LASTEXITCODE" }
} finally {
  Remove-Item Env:MOCKUP_BUILD
}
```

The generated HTML must omit Astro's client router and include exactly one plain inline mockup bridge per document. Production builds run `npm run build` without this flag and retain the existing router behavior and page-level `enableViewTransitions` override.

### Step 2: Transform Prefix-Sensitive References

```bash
node .claude/skills/dev-build-astro/scripts/transform-mockup-prefix.js <project_path>/dist
```

The transformer owns the layout sentinel, HTML attributes, `srcset`, `imagesrcset`, `ping`, stylesheet `url()`, `<style>` blocks, and inline `style` declarations. It never transforms script text. The caller never supplies or embeds the Lens client slug.

### Step 3: Verify Static Output

```bash
node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js <project_path>/dist
```

The verifier blocks router emission, a missing/duplicate/residual/wrong asset-base carrier, remaining root-absolute HTML/CSS references, root-absolute literals in executable inline or shipped JavaScript, JavaScript parse failures, and references that cannot resolve inside the complete published file set. Directory and trailing-slash references resolve through `index.html`. `dev-build-astro` owns this prefix-safe executable-JavaScript contract end to end; the Lens boundary does not scan or rewrite it.

### Step 4: Verify Prefix Serving

```bash
node .claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js <project_path>/dist --serve-check
```

This non-interactive check binds an ephemeral loopback port, serves the transformed dist below an arbitrary temporary prefix, fetches every HTML document and covered local reference, and tears the server down. It never runs from the registered development hook gate.

## Validation

- [ ] Mockup build emits no Astro client-router marker.
- [ ] Every document emits exactly one inline `DOMContentLoaded` → `astro:page-load` bridge.
- [ ] Transformer and static verifier both pass.
- [ ] Temporary-prefix serve check passes without a client slug.
- [ ] Manual browser smoke: click representative in-page navigation links and confirm native full-document loads stay under the review prefix.
- [ ] Manual browser smoke: motion and typed navigation initialize once on every loaded document.
- [ ] Manual browser smoke: the selected analytics provider initializes and records one page view per document.

## Failure Recovery

| Failure | Action |
|---------|--------|
| `MOCKUP_ROUTER_EMISSION` | Confirm `MOCKUP_BUILD=true` reached the Astro build and the layout uses the framework template invariant. |
| `MOCKUP_ROOT_ABSOLUTE_REF` | Add the reference's supported HTML/CSS surface to the shared transformer, not to Lens. |
| `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF` | Route the literal through `src/scripts/asset-base.js` and call `assetUrl()` with slash-free input. |
| `MOCKUP_ASSET_BASE_CARRIER` | Re-run the transform; the layout must emit the sentinel under `mockupBuild`. |
| `MOCKUP_UNRESOLVED_REF` | Add the missing artifact or correct the source reference before publishing. |
| Prefix HTTP failure | Keep the dist unpublished and inspect the reported request URL and local target. |

const fs = require('fs');
const path = require('path');

// IMAGE-PROP WIRING PREDICATE:
// For every CUSTOM data.sections[key] entry and every TEMPLATE data[key] entry where
// the resolved component carries requiresImage: true (looked up in component_map):
//   1. entry.images MUST be a non-empty SectionImage[] array
//   2. when entry.images.length === 1, entry.image MUST equal entry.images[0]
//   3. every entry.images[i].src MUST exist at <projectPath>/public<src>
//   4. every entry.images[i].src MUST NOT contain "../", "\\", "//", "data:", "javascript:"
//      (post-translation safety; manifest paths are validated upstream by
//       phases/media-asset-integration Step 3)
//   5. entry.images[i].source MUST be one of "composition", "media-manifest-v1",
//      "image-manifest-v1"
// For TS data files where deterministic inspection is not possible, the predicate
// applies the existing UNVERIFIABLE_TS_BINDING heuristic-extraction pattern and
// emits UNVERIFIABLE_IMAGE_PROP_WIRING. Strict mode treats this as a violation;
// non-strict mode downgrades to a warning. Counts append to
// .render-coverage-report.json under report.renderCoverage.imagePropWiring.
const IMAGE_SOURCES = new Set(['composition', 'media-manifest-v1', 'image-manifest-v1']);

function hasUnsafeImagePath(src) {
  return typeof src !== 'string'
    || src.length === 0
    || src.includes('\\')
    || /^https?:/i.test(src)
    || src.includes('//')
    || /^data:/i.test(src)
    || /^javascript:/i.test(src)
    || src.includes('../')
    || !src.startsWith('/');
}

function publicAssetExists(projectPath, src) {
  const publicRoot = path.resolve(projectPath, 'public');
  const assetPath = path.resolve(publicRoot, src.replace(/^\/+/, ''));
  return assetPath.startsWith(`${publicRoot}${path.sep}`) && fs.existsSync(assetPath);
}

function imageAliasMatches(entry) {
  return JSON.stringify(entry.image) === JSON.stringify(entry.images[0]);
}

function recordImageMessage(message, strict, violations, warnings) {
  if (strict) violations.push(message);
  else warnings.push(message);
}

function validateImagePropWiring({
  scope,
  entry,
  projectPath,
  strict,
  componentMapResult,
  violations,
  warnings,
  imagePropWiring
}) {
  if (!entry || typeof entry !== 'object' || Array.isArray(entry) || !entry.component) return;

  const components = componentMapResult.components;
  const componentMeta = components ? components[entry.component] : null;
  if (components && !componentMeta) {
    recordImageMessage(`${scope}: IMAGE_PROP_COMPONENT_NOT_FOUND - ${entry.component}`, strict, violations, warnings);
    return;
  }

  const requiresImage = !!(componentMeta && componentMeta.requiresImage === true);
  const hasImages = Array.isArray(entry.images);
  if (!requiresImage && !hasImages) {
    imagePropWiring.baseVariantSkipped++;
    return;
  }

  if (requiresImage) imagePropWiring.totalRequiredSlots++;
  if (requiresImage && (!hasImages || entry.images.length === 0)) {
    imagePropWiring.missingSourceCount++;
    recordImageMessage(`${scope}: IMAGE_PROP_SOURCE_MISSING - required image variant has no images[] source`, strict, violations, warnings);
    return;
  }

  if (!hasImages) return;

  let entryHasViolation = false;
  if (entry.images.length === 1 && !imageAliasMatches(entry)) {
    entryHasViolation = true;
    recordImageMessage(`${scope}: image alias must equal images[0] when exactly one image is present`, strict, violations, warnings);
  }
  if (entry.images.length > 1 && Object.prototype.hasOwnProperty.call(entry, 'image')) {
    entryHasViolation = true;
    recordImageMessage(`${scope}: image alias must be omitted when images[] has multiple entries`, strict, violations, warnings);
  }

  for (let index = 0; index < entry.images.length; index++) {
    const image = entry.images[index];
    const label = `${scope}: images[${index}]`;
    if (!image || typeof image !== 'object' || Array.isArray(image)) {
      entryHasViolation = true;
      recordImageMessage(`${label} must be a SectionImage object`, strict, violations, warnings);
      continue;
    }
    if (typeof image.slot !== 'string' || image.slot.length === 0) {
      entryHasViolation = true;
      recordImageMessage(`${label}.slot must be a non-empty string`, strict, violations, warnings);
    }
    if (typeof image.alt !== 'string' || image.alt.length === 0) {
      entryHasViolation = true;
      recordImageMessage(`${label}.alt must be a non-empty string`, strict, violations, warnings);
    }
    if (!IMAGE_SOURCES.has(image.source)) {
      entryHasViolation = true;
      recordImageMessage(`${label}.source must be one of composition, media-manifest-v1, image-manifest-v1`, strict, violations, warnings);
    }
    if (hasUnsafeImagePath(image.src)) {
      entryHasViolation = true;
      imagePropWiring.unsafePathCount++;
      recordImageMessage(`${label}: IMAGE_PROP_UNSAFE_PATH - ${image.src}`, strict, violations, warnings);
      continue;
    }
    if (!publicAssetExists(projectPath, image.src)) {
      entryHasViolation = true;
      imagePropWiring.missingAssetCount++;
      recordImageMessage(`${label}: IMAGE_PROP_ASSET_MISSING - ${image.src}`, strict, violations, warnings);
    }
  }

  imagePropWiring.normalizedImages += entry.images.length;
  if (requiresImage && !entryHasViolation) imagePropWiring.filledRequiredSlots++;
}

module.exports = { validateImagePropWiring };

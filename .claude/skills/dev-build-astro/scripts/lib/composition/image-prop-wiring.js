const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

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
//
// IMAGE-SLOT RECHECK (image-slot-assignment leaf, plan D6):
// When <compositionMapsPath>/assignment-manifest.json exists, runImageSlotRecheck
// shells out to the shared checker
//   bun .claude/skills/_shared/scripts/image-slot-assignment.ts check
//     --compositions <compositionMapsPath> --data <projectPath>/src/data
// and maps every returned SlotGap onto the wiring halt table:
//   missing / suggestion_only / empty_plural / empty_pool -> IMAGE_SLOT_UNASSIGNED
//   shared_identity -> IMAGE_SLOT_SHARED_IDENTITY
// The recheck verifies manifest-declared slots independent of requiresImage;
// requiresImage stays the skip rule only for slots the manifest never declared.
// Absent manifest = pre-assignment run, the recheck is skipped and the
// IMAGE_PROP_* coverage above applies unchanged.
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

const SLOT_CHECK_CLI = path.resolve(__dirname, '..', '..', '..', '..', '_shared', 'scripts', 'image-slot-assignment.ts');

// One whole-src/data pass: verify-composition-coverage invokes this once after
// both the CUSTOM sections and TEMPLATE flat-key loops complete.
function runImageSlotRecheck({ compositionMapsPath, projectPath, strict, violations, warnings }) {
  if (!fs.existsSync(path.join(compositionMapsPath, 'assignment-manifest.json'))) return;

  const result = spawnSync('bun', [
    SLOT_CHECK_CLI,
    'check',
    '--compositions',
    compositionMapsPath,
    '--data',
    path.join(projectPath, 'src', 'data')
  ], { encoding: 'utf8' });

  if (result.error) {
    recordImageMessage('IMAGE_SLOT_RECHECK_FAILED - checker spawn failed: ' + result.error.message, strict, violations, warnings);
    return;
  }
  if (result.status !== 0 && result.status !== 1) {
    const detail = (result.stderr || '').trim() || 'exit ' + result.status;
    recordImageMessage('IMAGE_SLOT_RECHECK_FAILED - checker ' + detail, strict, violations, warnings);
    return;
  }

  let gaps;
  try {
    gaps = JSON.parse(result.stdout || '[]');
  } catch (e) {
    const detail = (result.stderr || '').trim() || e.message;
    recordImageMessage('IMAGE_SLOT_RECHECK_FAILED - checker output unparseable: ' + detail, strict, violations, warnings);
    return;
  }
  if (!Array.isArray(gaps)) {
    recordImageMessage('IMAGE_SLOT_RECHECK_FAILED - checker output is not a SlotGap[] array', strict, violations, warnings);
    return;
  }

  for (const gap of gaps) {
    if (!gap || typeof gap.page !== 'string' || typeof gap.section !== 'string' || typeof gap.slot !== 'string' || typeof gap.code !== 'string') {
      recordImageMessage('IMAGE_SLOT_RECHECK_FAILED - malformed SlotGap: ' + JSON.stringify(gap), strict, violations, warnings);
      continue;
    }
    const label = 'page ' + gap.page + ' section ' + gap.section + ' slot ' + gap.slot;
    if (gap.code === 'shared_identity') {
      recordImageMessage('IMAGE_SLOT_SHARED_IDENTITY: ' + label, strict, violations, warnings);
    } else {
      recordImageMessage('IMAGE_SLOT_UNASSIGNED: ' + label + ': ' + gap.code, strict, violations, warnings);
    }
  }
}

module.exports = { validateImagePropWiring, runImageSlotRecheck };

const requiredTopLevelFields = [
  '_schema_version',
  '_library_version',
  'site_id',
  'persona_id',
  'design_system_slug',
  'aspect_tolerance_pct',
  'dimensions_tolerance_pct',
  'pages'
];

const validSlotIds = new Set(['hero', 'inline_1', 'inline_2', 'og_card']);

export function validateManifestShape(manifest) {
  const errors = requiredTopLevelFields
    .filter((field) => !(field in manifest))
    .map((field) => `MISSING_REQUIRED_FIELD:${field}`);

  const pageErrors = Array.isArray(manifest.pages)
    ? manifest.pages.flatMap((page, pageIndex) => validatePage(page, pageIndex))
    : ['INVALID_PAGES_ARRAY'];

  return [...errors, ...pageErrors];
}

function validatePage(page, pageIndex) {
  const slugErrors = typeof page.slug === 'string' && page.slug.length > 0
    ? []
    : [`INVALID_PAGE_SLUG:${pageIndex}`];

  const slots = Array.isArray(page.slots) ? page.slots : [];
  const slotArrayErrors = Array.isArray(page.slots) ? [] : [`INVALID_SLOTS_ARRAY:${pageIndex}`];
  const slotErrors = slots.flatMap((slot, slotIndex) => validateSlot(slot, pageIndex, slotIndex));

  return [...slugErrors, ...slotArrayErrors, ...slotErrors];
}

function validateSlot(slot, pageIndex, slotIndex) {
  const slotPath = `${pageIndex}.${slotIndex}`;
  const slotIdErrors = validSlotIds.has(slot.slot_id) ? [] : [`INVALID_SLOT_ID:${slotPath}`];
  const ogCardErrors = slot.slot_id === 'og_card' && !slot.text_safe_area
    ? [`MISSING_TEXT_SAFE_AREA:${slotPath}`]
    : [];
  const exifErrors = slot.exif_required === 'stripped' ? [] : [`INVALID_EXIF_REQUIRED:${slotPath}`];
  const dropPathErrors = typeof slot.drop_path === 'string' && slot.drop_path.length > 0
    ? []
    : [`INVALID_DROP_PATH:${slotPath}`];

  return [...slotIdErrors, ...ogCardErrors, ...exifErrors, ...dropPathErrors];
}

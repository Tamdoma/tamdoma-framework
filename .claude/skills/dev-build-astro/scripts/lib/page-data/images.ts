/**
 * images.ts — image fold for one section entry (plan D7). Declared
 * section.images[] slots resolve alt from by_page[member], the asset
 * identity from the assignment manifest (source_identity), and the media
 * record from the site media map; the component map supplies the
 * imageTreatment (via imageVariant when the section carries one).
 * Check mode validates the alt of slots that hold a photo, since empty
 * slots are filled later; no image prop is written.
 */

export interface FoldReport {
  code: string;
  detail?: string;
}

interface FoldContext {
  member: string;
  sectionCid: string;
  check: boolean;
  // Custom (composition-v1) sections carry alt on the images[] item
  // itself; template slots carry it under by_page[member].alt.
  customAlt?: boolean;
  assignments: Map<string, string>;
  mediaEntries: Record<string, Record<string, unknown>> | null;
  componentMap: Record<string, Record<string, unknown>> | null;
  report: (misfit: FoldReport) => void;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// One declared images[] item -> the folded prop, or null on a misfit.
function foldOne(slot: Record<string, unknown>, section: Record<string, unknown>, ctx: FoldContext): Record<string, unknown> | null {
  const slotName = typeof slot.slot === 'string' && slot.slot !== '' ? slot.slot : 'image';
  const byPage = isRecord(slot.by_page) ? slot.by_page[ctx.member] : undefined;
  const memberRow = isRecord(byPage) ? byPage : undefined;
  const alt = ctx.customAlt === true
    ? (typeof slot.alt === 'string' && slot.alt !== '' ? slot.alt : null)
    : memberRow !== undefined && typeof memberRow.alt === 'string' && memberRow.alt !== ''
      ? memberRow.alt
      : null;
  if (ctx.check && typeof (ctx.customAlt === true ? slot : memberRow)?.media_path !== 'string') return null;
  if (alt === null) {
    ctx.report({ code: 'IMAGE_ALT_MISSING', detail: ctx.sectionCid + ' ' + slotName });
    return null;
  }
  if (ctx.check) return null;

  const identity = ctx.assignments.get(ctx.member + '|' + ctx.sectionCid + '|' + slotName);
  const media = identity !== undefined && ctx.mediaEntries !== null ? ctx.mediaEntries[identity] : undefined;
  if (identity === undefined || media === undefined) {
    ctx.report({ code: 'IMAGE_IDENTITY_MISSING', detail: ctx.sectionCid + ' ' + slotName });
    return null;
  }
  const component = ctx.componentMap?.[typeof section.component === 'string' ? section.component : ''];
  const imageVariant = isRecord(component) && typeof component.imageVariant === 'string'
    ? ctx.componentMap?.[component.imageVariant]
    : undefined;
  const treatment = isRecord(imageVariant) ? imageVariant.imageTreatment
    : isRecord(component) ? component.imageTreatment
    : undefined;
  const out: Record<string, unknown> = {
    slot: slotName,
    src: media.url,
    alt,
  };
  if (media.width !== undefined) out.width = media.width;
  if (media.height !== undefined) out.height = media.height;
  if (media.candidates !== undefined) out.candidates = media.candidates;
  if (treatment !== undefined) out.treatment = treatment;
  out.source = 'composition';
  return out;
}

/**
 * Folds section.images[] into entry.images (+ the image alias on a single
 * slot). Returns the folded array (check mode: empty).
 */
export function foldSectionImages(
  section: Record<string, unknown>,
  entry: Record<string, unknown>,
  ctx: FoldContext
): void {
  const declared = Array.isArray(section.images)
    ? section.images.filter(isRecord)
    : isRecord(section.image) || section.variant === 'image'
      ? [{ ...(isRecord(section.image) ? section.image : {}), slot: 'image' }]
      : [];
  if (declared.length === 0) return;
  const folded = declared
    .map((slot) => foldOne(slot, section, ctx))
    .filter((image): image is Record<string, unknown> => image !== null);
  if (ctx.check) return;
  entry.images = folded;
  if (folded.length === 1) entry.image = folded[0];
}

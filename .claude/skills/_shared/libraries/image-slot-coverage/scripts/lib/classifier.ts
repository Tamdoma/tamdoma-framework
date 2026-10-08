import type { CoverageContext, ImageCoverageFinding, ImageSlot, MediaKind, PageCoverage, RenderedImage, RenderedMarkupSlot, VideoBinding } from './types';
import { isFailClassification } from './types';
import type { RenderedPageImages } from './rendered-images';
import { resolveSrc, type SrcResolution } from './src-resolution';
import { slotFromMarkup } from './slot-discovery';

export function classifyCoverage(context: CoverageContext, slots: ImageSlot[], renderedPages: RenderedPageImages[]): PageCoverage[] {
  return renderedPages.map((renderedPage) => {
    const usedImageIndexes = new Set<number>();
    const pageSlots = slots.filter((slot) => slot.page_route === renderedPage.page.route);
    const slotFindings = pageSlots.map((slot) => classifyExpectedSlot(context, slot, renderedPage.images, usedImageIndexes));
    const markupSlots = pageSlots.length === 0
      ? renderedPage.markup_slots.map((slot) => classifyMarkupSlot(context, slot))
      : [];
    const unmatchedImages = renderedPage.images
      .filter((image) => !usedImageIndexes.has(image.index))
      .map((image) => classifyRenderedMedia(context, image));
    const classifications = [...slotFindings, ...markupSlots, ...unmatchedImages].sort(sortFinding);
    const findings = classifications.filter((finding) => isFailClassification(finding.classification));
    return {
      route: renderedPage.page.route,
      html_file: renderedPage.page.file_path,
      slots_checked: pageSlots.length + markupSlots.length,
      images_checked: renderedPage.images.filter((image) => image.media_kind === 'image').length,
      media_checked: renderedPage.images.filter((image) => image.media_kind === 'video').length,
      findings,
      classifications,
    };
  });
}

function classifyExpectedSlot(context: CoverageContext, slot: ImageSlot, images: RenderedImage[], usedImageIndexes: Set<number>): ImageCoverageFinding {
  const image = matchingImage(slot, images, usedImageIndexes);
  if (image === undefined) {
    return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, '', 'EMPTY', 'Render an img for this required image slot.', slot.source, 'image');
  }
  usedImageIndexes.add(image.index);
  const resolution = applyApprovedSourceTrace(context, resolveSrc(image.src, image.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, image.media_kind));
  return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, image.src, resolution.classification, resolution.remediation_hint, slot.source, image.media_kind);
}

function classifyMarkupSlot(context: CoverageContext, markupSlot: RenderedMarkupSlot): ImageCoverageFinding {
  const slot = slotFromMarkup(markupSlot.page_route, markupSlot.component_id, markupSlot.slot_id);
  const resolution = applyApprovedSourceTrace(context, resolveSrc(markupSlot.src, markupSlot.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, markupSlot.media_kind));
  return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, markupSlot.src, resolution.classification, resolution.remediation_hint, slot.source, markupSlot.media_kind);
}

function classifyRenderedMedia(context: CoverageContext, media: RenderedImage): ImageCoverageFinding {
  const resolution = resolveSrc(media.src, media.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, media.media_kind, media.binding);
  const fallbackComponent = media.media_kind === 'video' ? 'rendered-video' : 'rendered-img';
  const fallbackSlot = media.media_kind === 'video' ? `video-${media.index + 1}` : `img-${media.index + 1}`;
  return finding(
    media.page_route,
    media.component_id.length === 0 ? fallbackComponent : media.component_id,
    media.slot_id.length === 0 ? fallbackSlot : media.slot_id,
    media.src,
    resolution.classification,
    resolution.remediation_hint,
    'rendered-markup-data-slot',
    media.media_kind,
    media.binding,
  );
}

function matchingImage(slot: ImageSlot, images: RenderedImage[], usedImageIndexes: Set<number>): RenderedImage | undefined {
  const unused = images.filter((image) => image.media_kind === 'image' && !usedImageIndexes.has(image.index));
  if (slot.expected_src.length > 0) {
    const bySrc = unused.find((image) => image.src === slot.expected_src);
    if (bySrc !== undefined) return bySrc;
  }
  const byComponentAndSlot = unused.find((image) => {
    const componentMatches = image.component_id === slot.component_or_section_id;
    const slotMatches = image.slot_id === slot.slot_id || image.slot_id === 'image' || image.slot_id.length === 0;
    return componentMatches && slotMatches;
  });
  if (byComponentAndSlot !== undefined) return byComponentAndSlot;
  const byComponent = unused.find((image) => image.component_id === slot.component_or_section_id);
  if (byComponent !== undefined) return byComponent;
  return unused.length === 1 ? unused[0] : undefined;
}

function applyApprovedSourceTrace(context: CoverageContext, resolution: SrcResolution): SrcResolution {
  if (resolution.classification !== 'RESOLVED') return resolution;
  if (context.approved_image_sources.length === 0) return resolution;
  const approved = context.approved_image_sources.some((entry) => entry.normalized_src === resolution.normalized_src);
  const excepted = context.local_provenance_exceptions.some((entry) => entry.normalized_src === resolution.normalized_src);
  if (approved || excepted) return resolution;
  return {
    classification: 'UNAPPROVED_SRC',
    remediation_hint: 'Wire this image slot to an approved design asset or add a local provenance exception.',
    normalized_src: resolution.normalized_src,
  };
}

function finding(
  pageRoute: string,
  componentOrSectionId: string,
  slotId: string,
  observedSrc: string,
  classification: ImageCoverageFinding['classification'],
  remediationHint: string,
  source: ImageCoverageFinding['source'],
  mediaKind: MediaKind,
  binding?: VideoBinding,
): ImageCoverageFinding {
  const src = observedSrc.length === 0 ? '(empty)' : observedSrc;
  const mediaSegments = binding === undefined ? `${slotId}: ${src}` : `${slotId}: ${mediaKind}: ${binding}: ${src}`;
  const citation = isFailClassification(classification)
    ? `FAIL: ${classification}: ${pageRoute}: ${componentOrSectionId}: ${mediaSegments}: ${remediationHint}`
    : `PASS: ${classification}: ${pageRoute}: ${componentOrSectionId}: ${mediaSegments}`;
  return {
    page_route: pageRoute,
    component_or_section_id: componentOrSectionId,
    slot_id: slotId,
    observed_src: observedSrc,
    classification,
    remediation_hint: remediationHint,
    source,
    citation,
    media_kind: mediaKind,
    binding,
  };
}

function sortFinding(left: ImageCoverageFinding, right: ImageCoverageFinding): number {
  return `${left.page_route}|${left.component_or_section_id}|${left.slot_id}|${left.binding ?? ''}|${left.classification}`.localeCompare(`${right.page_route}|${right.component_or_section_id}|${right.slot_id}|${right.binding ?? ''}|${right.classification}`);
}

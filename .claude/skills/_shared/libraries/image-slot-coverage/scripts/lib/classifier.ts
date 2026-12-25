import type { CoverageContext, ImageCoverageFinding, ImageSlot, MediaKind, PageCoverage, RenderedImage, RenderedMarkupSlot, VideoBinding } from './types';
import { isFailClassification } from './types';
import type { RenderedPageImages } from './rendered-images';
import { covers, paintedSize, type BackgroundsByPage, type CssBackground, type SectionBackgrounds } from './rendered-backgrounds';
import { normalizeProvenanceSrc, resolveSrc, type SrcResolution } from './src-resolution';
import { slotFromMarkup } from './slot-discovery';

export function classifyCoverage(context: CoverageContext, slots: ImageSlot[], renderedPages: RenderedPageImages[], backgroundsByPage?: BackgroundsByPage): PageCoverage[] {
  return renderedPages.map((renderedPage) => {
    const sections = backgroundsByPage?.get(renderedPage.page.route) ?? [];
    const usedImageIndexes = new Set<number>();
    const pageSlots = slots.filter((slot) => slot.page_route === renderedPage.page.route);
    const slotFindings = pageSlots.map((slot) => classifyExpectedSlot(context, slot, renderedPage.images, usedImageIndexes, sections, renderedPage.page.file_path));
    const markupSlots = pageSlots.length === 0
      ? renderedPage.markup_slots.map((slot) => classifyMarkupSlot(context, slot, sections))
      : [];
    const unmatchedImages = renderedPage.images
      .filter((image) => !usedImageIndexes.has(image.index))
      .map((image) => classifyRenderedMedia(context, image, sections));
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

function classifyExpectedSlot(context: CoverageContext, slot: ImageSlot, images: RenderedImage[], usedImageIndexes: Set<number>, sections: SectionBackgrounds[], pageFile: string): ImageCoverageFinding {
  const image = matchingImage(slot, images, usedImageIndexes);
  if (image === undefined || image.src.trim().length === 0) {
    const css = cssSlotFinding(context, slot, sections, pageFile);
    if (css !== undefined) {
      if (image !== undefined) usedImageIndexes.add(image.index);
      return css;
    }
    if (image === undefined) {
      return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, '', 'EMPTY', 'Render an img for this required image slot.', slot.source, 'image');
    }
  }
  usedImageIndexes.add(image.index);
  const resolution = applyApprovedSourceTrace(context, resolveSrc(image.src, image.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, image.media_kind));
  return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, image.src, resolution.classification, resolution.remediation_hint, slot.source, image.media_kind);
}

function classifyMarkupSlot(context: CoverageContext, markupSlot: RenderedMarkupSlot, sections: SectionBackgrounds[]): ImageCoverageFinding {
  const slot = slotFromMarkup(markupSlot.page_route, markupSlot.component_id, markupSlot.slot_id);
  if (markupSlot.src.trim().length === 0) {
    const css = cssSlotFinding(context, slot, sections, markupSlot.page_file);
    if (css !== undefined) return css;
  }
  const resolution = applyApprovedSourceTrace(context, resolveSrc(markupSlot.src, markupSlot.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, markupSlot.media_kind));
  return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, markupSlot.src, resolution.classification, resolution.remediation_hint, slot.source, markupSlot.media_kind);
}

function cssSlotFinding(context: CoverageContext, slot: ImageSlot, sections: SectionBackgrounds[], pageFile: string): ImageCoverageFinding | undefined {
  const candidate = chosenBackground(context, sections, slot.component_or_section_id, slot.expected_src);
  if (candidate === undefined) return undefined;
  const resolution = applyApprovedSourceTrace(context, resolveSrc(candidate.src, pageFile, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, 'image'));
  return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, candidate.src, resolution.classification, resolution.remediation_hint, slot.source, 'image');
}

function chosenBackground(context: CoverageContext, sections: SectionBackgrounds[], componentId: string, expectedSrc: string): CssBackground | undefined {
  const candidates = eligibleBackgrounds(context, sections, componentId);
  return candidates.find((candidate) => candidate.src === expectedSrc) ?? candidates[0];
}

function eligibleBackgrounds(context: CoverageContext, sections: SectionBackgrounds[], componentId: string): CssBackground[] {
  const section = sections.find((entry) => entry.componentId === componentId);
  if (section === undefined) return [];
  return section.backgrounds.filter((background) => isEligibleBackground(context, background));
}

function isEligibleBackground(context: CoverageContext, background: CssBackground): boolean {
  if (/^data:/i.test(background.src)) return false;
  if (isSvgSrc(background.src) && !isApproved(context, background.src)) return false;
  return true;
}

function isEligiblePosterBackground(background: CssBackground): boolean {
  return !/^data:/i.test(background.src);
}

function isSvgSrc(src: string): boolean {
  return /\.svg$/i.test(src.split(/[?#]/)[0] ?? '');
}

function isApproved(context: CoverageContext, src: string): boolean {
  const normalized = normalizeProvenanceSrc(src);
  return context.approved_image_sources.some((entry) => entry.normalized_src === normalized);
}

function classifyRenderedMedia(context: CoverageContext, media: RenderedImage, sections: SectionBackgrounds[]): ImageCoverageFinding {
  const fallbackComponent = media.media_kind === 'video' ? 'rendered-video' : 'rendered-img';
  const fallbackSlot = media.media_kind === 'video' ? `video-${media.index + 1}` : `img-${media.index + 1}`;
  const componentId = media.component_id.length === 0 ? fallbackComponent : media.component_id;
  const slotId = media.slot_id.length === 0 ? fallbackSlot : media.slot_id;
  if (media.media_kind === 'video' && media.binding === 'poster' && media.src.trim().length === 0) {
    const css = cssPosterFinding(context, media, sections, componentId, slotId);
    if (css !== undefined) return css;
  }
  const resolution = resolveSrc(media.src, media.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, media.media_kind, media.binding);
  return finding(
    media.page_route,
    componentId,
    slotId,
    media.src,
    resolution.classification,
    resolution.remediation_hint,
    'rendered-markup-data-slot',
    media.media_kind,
    media.binding,
  );
}

function cssPosterFinding(context: CoverageContext, media: RenderedImage, sections: SectionBackgrounds[], componentId: string, slotId: string): ImageCoverageFinding | undefined {
  for (const section of sections) {
    const video = section.videos.find((entry) => entry.componentId === media.component_id && entry.slotId === media.slot_id);
    if (video === undefined || !(video.rect.width > 0 && video.rect.height > 0)) continue;
    const candidate = section.backgrounds
      .filter((background) => isEligiblePosterBackground(background))
      .find((background) => covers(background.rect, video.rect) && isPaintedLargeEnough(background, video.rect.width, video.rect.height));
    if (candidate === undefined) continue;
    const resolution = resolveSrc(candidate.src, media.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, 'video', 'poster');
    return finding(media.page_route, componentId, slotId, candidate.src, resolution.classification, resolution.remediation_hint, 'rendered-markup-data-slot', 'video', 'poster');
  }
  return undefined;
}

function isPaintedLargeEnough(background: CssBackground, videoWidth: number, videoHeight: number): boolean {
  const painted = paintedSize(background);
  return painted.width >= videoWidth - 1 || painted.height >= videoHeight - 1;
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

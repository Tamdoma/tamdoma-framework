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
    const brokenImgSlots = new Set<ImageCoverageFinding>();
    const slotFindings = pageSlots.map((slot) => classifyExpectedSlot(context, slot, renderedPage.images, usedImageIndexes, brokenImgSlots));
    const markupSlots = pageSlots.length === 0
      ? renderedPage.markup_slots.map((slot) => classifyMarkupSlot(context, slot))
      : [];
    const filledSlots = fillCssSlots(context, [...slotFindings, ...markupSlots], pageSlots, sections, renderedPage.page.file_path, brokenImgSlots);
    const unmatchedImages = renderedPage.images
      .filter((image) => !usedImageIndexes.has(image.index))
      .flatMap((image) => classifyRenderedMedia(context, image, sections));
    const classified = [...filledSlots, ...unmatchedImages];
    const checked = new Set(classified.map((entry) => entry.observed_src));
    for (const section of sections) {
      for (const { src } of section.backgrounds) {
        if (checked.has(src)) continue;
        checked.add(src);
        const resolution = resolveSrc(src, renderedPage.page.file_path, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions);
        classified.push(finding(renderedPage.page.route, section.componentId ?? 'rendered-video', 'background', src, resolution.classification, resolution.remediation_hint, 'rendered-markup-data-slot', 'image'));
      }
    }
    const classifications = classified.sort(sortFinding);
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

function classifyExpectedSlot(context: CoverageContext, slot: ImageSlot, images: RenderedImage[], usedImageIndexes: Set<number>, brokenImgSlots: Set<ImageCoverageFinding>): ImageCoverageFinding {
  const image = matchingImage(slot, images, usedImageIndexes);
  if (image === undefined) {
    return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, '', 'EMPTY', 'Render an img for this required image slot.', slot.source, 'image');
  }
  usedImageIndexes.add(image.index);
  const resolution = applyApprovedSourceTrace(context, resolveSrc(image.src, image.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, image.media_kind));
  const result = finding(slot.page_route, slot.component_or_section_id, slot.slot_id, image.src, resolution.classification, resolution.remediation_hint, slot.source, image.media_kind);
  if (result.classification === 'EMPTY') brokenImgSlots.add(result);
  return result;
}

function classifyMarkupSlot(context: CoverageContext, markupSlot: RenderedMarkupSlot): ImageCoverageFinding {
  const slot = slotFromMarkup(markupSlot.page_route, markupSlot.component_id, markupSlot.slot_id);
  const resolution = applyApprovedSourceTrace(context, resolveSrc(markupSlot.src, markupSlot.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, markupSlot.media_kind));
  return finding(slot.page_route, slot.component_or_section_id, slot.slot_id, markupSlot.src, resolution.classification, resolution.remediation_hint, slot.source, markupSlot.media_kind);
}

function fillCssSlots(context: CoverageContext, findings: ImageCoverageFinding[], slots: ImageSlot[], sections: SectionBackgrounds[], pageFile: string, brokenImgSlots: Set<ImageCoverageFinding>): ImageCoverageFinding[] {
  const sources = findings.map(() => new Set<string>());
  for (const section of sections) {
    const available = section.backgrounds.filter(({ src }) => !isSvgSrc(src) || isApproved(context, src));
    // A slot whose img has no src stays EMPTY: a CSS photo must not hide the broken img.
    const remaining = new Set(findings.flatMap((entry, index) =>
      entry.classification === 'EMPTY' && !brokenImgSlots.has(entry) && entry.component_or_section_id === section.componentId ? [index] : []));
    // Reserve exact matches before an earlier slot takes a later slot's only photo.
    for (const index of remaining) {
      const expected = slots[index]?.expected_src;
      const match = available.findIndex((photo) => photo.src === expected);
      if (match < 0) continue;
      sources[index].add(available.splice(match, 1)[0].src);
      remaining.delete(index);
    }
    for (const index of remaining) {
      const photo = available.shift();
      if (photo) sources[index].add(photo.src);
    }
  }
  return findings.flatMap((entry, index) => {
    if (sources[index].size === 0) return [entry];
    return [...sources[index]].map((src) => {
      const resolution = applyApprovedSourceTrace(context, resolveSrc(src, pageFile, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, 'image'));
      return finding(entry.page_route, entry.component_or_section_id, entry.slot_id, src, resolution.classification, resolution.remediation_hint, entry.source, 'image');
    });
  });
}

function isSvgSrc(src: string): boolean {
  return /\.svg$/i.test(src.split(/[?#]/)[0] ?? '');
}

function isApproved(context: CoverageContext, src: string): boolean {
  const normalized = normalizeProvenanceSrc(src);
  return context.approved_image_sources.some((entry) => entry.normalized_src === normalized);
}

function classifyRenderedMedia(context: CoverageContext, media: RenderedImage, sections: SectionBackgrounds[]): ImageCoverageFinding[] {
  const fallbackComponent = media.media_kind === 'video' ? 'rendered-video' : 'rendered-img';
  const fallbackSlot = media.media_kind === 'video' ? `video-${media.index + 1}` : `img-${media.index + 1}`;
  const componentId = media.component_id.length === 0 ? fallbackComponent : media.component_id;
  const slotId = media.slot_id.length === 0 ? fallbackSlot : media.slot_id;
  if (media.media_kind === 'video' && media.binding === 'poster' && media.src.trim().length === 0) {
    const posters = new Set<string>();
    for (const section of sections) {
      const video = section.videos.find((entry) => entry.posterIndex === media.index);
      if (!video || video.rect.width <= 0 || video.rect.height <= 0) continue;
      const candidate = section.backgrounds.find((background) =>
        covers(background.rect, video.rect) && isPaintedLargeEnough(background, video.rect.width, video.rect.height));
      if (candidate) posters.add(candidate.src);
    }
    if (posters.size > 0) return [...posters].map((src) => mediaFinding(context, media, componentId, slotId, src));
  }
  return [mediaFinding(context, media, componentId, slotId, media.src)];
}

function mediaFinding(context: CoverageContext, media: RenderedImage, componentId: string, slotId: string, src: string): ImageCoverageFinding {
  const resolution = resolveSrc(src, media.page_file, context.dist_path, context.known_external_allowlist, context.local_provenance_exceptions, media.media_kind, media.binding);
  return finding(media.page_route, componentId, slotId, src, resolution.classification, resolution.remediation_hint, 'rendered-markup-data-slot', media.media_kind, media.binding);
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

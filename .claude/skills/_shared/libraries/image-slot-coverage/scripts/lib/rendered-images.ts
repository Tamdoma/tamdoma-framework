import { readFileSync } from 'node:fs';
import { parse, type HTMLElement } from 'node-html-parser';
import type { HtmlPage, RenderedImage, RenderedMarkupSlot, VideoBinding } from './types';

export interface RenderedPageImages {
  page: HtmlPage;
  images: RenderedImage[];
  markup_slots: RenderedMarkupSlot[];
}

export function extractRenderedPageImages(pages: HtmlPage[]): RenderedPageImages[] {
  return pages.map((page) => {
    const root = parse(readFileSync(page.file_path, 'utf8'));
    const imageNodes = [
      ...root.querySelectorAll('img'),
      ...root.querySelectorAll('noscript').flatMap((node) => parse(node.innerHTML).querySelectorAll('img')),
    ];
    const videoNodes = [
      ...root.querySelectorAll('video'),
      ...root.querySelectorAll('noscript').flatMap((node) => parse(node.innerHTML).querySelectorAll('video')),
    ];
    const media = [
      ...imageNodes.map((node) => renderedImage(page, node)),
      ...videoNodes.flatMap((node) => renderedVideo(page, node)),
    ];
    const images = media.map((entry, index) => ({ ...entry, index }));
    const markupSlots = root.querySelectorAll('[data-slot="image"]').flatMap((node, index) => renderedMarkupSlot(page, node, index));
    return {
      page,
      images,
      markup_slots: markupSlots,
    };
  });
}

function renderedImage(page: HtmlPage, node: HTMLElement): Omit<RenderedImage, 'index'> {
  return {
    page_route: page.route,
    page_file: page.file_path,
    src: attribute(node, 'src').trim(),
    alt: attribute(node, 'alt').trim(),
    component_id: attribute(node, 'data-component').trim(),
    slot_id: attribute(node, 'data-slot').trim(),
    media_kind: 'image',
  };
}

function renderedVideo(page: HtmlPage, node: HTMLElement): Array<Omit<RenderedImage, 'index'>> {
  const srcAttribute = attribute(node, 'src').trim();
  const src = srcAttribute.length > 0 ? srcAttribute : attribute(node, 'data-src').trim();
  const sources = node.querySelectorAll('source').map((source) => attribute(source, 'src').trim());
  const bindings: Array<{ binding: VideoBinding; src: string }> = [
    { binding: 'poster', src: attribute(node, 'poster').trim() },
    ...(src.length > 0 ? [{ binding: 'src' as const, src }] : []),
    ...sources.map((sourceSrc) => ({ binding: 'source' as const, src: sourceSrc })),
  ];
  if (bindings.length === 1) bindings.push({ binding: 'src', src: '' });
  return bindings.map((entry) => ({
    page_route: page.route,
    page_file: page.file_path,
    src: entry.src,
    alt: '',
    component_id: attribute(node, 'data-component').trim(),
    slot_id: attribute(node, 'data-slot').trim(),
    media_kind: 'video' as const,
    binding: entry.binding,
  }));
}

function renderedMarkupSlot(page: HtmlPage, node: HTMLElement, index: number): RenderedMarkupSlot[] {
  if (node.tagName.toLowerCase() === 'img') return [];
  const childImage = node.querySelector('img');
  return [{
    page_route: page.route,
    page_file: page.file_path,
    index,
    src: childImage === null ? '' : attribute(childImage, 'src').trim(),
    component_id: attribute(node, 'data-component').trim(),
    slot_id: attribute(node, 'data-slot').trim(),
    media_kind: 'image',
  }];
}

function attribute(node: HTMLElement, name: string): string {
  const value = node.getAttribute(name);
  return value === undefined ? '' : value;
}

import { readFileSync } from 'node:fs';
import { parse, type HTMLElement } from 'node-html-parser';
import type { HtmlPage, RenderedImage, RenderedMarkupSlot } from './types';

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
    const images = imageNodes.map((node, index) => renderedImage(page, node, index));
    const markupSlots = root.querySelectorAll('[data-slot="image"]').flatMap((node, index) => renderedMarkupSlot(page, node, index));
    return {
      page,
      images,
      markup_slots: markupSlots,
    };
  });
}

function renderedImage(page: HtmlPage, node: HTMLElement, index: number): RenderedImage {
  return {
    page_route: page.route,
    page_file: page.file_path,
    index,
    src: attribute(node, 'src').trim(),
    alt: attribute(node, 'alt').trim(),
    component_id: attribute(node, 'data-component').trim(),
    slot_id: attribute(node, 'data-slot').trim(),
  };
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
  }];
}

function attribute(node: HTMLElement, name: string): string {
  const value = node.getAttribute(name);
  return value === undefined ? '' : value;
}

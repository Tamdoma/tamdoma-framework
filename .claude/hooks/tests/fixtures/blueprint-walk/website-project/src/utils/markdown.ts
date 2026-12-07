import { inlineMarkdown } from './markdown-guard';
import MarkdownIt from 'markdown-it';

const mdit = new MarkdownIt({ html: false, linkify: false });

export function md(src: string): string {
  return mdit.render(src ?? '');
}

export function mdInline(src: string): string {
  return mdit.renderInline(src ?? '');
}

export { inlineMarkdown };

// src/utils/inner-content-styles.ts
// Tailwind child selectors that counteract Preflight CSS reset on ALL elements md() can produce.
// MUST be applied to every <div set:html={md(...)}> container.

export const contentAreaClasses: string = [
  // Paragraphs
  '[&>p]:mb-4 [&>p:last-child]:mb-0',
  // Headings
  '[&>h3]:text-xl [&>h3]:font-semibold [&>h3]:mt-6 [&>h3]:mb-3 [&>h3]:text-role-heading',
  '[&>h4]:text-lg [&>h4]:font-semibold [&>h4]:mt-4 [&>h4]:mb-2 [&>h4]:text-role-heading',
  // Lists
  '[&>ul]:list-disc [&>ul]:pl-6 [&>ul]:mb-4',
  '[&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:mb-4',
  '[&_li]:mb-2',
  // Blockquote
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:text-role-muted [&>blockquote]:mb-4',
  // Table
  '[&>table]:w-full [&>table]:mb-4 [&_th]:border [&_th]:px-3 [&_th]:py-2 [&_th]:bg-surface-card [&_th]:text-role-body [&_td]:border [&_td]:px-3 [&_td]:py-2',
  // Horizontal rule
  '[&>hr]:my-6 [&>hr]:border-border',
  // Links
  '[&_a]:underline [&_a]:text-role-link',
  // Strong
  '[&_strong]:font-semibold',
].join(' ');

// Compact variant for FAQ answers and other tight contexts
export const contentAreaClassesTight: string = [
  '[&>p]:mb-3 [&>p:last-child]:mb-0',
  '[&>h3]:text-lg [&>h3]:font-semibold [&>h3]:mt-4 [&>h3]:mb-2',
  '[&>h4]:text-base [&>h4]:font-semibold [&>h4]:mt-3 [&>h4]:mb-1',
  '[&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-3',
  '[&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-3',
  '[&_li]:mb-1',
  '[&>blockquote]:border-l-4 [&>blockquote]:border-primary/30 [&>blockquote]:pl-3 [&>blockquote]:italic [&>blockquote]:text-role-muted [&>blockquote]:mb-3',
  '[&>table]:w-full [&>table]:mb-3 [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1',
  '[&>hr]:my-4 [&>hr]:border-border',
  '[&_a]:underline [&_a]:text-role-link',
  '[&_strong]:font-semibold',
].join(' ');

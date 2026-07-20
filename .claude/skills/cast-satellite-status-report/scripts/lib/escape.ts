export interface SafeHrefAccepted {
  ok: true;
  href: string;
}

export interface SafeHrefRejected {
  ok: false;
  text: string;
  warning: string;
}

export type SafeHrefResult = SafeHrefAccepted | SafeHrefRejected;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeHref(value: string): SafeHrefResult {
  if (/^#[A-Za-z0-9_-]+$/.test(value)) return { ok: true, href: value };
  const parsed = new URL(value, 'https://status.local/');
  if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && value.trim().toLowerCase().startsWith(parsed.protocol)) {
    return { ok: true, href: value };
  }
  return { ok: false, text: value, warning: `Rejected URL scheme: ${parsed.protocol}` };
}

export function escapeForHtmlComment(value: string): string {
  return value.replace(/--/g, '- -').replace(/>/g, '&gt;');
}

export function escapeForIdAttribute(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9_-]/g, '_');
}

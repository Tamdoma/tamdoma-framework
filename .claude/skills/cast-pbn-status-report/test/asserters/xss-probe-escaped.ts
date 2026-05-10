export function assertXssProbeEscaped(html: string): void {
  if (html.includes('<script>alert(1)</script>')) throw new Error('script probe was not escaped');
  if (/<[^>]+\sonerror\s*=/i.test(html)) throw new Error('inline handler probe was not escaped');
  if (/\s(?:href|src)\s*=\s*["']javascript:/i.test(html)) throw new Error('javascript URL probe was not escaped');
  if (!html.includes('&lt;script&gt;alert(1)&lt;/script&gt;')) throw new Error('escaped script probe missing');
}

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { validatePhotoEntries } from '/home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/scripts/photo-image.ts';

type Job = { site: string; page: string; subject: string; direction: string };
const key: string = process.env.OPENAI_API_KEY ?? '';
if (key === '') throw new Error('OPENAI_API_KEY absent from env');
const CONSTRAINTS: string = 'Photorealistic photograph, 3:2 landscape. People unidentifiable or absent (face turned away, cropped or out of frame). Treatment or equipment visible. No text, logos, brand names, watermarks or readable screens. Not presented as any actual clinic or staff.';
const jobs: Job[] = [
  { site: 'site-01', page: '/lip-filler/', subject: 'A hyaluronic acid lip filler treatment in progress: gloved hands of a practitioner holding a fine syringe near the lips of a reclining client, sterile tray with gauze nearby', direction: 'Soft morning window light, warm neutral palette of cream and sand, close framing, shallow depth of field, calm mood' },
  { site: 'site-02', page: '/lip-filler/', subject: 'A hyaluronic acid lip filler treatment in progress: gloved hands of a practitioner holding a fine syringe near the lips of a reclining client, sterile tray with gauze nearby', direction: 'Cool even clinical daylight, white and pale teal palette, wider framing showing the treatment chair, crisp focus, precise modern mood' },
];
const MAX_ATTEMPTS: number = 4;
let sent: number = 0;
const records: object[] = [];
for (const [i, job] of jobs.entries()) {
  const prompt: string = `${job.subject}. ${job.direction}. ${CONSTRAINTS}`;
  for (let attempt = 1; attempt <= 2 && sent < MAX_ATTEMPTS; attempt++) {
    sent++;
    const started: number = Date.now();
    const res: Response = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-2.5-flare-2026-09-08', prompt, size: '1536x1024', quality: 'medium', n: 1, output_format: 'jpeg' }),
    });
    const text: string = await res.text();
    const ms: number = Date.now() - started;
    const rid: string | null = res.headers.get('x-request-id');
    if (!res.ok) {
      records.push({ site: job.site, attempt, status: res.status, request_id: rid, ms, error: text.slice(0, 600) });
      if (res.status === 429 || res.status >= 500) { console.warn(JSON.stringify({ warn: 'transient', status: res.status, request_id: rid })); continue; }
      break;
    }
    const body = JSON.parse(text) as { created: number; data: { b64_json: string; revised_prompt?: string }[]; usage?: object; output_format?: string; size?: string; quality?: string };
    const bytes: Buffer = Buffer.from(body.data[0].b64_json, 'base64');
    const file: string = `${job.site}-lip-filler.jpg`;
    writeFileSync(file, bytes);
    writeFileSync(`${job.site}-response.json`, JSON.stringify({ ...body, data: body.data.map((d) => ({ ...d, b64_json: `<${d.b64_json.length} base64 chars>` })) }, null, 2));
    validatePhotoEntries(
      [{ file, page: job.page, placement: 'hero-image', target: 'hero', decorative: false, alt: 'lip filler treatment' } as never],
      { hero: true, sections: [], blocks: [] },
      { siteId: job.site, page: job.page, file: (n: string) => readFileSync(n) },
    );
    records.push({ site: job.site, attempt, status: res.status, request_id: rid, ms, bytes: bytes.length, magic: bytes.subarray(0, 3).toString('hex'), sha256: createHash('sha256').update(bytes).digest('hex'), usage: body.usage, output_format: body.output_format, size: body.size, quality: body.quality, validatePhotoEntries: 'pass', file });
    break;
  }
}
console.log(JSON.stringify({ requests_sent: sent, records }, null, 2));

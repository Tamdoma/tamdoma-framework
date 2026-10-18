import settings from './upload-settings.json';
import { serveMediaRange } from './media-range.mjs';

const DAY_MS = 86_400_000;

const KEY_PATTERN = new RegExp(
  `^\\d{4}-\\d{2}-\\d{2}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(?:${Object.keys(settings.types).join('|')})$`,
);

const json = (body, status) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const fail = (code, error, status) => json({ error, code }, status);

const safeFileName = (raw) => {
  const name = raw
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'dj')
    .replace(/Đ/g, 'Dj')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(-80);
  return name === '' ? 'file' : name;
};

const readCapped = async (body, cap) => {
  if (body === null) return new Uint8Array(0);
  const reader = body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > cap) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
};

const underLimit = async (binding, key) => (await binding.limit({ key })).success;

const handleUpload = async (request, env) => {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) {
    return fail('ORIGIN', 'Upload must come from this site', 403);
  }
  let rawName;
  try {
    rawName = decodeURIComponent(request.headers.get('x-file-name') ?? '');
  } catch {
    return fail('NAME', 'Missing or invalid X-File-Name header', 400);
  }
  const name = safeFileName(rawName);
  if (!name.includes('.')) {
    return fail('NAME', 'Missing or invalid X-File-Name header', 400);
  }
  const extension = name.slice(name.lastIndexOf('.') + 1);
  if (!Object.hasOwn(settings.types, extension)) {
    return fail('TYPE', `File type .${extension} is not allowed`, 415);
  }
  const contentType = settings.types[extension];
  const host = url.host;
  const ip = request.headers.get('cf-connecting-ip') ?? '';
  if (!(await underLimit(env[settings.rateLimits.uploadIp.binding], `${host}:${ip}`))
    || !(await underLimit(env[settings.rateLimits.uploadSite.binding], host))) {
    return fail('RATE', 'Too many uploads', 429);
  }
  const bytes = await readCapped(request.body, settings.maxFileBytes);
  if (bytes === null) {
    return fail('SIZE', `File is larger than ${settings.maxFileBytes} bytes`, 413);
  }
  if (bytes.byteLength === 0) {
    return fail('EMPTY', 'File is empty', 400);
  }
  const key = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${extension}`;
  await env[settings.r2Binding].put(key, bytes, {
    httpMetadata: { contentType },
    customMetadata: { name },
  });
  return json({ url: `${url.origin}${settings.downloadPrefix}${key}` }, 200);
};

const handleDownload = async (request, env, key) => {
  if (!KEY_PATTERN.test(key)) {
    return fail('KEY', 'Malformed key', 400);
  }
  const [year, month, day] = key.slice(0, 10).split('-').map(Number);
  const today = new Date();
  const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (Math.floor((todayUtc - Date.UTC(year, month - 1, day)) / DAY_MS) > settings.retentionDays) {
    return fail('EXPIRED', 'File was deleted', 410);
  }
  const url = new URL(request.url);
  const ip = request.headers.get('cf-connecting-ip') ?? '';
  if (!(await underLimit(env[settings.rateLimits.downloadIp.binding], `${url.host}:${ip}`))) {
    return fail('RATE', 'Too many downloads', 429);
  }
  const object = await env[settings.r2Binding].get(key);
  if (object === null) {
    return fail('NOT_FOUND', 'File not found', 404);
  }
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  const displayName = object.customMetadata?.name ?? key.slice(key.lastIndexOf('/') + 1);
  headers.set('content-disposition', `attachment; filename="${displayName}"`);
  headers.set('x-content-type-options', 'nosniff');
  headers.set('x-robots-tag', 'noindex');
  headers.set('cache-control', 'private, no-store');
  return new Response(object.body, { status: 200, headers });
};

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === settings.uploadPath) {
      return request.method === 'POST' ? handleUpload(request, env) : fail('METHOD', 'Use POST', 405);
    }
    if (pathname.startsWith(settings.downloadPrefix)) {
      return request.method === 'GET'
        ? handleDownload(request, env, pathname.slice(settings.downloadPrefix.length))
        : fail('METHOD', 'Use GET', 405);
    }
    return serveMediaRange(request, env);
  },
};

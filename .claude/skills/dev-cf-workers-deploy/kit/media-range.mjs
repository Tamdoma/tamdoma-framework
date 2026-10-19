const MEDIA_EXTENSIONS = ["aac", "flac", "m4a", "m4v", "mov", "mp3", "mp4", "ogg", "opus", "wav", "webm"];

export const MEDIA_ROUTE_PATTERNS = MEDIA_EXTENSIONS.flatMap((ext) => [`/*.${ext}`, `/*.${ext.toUpperCase()}`]);

const mediaPathPattern = new RegExp(`\\.(${MEDIA_EXTENSIONS.join("|")})$`, "i");

export const isMediaPath = (pathname) => mediaPathPattern.test(pathname);

// Parses a single satisfiable Range spec against the known asset length.
// Returns null for no/malformed/multi ranges (full 200) and "unsatisfiable"
// for out-of-bounds requests (416 with the real length).
const parseRange = (header, length) => {
  if (header === null) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (match === null) return null;
  const [, startRaw, endRaw] = match;
  if (startRaw === "" && endRaw === "") return null;
  let start;
  let end;
  if (startRaw === "") {
    const suffix = Number(endRaw);
    if (suffix === 0) return "unsatisfiable";
    start = Math.max(0, length - suffix);
    end = length - 1;
  } else {
    start = Number(startRaw);
    end = endRaw === "" ? length - 1 : Number(endRaw);
  }
  if (start >= length || start > end) return "unsatisfiable";
  return { start, end: Math.min(end, length - 1) };
};

const ifRangeMatches = (request, etag) => {
  const ifRange = request.headers.get("if-range");
  if (ifRange === null) return true;
  return etag !== null && ifRange.trim() === etag;
};

const passthrough = (response, headOnly = false) => {
  const headers = new Headers(response.headers);
  headers.set("accept-ranges", "bytes");
  return new Response(headOnly ? null : response.body, { status: response.status, headers });
};

const windowStream = (source, start, end) => {
  const reader = source.getReader();
  let offset = 0;
  let closed = false;
  const finish = async (controller) => {
    if (closed) return;
    closed = true;
    try {
      await reader.cancel();
    } catch {
      // best effort: the window is already emitted
    }
    controller.close();
  };
  return new ReadableStream({
    async pull(controller) {
      for (;;) {
        if (closed) return;
        const { done, value } = await reader.read();
        if (done) {
          closed = true;
          controller.close();
          return;
        }
        const chunkStart = offset;
        const chunkEnd = offset + value.byteLength;
        offset = chunkEnd;
        if (chunkEnd <= start) continue;
        if (chunkStart > end) {
          await finish(controller);
          return;
        }
        const sliceStart = Math.max(start - chunkStart, 0);
        const sliceEnd = Math.min(end - chunkStart + 1, value.byteLength);
        controller.enqueue(value.subarray(sliceStart, sliceEnd));
        if (chunkEnd > end) await finish(controller);
        return;
      }
    },
    async cancel() {
      closed = true;
      await reader.cancel();
    },
  });
};

const fullAssetRequest = (request, method) => {
  const headers = new Headers(request.headers);
  headers.delete("range");
  headers.delete("if-range");
  return new Request(request.url, {
    method: method ?? request.method,
    headers,
    redirect: request.redirect,
  });
};

// workerd asset responses omit Content-Length, so the total is only knowable
// by consuming the stream. The pass keeps O(1) memory and discards chunks;
// the window itself is streamed from a fresh fetch, never buffered.
const countLength = async (response) => {
  const header = response.headers.get("content-length");
  if (header !== null) {
    const parsed = Number(header);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  if (response.body === null) return 0;
  const reader = response.body.getReader();
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
    }
  } finally {
    try {
      await reader.cancel();
    } catch {
      // consumed stream; cancel is best effort
    }
  }
  return total;
};

export const serveMediaRange = async (request, env) => {
  const isGet = request.method === "GET";
  const isHead = request.method === "HEAD";
  const isGetOrHead = isGet || isHead;
  const rangeHeader = isGetOrHead ? request.headers.get("range") : null;
  const source = await env.ASSETS.fetch(fullAssetRequest(request));
  if (source.status !== 200 || rangeHeader === null || !ifRangeMatches(request, source.headers.get("etag"))) {
    return passthrough(source, isHead);
  }
  const declaredLength = Number(source.headers.get("content-length") ?? "NaN");
  let length;
  let sourceConsumed = false;
  if (Number.isFinite(declaredLength) && declaredLength >= 0) {
    length = declaredLength;
  } else if (isHead) {
    length = await countLength(await env.ASSETS.fetch(fullAssetRequest(request, "GET")));
  } else {
    length = await countLength(source);
    sourceConsumed = true;
  }
  const range = parseRange(rangeHeader, length);
  if (range === null) {
    if (sourceConsumed) {
      const full = await env.ASSETS.fetch(fullAssetRequest(request));
      return passthrough(full);
    }
    return passthrough(source, isHead);
  }
  if (range === "unsatisfiable") {
    const headers = new Headers(source.headers);
    headers.set("content-range", `bytes */${length}`);
    headers.set("accept-ranges", "bytes");
    headers.delete("content-length");
    return new Response(null, { status: 416, headers });
  }
  if (isHead) {
    const headers = new Headers(source.headers);
    headers.set("content-range", `bytes ${range.start}-${range.end}/${length}`);
    headers.set("content-length", String(range.end - range.start + 1));
    headers.set("accept-ranges", "bytes");
    return new Response(null, { status: 206, headers });
  }
  const window = await env.ASSETS.fetch(fullAssetRequest(request));
  if (window.status !== 200 || window.body === null) return passthrough(window);
  const headers = new Headers(window.headers);
  headers.set("content-range", `bytes ${range.start}-${range.end}/${length}`);
  headers.set("content-length", String(range.end - range.start + 1));
  headers.set("accept-ranges", "bytes");
  const body = windowStream(window.body, range.start, range.end)
    .pipeThrough(new FixedLengthStream(range.end - range.start + 1));
  return new Response(body, { status: 206, headers });
};

export default {
  async fetch(request, env) {
    return serveMediaRange(request, env);
  },
};

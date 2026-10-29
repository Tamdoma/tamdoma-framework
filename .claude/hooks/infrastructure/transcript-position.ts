// Transcript byte positions (transcript-positions leaf): a position binds a
// transcript file by device and inode at a byte offset, so reconciles read
// only the tail appended since the stamp instead of the whole history. A
// stamp may land mid-line when the transcript ends inside a line at stamp
// time; readers normalize back to the containing line's start so the
// completed line is seen on the next read. Positions advance only past
// complete lines, and a shrunk or replaced (dev/ino-mismatched) transcript
// invalidates the stored position.
import * as fs from 'fs';
import type { TranscriptPosition } from './hook-state-core';

export type { TranscriptPosition };

export function sameTranscriptPosition(left: TranscriptPosition | undefined, right: TranscriptPosition | undefined): boolean {
  return left === undefined || right === undefined
    ? left === right
    : left.path === right.path && left.byte === right.byte && left.dev === right.dev && left.ino === right.ino;
}

// The admission-time stamp: path, current size and the device/inode that
// identify the file. Null when the path is unreadable.
export function stampTranscriptPosition(filePath: string): TranscriptPosition | null {
  try {
    const st = fs.statSync(filePath);
    return { path: filePath, byte: st.size, dev: st.dev, ino: st.ino };
  } catch {
    return null;
  }
}

// The byte just past the line containing `offset`: its closing newline plus
// one, or EOF when the line never ends. The forward read is bounded by the
// line's remaining length.
function lineEndAtOrAfter(fd: number, offset: number, size: number): number {
  const chunk = Buffer.alloc(65_536);
  let cursor = offset;
  while (cursor < size) {
    const read = fs.readSync(fd, chunk, 0, chunk.length, cursor);
    if (read === 0) break;
    const nl = chunk.indexOf(0x0a, 0);
    if (nl !== -1 && nl < read) return cursor + nl + 1;
    cursor += read;
  }
  return size;
}

function isToolUseLine(line: string, toolUseId: string): boolean {
  let entry: { message?: unknown };
  try {
    entry = JSON.parse(line);
  } catch {
    return false;
  }
  const content = (entry?.message as { content?: unknown })?.content;
  return Array.isArray(content) && content.some((block) =>
    block !== null && typeof block === 'object'
    && (block as Record<string, unknown>).type === 'tool_use'
    && (block as Record<string, unknown>).id === toolUseId);
}

// The admission stamp for a call: the byte just past the last transcript
// line carrying the call's tool_use block, so the call's tool_result —
// already appended in a canned transcript or still to land — is always
// inside the resume window. The backward scan reads 64KB windows; a real
// admission finds its call in the first. Lines that only mention the id
// (its own tool_result) never qualify. When the id never appears the stamp
// sits at EOF: only lines after it can carry the result.
export function stampAdmissionPosition(filePath: string, toolUseId: string): TranscriptPosition | null {
  let fd: number;
  let st: fs.Stats;
  try {
    st = fs.statSync(filePath);
    fd = fs.openSync(filePath, 'r');
  } catch {
    return null;
  }
  try {
    let carry = '';
    let end = st.size;
    while (end > 0) {
      const start = Math.max(0, end - 65_536);
      const chunk = Buffer.alloc(end - start);
      const read = fs.readSync(fd, chunk, 0, end - start, start);
      if (read === 0) break;
      if (read < chunk.length) {
        return { path: filePath, byte: st.size, dev: st.dev, ino: st.ino };
      }
      const text = chunk.toString('utf8', 0, read) + carry;
      const idx = text.lastIndexOf(toolUseId);
      if (idx >= 0) {
        const at = start + idx;
        // The containing line usually starts inside this window: find its
        // boundary in the text already read and only walk back for a line
        // that began before it.
        const nl = text.lastIndexOf('\n', idx);
        const lineStart = nl >= 0 ? start + nl + 1 : lineStartOffset(fd, at);
        const lineEnd = lineEndAtOrAfter(fd, at, st.size);
        const line = Buffer.alloc(lineEnd - lineStart);
        if (fs.readSync(fd, line, 0, lineEnd - lineStart, lineStart) === lineEnd - lineStart
          && isToolUseLine(line.toString('utf8'), toolUseId)) {
          return { path: filePath, byte: lineEnd, dev: st.dev, ino: st.ino };
        }
        // A line that merely mentions the id never decides the stamp;
        // resume the scan before it.
        end = lineStart;
        carry = '';
        continue;
      }
      carry = text.slice(0, toolUseId.length);
      end = start;
    }
    return { path: filePath, byte: st.size, dev: st.dev, ino: st.ino };
  } catch {
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

// A stored position holds only for the same file it was taken on: the
// device/inode must match and the file must still reach the stored byte.
export function positionHolds(position: TranscriptPosition): boolean {
  try {
    const st = fs.statSync(position.path);
    return st.dev === position.dev && st.ino === position.ino && st.size >= position.byte;
  } catch {
    return false;
  }
}

// Back the offset up to the start of the line it sits inside. A position at
// a line boundary (the byte before it is a newline) needs no walk; a
// mid-line stamp scans back in bounded windows to its containing line's
// start so the completed line is re-read.
function lineStartOffset(fd: number, byte: number): number {
  if (byte <= 0) return 0;
  const probe = Buffer.alloc(1);
  if (fs.readSync(fd, probe, 0, 1, byte - 1) === 1 && probe[0] === 0x0a) {
    return byte;
  }
  const step = Buffer.alloc(65_536);
  let end = byte;
  while (end > 0) {
    const start = Math.max(0, end - step.length);
    const read = fs.readSync(fd, step, 0, end - start, start);
    for (let i = read - 1; i >= 0; i--) {
      if (step[i] === 0x0a) return start + i + 1;
    }
    if (read < end - start) return 0;
    end = start;
  }
  return 0;
}

export interface TranscriptLine {
  byte: number;
  endByte: number;
  text: string;
}

export interface TranscriptTail {
  lines: TranscriptLine[];
  // The offset a reader may advance its stored position to: the start of the
  // incomplete trailing fragment, or EOF when every line is complete.
  nextByte: number;
  dev: number;
  ino: number;
}

function* completeTranscriptLines(fd: number, fromByte: number): Generator<TranscriptLine, number> {
  const start = lineStartOffset(fd, fromByte);
  const chunk = Buffer.alloc(65_536);
  let carry = Buffer.alloc(0);
  let carryByte = start;
  let cursor = start;
  for (;;) {
    const read = fs.readSync(fd, chunk, 0, chunk.length, cursor);
    if (read === 0) break;
    const buffered = carry.length === 0
      ? chunk.subarray(0, read)
      : Buffer.concat([carry, chunk.subarray(0, read)]);
    let offset = 0;
    for (let end = buffered.indexOf(0x0a, offset); end !== -1; end = buffered.indexOf(0x0a, offset)) {
      yield { byte: carryByte + offset, endByte: carryByte + end + 1, text: buffered.toString('utf8', offset, end) };
      offset = end + 1;
    }
    carryByte += offset;
    cursor += read;
    carry = Buffer.from(buffered.subarray(offset));
  }
  return carryByte;
}

export function* readTranscriptLinesForward(filePath: string, fromByte: number): Generator<TranscriptLine> {
  let fd: number;
  try {
    fd = fs.openSync(filePath, 'r');
  } catch (error) {
    const code: string | undefined = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'EACCES' || code === 'ENOTDIR') return;
    throw error;
  }
  try {
    if (fromByte < fs.fstatSync(fd).size) yield* completeTranscriptLines(fd, fromByte);
  } finally {
    fs.closeSync(fd);
  }
}

// Read the complete lines of a transcript at and after `fromByte`. Null when
// the file is unreadable. An empty tail performs no byte reads at all.
export function readTranscriptTail(filePath: string, fromByte: number): TranscriptTail | null {
  let fd: number;
  try {
    fd = fs.openSync(filePath, 'r');
  } catch {
    return null;
  }
  try {
    const st = fs.fstatSync(fd);
    const meta = { dev: st.dev, ino: st.ino };
    if (fromByte >= st.size) {
      return { lines: [], nextByte: fromByte, ...meta };
    }
    const lines: TranscriptLine[] = [];
    const reader: Generator<TranscriptLine, number> = completeTranscriptLines(fd, fromByte);
    let next: IteratorResult<TranscriptLine, number> = reader.next();
    while (!next.done) {
      lines.push(next.value);
      next = reader.next();
    }
    return { lines, nextByte: next.value, ...meta };
  } catch {
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

// Byte offset of the first line containing `needle`, or null when it never
// appears or the file is unreadable. Used by the inline-interval fallback to
// locate a start line by id substring before parsing forward.
export function firstLineOffsetWith(filePath: string, needle: string): number | null {
  let fd: number;
  try {
    fd = fs.openSync(filePath, 'r');
  } catch {
    return null;
  }
  try {
    const chunk = Buffer.alloc(65_536);
    let carry = '';
    let carryByte = 0;
    let cursor = 0;
    for (;;) {
      const read = fs.readSync(fd, chunk, 0, chunk.length, cursor);
      if (read === 0) break;
      const buffered = carry + chunk.toString('utf8', 0, read);
      let offset = 0;
      for (let end = buffered.indexOf('\n', offset); end !== -1; end = buffered.indexOf('\n', offset)) {
        const line = buffered.slice(offset, end);
        if (line.includes(needle)) return carryByte + offset;
        offset = end + 1;
      }
      carryByte += offset;
      cursor += read;
      carry = buffered.slice(offset);
    }
    if (carry.includes(needle)) return carryByte;
    return null;
  } catch {
    return null;
  } finally {
    fs.closeSync(fd);
  }
}

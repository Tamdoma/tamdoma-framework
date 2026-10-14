// Video intake optimizer (video-intake-optimizer leaf, plan D1-D10).
//
// Converts declared video uses under .spec/shared/business/media/videos/ to
// H.264 MP4 derivatives under .spec/shared/business/media/web/videos/ plus
// companion captions and posters, publishes video-map.json as one completed
// revision via prepare-then-switch. Originals are never modified. ffmpeg and
// ffprobe load only from <checkout>/node_modules/ffmpeg-static|ffprobe-static,
// and the resolved binary must realpath inside that package's canonical
// directory; no ancestor, NODE_PATH or PATH lookup ever runs.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import sharp from 'sharp';
import { LENS_MOCKUP_MAX_FILE_BYTES } from '../../../../integrations/lens/mockup-types';
import { PHOTO_MAP_REL, resolveMappedOutput, type PhotoMap } from './photo-intake-optimizer';

export const RECIPE_VERSION = '1';
export const VIDEO_USES_REL = '.spec/shared/business/media/video-uses.json';
export const VIDEO_JUDGMENTS_REL = '.spec/shared/business/media/video-judgments';
export const SOURCE_VIDEOS_REL = '.spec/shared/business/media/videos';
export const MANAGED_VIDEOS_REL = '.spec/shared/business/media/web/videos';
export const VIDEO_MAP_REL = '.spec/shared/business/media/web/video-map.json';

const PARTIAL_PREFIX = '.partial-';
const NEW_MAP_NAME = '.video-map.json.new';
const POSTER_EXT = '.webp';

export const TEXT_SUBTITLE_CODECS: ReadonlySet<string> = new Set(['mov_text', 'subrip', 'webvtt', 'ass', 'ssa']);
export const IMAGE_SUBTITLE_CODECS: ReadonlySet<string> = new Set([
  'dvd_subtitle', 'hdmv_pgs_subtitle', 'dvb_subtitle', 'xsub'
]);

const HDR_TRANSFERS: ReadonlySet<string> = new Set(['smpte2084', 'arib-std-b67']);
const HDR_PRIMARIES: ReadonlySet<string> = new Set(['bt2020']);
const HIGH_BIT_DEPTH_PIX_FMT = /(?:p(?:9|10|12|14|16)(?:le|be)?|(?:9|10|12|14|16|32|48|64)(?:le|be)|xyz12)(?:\b|$)/;
const ALPHA_PIX_FMT = /^(?:yuva\w*|argb|bgra|rgba(?:64(?:le|be))?|abgr|gbrap\w*|ya(?:8|16(?:le|be)))$/;
const REVIEW_REMEDY = 'record a listening review naming reviewer, audio track, video revision and caption revision';
const COMPANION_VTT_REMEDY = 'supply a companion WebVTT file for this language';

export type VideoRole = 'background' | 'content' | 'uncertain';

export interface CaptionDecl {
  path: string;
  language: string;
  label: string;
}

export interface ListeningReviewDecl {
  reviewer: string;
  audio_track: string;
  video_revision: string;
  caption_revision: string;
  speech_or_meaningful_sound: boolean | 'unknown';
  captions_cover_whole_track: boolean | 'unknown';
  date: string;
}

export interface VideoUseDecl {
  use_id: string;
  source_path: string;
  role: VideoRole;
  captions: CaptionDecl[];
  text_alternative: string;
  poster?: string;
  listening_review?: ListeningReviewDecl;
}

interface VideoUsesFile {
  uses?: unknown;
}

export interface MapCaption {
  path: string;
  hash: string;
  language: string;
  label: string;
}

export interface QualityComparison {
  source: { sha256: string };
  output: { sha256: string };
}

export interface QualityJudgment {
  compared?: QualityComparison;
  verdict: string;
  reasons: string[];
  recording?: string;
}

export interface VideoUseEntry {
  use_id: string;
  role: VideoRole;
  source_path: string;
  source_hash: string;
  audio_tracks: number;
  output_path: string;
  output_hash: string;
  bytes: number;
  poster: string;
  captions: MapCaption[];
  text_alternative: string;
  quality_judgment: QualityJudgment;
  listening_review?: ListeningReviewDecl;
}

export interface HoldCandidate {
  output_path: string;
  output_hash: string;
  captions: { path: string; hash: string }[];
  poster?: string;
}

export interface VideoHold {
  use_id: string;
  reason: string;
  remedy: string;
  /** Retained produced bytes for holds an operator or agent reviews
   * (missing/unacceptable judgment, missing/stale listening review); bound
   * hashes let the review name the exact candidate revisions. */
  candidate?: HoldCandidate;
}

export interface VideoMap {
  revision: string;
  recipe_version: string;
  uses: VideoUseEntry[];
  holds: VideoHold[];
}

export interface VideoIntakeResult {
  map: VideoMap;
  produced: number;
  held: number;
}

export interface ProbeStream {
  codec_type?: string;
  codec_name?: string;
  pix_fmt?: string;
  width?: number;
  r_frame_rate?: string;
  duration?: string;
  channels?: number;
  channel_layout?: string;
  color_transfer?: string;
  color_primaries?: string;
  tags?: { language?: string };
}

export interface ProbeInfo {
  streams?: ProbeStream[];
  format?: { duration?: string };
}

export interface VideoJudgmentInput {
  use_id: string;
  source_hash: string;
  output_hash: string;
}

export type VideoJudge = (outputPath: string, probeInfo: ProbeInfo, input: VideoJudgmentInput) => QualityJudgment;

export interface VideoIntakeOpts {
  judge?: VideoJudge;
  maxFileBytes?: number;
}

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');
const toPosix = (p: string): string => p.split(path.sep).join('/');

const require_ = createRequire(import.meta.url);
const PROJECT_ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..');

/** D4: checkout-bound binaries only. ffmpeg resolves to ffmpeg-static's own
 * binary export, ffprobe to ffprobe-static's exported path, each loaded by
 * exact path from PROJECT_ROOT/node_modules so ancestors and NODE_PATH cannot
 * satisfy it. Both the package directory and the resolved binary must stay
 * inside the canonical node_modules after realpath: a package symlink that
 * escapes the checkout or an env-overridden binary path (FFMPEG_BIN) is
 * refused; a missing package or missing binary fails the run naming the
 * dependency. */
const binaryPath = (pkg: 'ffmpeg-static' | 'ffprobe-static', exportName: 'default' | 'path'): string => {
  let candidate: unknown;
  try {
    const loaded: unknown = require_(path.join(PROJECT_ROOT, 'node_modules', pkg));
    candidate = exportName === 'default'
      ? (typeof loaded === 'string' ? loaded : (loaded as { default?: unknown }).default)
      : (loaded as { path?: unknown }).path;
  } catch (err) {
    throw new Error(
      `video-intake-optimizer requires the '${pkg}' package: ${(err as Error).message}. Run bun install.`
    );
  }
  if (typeof candidate !== 'string' || candidate === '' || !fs.existsSync(candidate)) {
    throw new Error(
      `video-intake-optimizer found no usable binary in the '${pkg}' package (resolved '${String(candidate)}'). Reinstall with bun install.`
    );
  }
  const inside = (child: string, parent: string): boolean => child === parent || child.startsWith(parent + path.sep);
  const canonicalModules = fs.realpathSync(path.join(PROJECT_ROOT, 'node_modules'));
  const canonicalPkg = fs.realpathSync(path.join(PROJECT_ROOT, 'node_modules', pkg));
  if (!inside(canonicalPkg, canonicalModules)) {
    throw new Error(
      `video-intake-optimizer refuses '${pkg}': resolved package path '${canonicalPkg}' lies outside '${canonicalModules}'.`
    );
  }
  const canonicalBinary = fs.realpathSync(candidate);
  if (!inside(canonicalBinary, canonicalPkg)) {
    throw new Error(
      `video-intake-optimizer refuses '${pkg}': resolved binary path '${canonicalBinary}' lies outside its package directory '${canonicalPkg}'.`
    );
  }
  return candidate;
};

const runBin = (bin: string, args: string[]): string => {
  const proc = spawnSync(bin, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (proc.error) {
    throw new Error(`failed to spawn ${path.basename(bin)}: ${proc.error.message}`);
  }
  if (proc.status !== 0) {
    throw new Error(`${path.basename(bin)} exited ${String(proc.status)}: ${(proc.stderr ?? '').trim().slice(0, 600)}`);
  }
  return proc.stdout ?? '';
};

const probeFile = (ffprobe: string, absPath: string): ProbeInfo =>
  JSON.parse(runBin(ffprobe, [
    '-v', 'error', '-show_streams', '-show_format', '-of', 'json', absPath
  ])) as ProbeInfo;

const parseFps = (rFrameRate: string | undefined): number | null => {
  if (typeof rFrameRate !== 'string') return null;
  const [num, den] = rFrameRate.split('/');
  const n = Number(num);
  const d = den === undefined ? 1 : Number(den);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
  return n / d;
};

const parseDuration = (probe: ProbeInfo, videoStream: ProbeStream): number | null => {
  const candidates = [probe.format?.duration, videoStream.duration];
  for (const c of candidates) {
    if (typeof c === 'string' && c !== 'N/A') {
      const v = Number(c);
      if (Number.isFinite(v) && v > 0) return v;
    }
  }
  return null;
};

const vtsTimeToSeconds = (stamp: string): number | null => {
  const m = /^(?:(\d+):)?(\d{2}):(\d{2})[.,](\d{3})$/.exec(stamp.trim());
  if (!m) return null;
  const hours = m[1] === undefined ? 0 : Number(m[1]);
  return hours * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
};

export interface VttCue {
  start: number;
  end: number;
}

/** Minimal cue parser (D8): every timing line must carry two parseable
 * timestamps; the result feeds the within-duration check. */
export const parseVttCues = (text: string): VttCue[] => {
  if (!/^\uFEFF?WEBVTT/.test(text.trimStart())) {
    throw new Error('missing WEBVTT header');
  }
  const cues: VttCue[] = [];
  for (const line of text.split('\n')) {
    const arrow = line.indexOf('-->');
    if (arrow < 0) continue;
    const startRaw = line.slice(0, arrow).trim().split(/\s+/).pop() ?? '';
    const endRaw = line.slice(arrow + 3).trim().split(/\s+/)[0] ?? '';
    const start = vtsTimeToSeconds(startRaw);
    const end = vtsTimeToSeconds(endRaw);
    if (start === null || end === null) {
      throw new Error(`unparseable cue timing: ${line.trim()}`);
    }
    cues.push({ start, end });
  }
  return cues;
};

const outputStem = (use: VideoUseDecl, sourceHash: string, root: string): string => {
  const captionInputs: { path: string; language: string; label: string; hash: string }[] = use.captions.map((caption: CaptionDecl) => {
    const absolute: string = path.join(root, caption.path);
    return { ...caption, hash: caption.path === '' ? 'embedded' : (fs.existsSync(absolute) ? sha256Hex(fs.readFileSync(absolute)) : 'missing') };
  });
  const tag: string = sha256Hex(Buffer.from(JSON.stringify({ use_id: use.use_id, source_path: use.source_path, sourceHash, role: use.role, recipe_version: RECIPE_VERSION, captions: captionInputs, poster: use.poster }), 'utf8')).slice(0, 8);
  return `${use.use_id}-${tag}`;
};

const outputSubdir = (sourceRel: string): string => {
  const rel = path.posix.relative(SOURCE_VIDEOS_REL, path.posix.dirname(sourceRel));
  if (rel === '.' || rel.startsWith('..') || path.posix.isAbsolute(rel)) return '';
  return rel;
};

const walkFiles = (dir: string): string[] => {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of fs.readdirSync(d)) {
      const abs = path.join(d, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else out.push(abs);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return out;
};

const computeRevision = (uses: VideoUseEntry[]): string => {
  const canonical = JSON.stringify(
    [...uses].sort((a, b) => (a.use_id < b.use_id ? -1 : 1))
  );
  return sha256Hex(Buffer.from(canonical, 'utf8')).slice(0, 16);
};

const captionRevisionOf = (captions: MapCaption[]): string =>
  captions.length === 0
    ? 'none'
    : captions.length === 1
      ? captions[0].hash
      : sha256Hex(Buffer.from(captions.map((c) => c.hash).sort().join('+'), 'utf8'));

const normLang = (s: string): string => s.trim().toLowerCase();

const parseListeningReview = (raw: unknown): ListeningReviewDecl | undefined => {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const review = raw as Record<string, unknown>;
  if (typeof review.reviewer !== 'string' || review.reviewer.trim() === ''
    || typeof review.audio_track !== 'string'
    || typeof review.video_revision !== 'string'
    || typeof review.caption_revision !== 'string'
    || typeof review.date !== 'string' || review.date.trim() === ''
    || (typeof review.speech_or_meaningful_sound !== 'boolean' && review.speech_or_meaningful_sound !== 'unknown')
    || (typeof review.captions_cover_whole_track !== 'boolean' && review.captions_cover_whole_track !== 'unknown')) return undefined;
  return {
    reviewer: review.reviewer,
    audio_track: review.audio_track,
    video_revision: review.video_revision,
    caption_revision: review.caption_revision,
    speech_or_meaningful_sound: review.speech_or_meaningful_sound,
    captions_cover_whole_track: review.captions_cover_whole_track,
    date: review.date
  };
};

const asUseDecl = (raw: unknown): VideoUseDecl => {
  const u = raw as VideoUseDecl;
  return {
    use_id: typeof u.use_id === 'string' ? u.use_id : '',
    source_path: typeof u.source_path === 'string' ? u.source_path : '',
    role: u.role === 'background' || u.role === 'content' || u.role === 'uncertain' ? u.role : 'uncertain',
    captions: Array.isArray(u.captions)
      ? u.captions.map((c) => ({
          path: typeof c?.path === 'string' ? c.path : '',
          language: typeof c?.language === 'string' ? c.language : '',
          label: typeof c?.label === 'string' ? c.label : ''
        }))
      : [],
    text_alternative: typeof u.text_alternative === 'string' ? u.text_alternative : '',
    poster: typeof u.poster === 'string' && u.poster !== '' ? u.poster : undefined,
    listening_review: parseListeningReview(u.listening_review)
  };
};

/** Parse video-uses.json at the boundary (D2). Missing file = zero declared
 * uses (each source then holds as undeclared). Invalid JSON = zero uses;
 * never a silent empty-intake success when sources exist. */
export const readUses = (usesPath: string): VideoUseDecl[] => {
  if (!fs.existsSync(usesPath)) return [];
  let parsed: VideoUsesFile;
  try {
    parsed = JSON.parse(fs.readFileSync(usesPath, 'utf8')) as VideoUsesFile;
  } catch {
    return [];
  }
  const rawUses = Array.isArray(parsed.uses) ? parsed.uses : [];
  return rawUses.map(asUseDecl).filter((u) => u.use_id !== '');
};

/** Classify probe results into a hold reason, or null when encodable (D5).
 * Exported so tests can feed probe stubs for streams lavfi cannot author
 * (image subtitle codecs). */
export const classifyProbe = (probe: ProbeInfo): { hold: { reason: string; remedy: string } | null; video: ProbeStream | null; audios: ProbeStream[]; subtitles: ProbeStream[] } => {
  const streams = Array.isArray(probe.streams) ? probe.streams : [];
  const videos = streams.filter((s) => s.codec_type === 'video');
  const audios = streams.filter((s) => s.codec_type === 'audio');
  const subtitles = streams.filter((s) => s.codec_type === 'subtitle');
  if (videos.length === 0) {
    return { hold: { reason: 'no video stream in container', remedy: 'supply a real video file' }, video: null, audios, subtitles };
  }
  const video = videos[0];
  if (typeof video.pix_fmt !== 'string' || video.pix_fmt === '') {
    return { hold: { reason: 'ffprobe could not read the video pixel format', remedy: 're-export as a standard H.264/H.265 MP4' }, video, audios, subtitles };
  }
  if (HDR_TRANSFERS.has(video.color_transfer ?? '') || HDR_PRIMARIES.has(video.color_primaries ?? '')) {
    return { hold: { reason: `HDR video (transfer ${video.color_transfer ?? 'unknown'}, primaries ${video.color_primaries ?? 'unknown'})`, remedy: 'supply an SDR master' }, video, audios, subtitles };
  }
  if (HIGH_BIT_DEPTH_PIX_FMT.test(video.pix_fmt)) {
    return { hold: { reason: `high bit depth pixel format ${video.pix_fmt}`, remedy: 'supply an 8-bit yuv420p source' }, video, audios, subtitles };
  }
  if (ALPHA_PIX_FMT.test(video.pix_fmt)) {
    return { hold: { reason: `alpha channel pixel format ${video.pix_fmt}`, remedy: 'flatten the alpha channel into the video' }, video, audios, subtitles };
  }
  for (const audio of audios) {
    const channels = audio.channels;
    const layout = typeof audio.channel_layout === 'string' ? audio.channel_layout : '';
    const channelsBad = typeof channels === 'number' ? channels > 2 : true;
    const layoutBad = layout !== '' && layout !== 'mono' && layout !== 'stereo';
    if (channelsBad || layoutBad) {
      return {
        hold: {
          reason: `unusual audio layout (channels ${String(channels)}, layout '${layout || 'unreadable'}')`,
          remedy: 'mix the audio down to stereo'
        },
        video, audios, subtitles
      };
    }
  }
  const imageSubtitle = subtitles.find((s) => IMAGE_SUBTITLE_CODECS.has(s.codec_name ?? ''));
  if (imageSubtitle) {
    return {
      hold: { reason: `image-based subtitle stream ${imageSubtitle.codec_name ?? 'unknown'}`, remedy: COMPANION_VTT_REMEDY },
      video, audios, subtitles
    };
  }
  return { hold: null, video, audios, subtitles };
};

/** D6 recipes: background is silent 30fps-capped CRF23/medium; content and
 * uncertain keep sound at 60fps cap CRF20/slow. Lower source frame rates are
 * kept (fps filter only added when the source exceeds the cap). Output
 * options only — they follow '-i' in the spawned argv. */
const encodeArgs = (role: VideoRole, sourceFps: number | null, hasAudio: boolean, audioIsAac: boolean): string[] => {
  const isBackground = role === 'background';
  const cap = isBackground ? 30 : 60;
  const args: string[] = ['-map', '0:v:0'];
  if (!isBackground) args.push('-map', '0:a:0?');
  const fpsPart = sourceFps !== null && sourceFps > cap ? `,fps=${cap}` : '';
  args.push('-vf', `scale='min(1920,iw)':-2${fpsPart}`);
  args.push('-pix_fmt', 'yuv420p', '-c:v', 'libx264');
  if (isBackground) {
    args.push('-crf', '23', '-preset', 'medium', '-an');
  } else {
    args.push('-crf', '20', '-preset', 'slow');
    if (hasAudio) args.push('-c:a', ...(audioIsAac ? ['copy'] : ['aac', '-b:a', '128k']));
  }
  args.push('-movflags', '+faststart');
  return args;
};

/** D7 poster: one decoded frame from the source through the photo recipe. */
const makePoster = async (ffmpeg: string, sourceAbs: string, destAbs: string, tmpAbs: string): Promise<void> => {
  const frameAbs = `${tmpAbs}.frame.png`;
  runBin(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', sourceAbs, '-frames:v', '1', '-f', 'image2', frameAbs]);
  try {
    await sharp(frameAbs)
      .rotate()
      .resize({ width: 1920, withoutEnlargement: true })
      .toColorspace('srgb')
      .webp({ quality: 80, alphaQuality: 100 })
      .toFile(tmpAbs);
  } finally {
    fs.rmSync(frameAbs, { force: true });
  }
  fs.renameSync(tmpAbs, destAbs);
};

/** D10/AC9 default judge for the CLI: one verdict JSON per use_id under
 * --judgments <dir>, VIDEO_INTAKE_JUDGMENTS or the conventional
 * VIDEO_JUDGMENTS_REL tree under the spec root; absent judgment = hold. */
const directoryJudge = (dir: string | undefined): VideoJudge => {
  return (_outputPath, _probe, input) => {
    const file: string = dir === undefined ? '' : path.join(dir, `${input.use_id}.json`);
    if (file === '' || !fs.existsSync(file)) {
      return { verdict: 'missing', reasons: ['no judgment file found'], recording: file };
    }
    const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (typeof raw !== 'object' || raw === null) throw new Error(`invalid quality judgment: ${file}`);
    const parsed = raw as Record<string, unknown>;
    if (typeof parsed.verdict !== 'string' || !Array.isArray(parsed.reasons)
      || !parsed.reasons.every((reason: unknown) => typeof reason === 'string')
      || (parsed.recording !== undefined && typeof parsed.recording !== 'string')) {
      throw new Error(`invalid quality judgment: ${file}`);
    }
    const compared = parsed.compared as { source?: { sha256?: unknown }; output?: { sha256?: unknown } } | undefined;
    if (compared?.source?.sha256 !== input.source_hash || compared?.output?.sha256 !== input.output_hash) {
      return { verdict: 'missing', reasons: ['judgment does not bind the current source and output hashes'], recording: file };
    }
    return {
      verdict: parsed.verdict,
      reasons: parsed.reasons,
      recording: typeof parsed.recording === 'string' ? parsed.recording : file,
      compared: { source: { sha256: input.source_hash }, output: { sha256: input.output_hash } }
    };
  };
};

// Publication is prepare-then-switch (photo leaf B-F1): new outputs land in
// the live tree under deterministic names via temp-plus-rename, so the
// previous revision stays fully readable until the single map rename flips
// the revision. Recovery is temp-litter removal plus a rerun.
function clearTempLitter(managedDir: string, newMapPath: string): void {
  fs.rmSync(newMapPath, { force: true });
  if (!fs.existsSync(managedDir)) return;
  const walk = (dir: string): void => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) {
        walk(abs);
      } else if (name.startsWith(PARTIAL_PREFIX)) {
        fs.rmSync(abs, { force: true });
      }
    }
  };
  walk(managedDir);
}

export async function runVideoIntake(specRoot: string, opts: VideoIntakeOpts = {}): Promise<VideoIntakeResult> {
  const root = path.resolve(specRoot);
  const sourceDir = path.join(root, SOURCE_VIDEOS_REL);
  const webDir = path.join(root, '.spec/shared/business/media/web');
  const managedDir = path.join(root, MANAGED_VIDEOS_REL);
  const mapPath = path.join(root, VIDEO_MAP_REL);
  const newMapPath = path.join(webDir, NEW_MAP_NAME);
  const usesPath = path.join(root, VIDEO_USES_REL);
  const maxFileBytes = opts.maxFileBytes ?? LENS_MOCKUP_MAX_FILE_BYTES;
  const judge = opts.judge ?? directoryJudge(process.env.VIDEO_INTAKE_JUDGMENTS ?? path.join(root, VIDEO_JUDGMENTS_REL));

  const ffmpeg = binaryPath('ffmpeg-static', 'default');
  const ffprobe = binaryPath('ffprobe-static', 'path');

  clearTempLitter(managedDir, newMapPath);

  const previousFiles: Set<string> = new Set(walkFiles(managedDir));
  const removeCandidate = (absolute: string): void => {
    if (!previousFiles.has(absolute)) fs.rmSync(absolute, { force: true });
  };

  const uses = readUses(usesPath);
  const entries: VideoUseEntry[] = [];
  const holds: VideoHold[] = [];
  const keepFiles = new Set<string>();
  // Reviewable holds keep their produced bytes (B-F4): the recorded candidate
  // paths land in keepFiles so the retire pass never removes bytes a judgment
  // or listening review still needs.
  const hold = (useId: string, reason: string, remedy: string, candidate?: HoldCandidate): void => {
    holds.push(candidate === undefined ? { use_id: useId, reason, remedy } : { use_id: useId, reason, remedy, candidate });
    if (candidate !== undefined) {
      keepFiles.add(candidate.output_path);
      for (const c of candidate.captions) keepFiles.add(c.path);
      if (candidate.poster !== undefined) keepFiles.add(candidate.poster);
    }
  };
  const stageFile = (abs: string, destAbs: string): void => {
    fs.mkdirSync(path.dirname(destAbs), { recursive: true });
    const tmpAbs = path.join(path.dirname(destAbs), PARTIAL_PREFIX + path.basename(destAbs));
    fs.copyFileSync(abs, tmpAbs);
    fs.renameSync(tmpAbs, destAbs);
    keepFiles.add(toPosix(path.relative(root, destAbs)));
  };

  fs.mkdirSync(managedDir, { recursive: true });

  const absoluteSources = walkFiles(sourceDir)
    .map((abs) => toPosix(path.relative(root, abs)))
    .filter((rel) => !path.posix.basename(rel).startsWith('.'))
    .sort();
  const declaredSourceRels = new Set(uses.map((u) => u.source_path));
  const declaredCaptionRels = new Set(uses.flatMap((u) => u.captions.map((c) => c.path)));
  for (const rel of absoluteSources) {
    if (!declaredSourceRels.has(rel) && !declaredCaptionRels.has(rel)) {
      hold(rel, 'undeclared source', 'add a video-uses.json entry or remove the file');
    }
  }

  const photoMapPath = path.join(root, PHOTO_MAP_REL);
  let photoMap: PhotoMap | null = null;
  if (fs.existsSync(photoMapPath)) {
    photoMap = JSON.parse(fs.readFileSync(photoMapPath, 'utf8')) as PhotoMap;
  }

  for (const use of uses) {
    const sourceRel = use.source_path;
    const sourceAbs = path.join(root, sourceRel);
    if (!fs.existsSync(sourceAbs)) {
      hold(use.use_id, `declared source ${sourceRel} not found`, 'add the file under media/videos/ or remove the use');
      continue;
    }
    const sourceBytes = fs.readFileSync(sourceAbs);
    const sourceHash = sha256Hex(sourceBytes);

    let probe: ProbeInfo;
    try {
      probe = probeFile(ffprobe, sourceAbs);
    } catch (err) {
      hold(use.use_id, `unreadable source: ${(err as Error).message}`, 're-export the source as a standard video file');
      continue;
    }
    const { hold: probeHold, video, audios, subtitles } = classifyProbe(probe);
    if (probeHold !== null || video === null) {
      hold(use.use_id, probeHold?.reason ?? 'no video stream', probeHold?.remedy ?? 'supply a real video file');
      continue;
    }

    const stem = outputStem(use, sourceHash, root);
    const subdir = outputSubdir(sourceRel);
    const outRel = path.posix.join(MANAGED_VIDEOS_REL, subdir, `${stem}.mp4`);
    const outAbs = path.join(root, outRel);
    const outTmp = path.join(path.dirname(outAbs), PARTIAL_PREFIX + path.basename(outAbs));
    fs.mkdirSync(path.dirname(outAbs), { recursive: true });

    const sourceFps = parseFps(video.r_frame_rate);
    if (!fs.existsSync(outAbs)) {
      try {
        runBin(ffmpeg, [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-i', sourceAbs,
          ...encodeArgs(use.role, sourceFps, audios.length > 0, audios[0]?.codec_name === 'aac'),
          outTmp
        ]);
        if (fs.existsSync(outAbs)) {
          if (sha256Hex(fs.readFileSync(outTmp)) !== sha256Hex(fs.readFileSync(outAbs))) {
            throw new Error(`video revision filename collision: ${outRel}`);
          }
          fs.rmSync(outTmp, { force: true });
        } else {
          fs.renameSync(outTmp, outAbs);
        }
      } catch (err) {
        fs.rmSync(outTmp, { force: true });
        hold(use.use_id, `encode failed: ${(err as Error).message}`, 'supply a standard video file');
        continue;
      }
    }
    const outBytes = fs.readFileSync(outAbs);
    const outputHash = sha256Hex(outBytes);

    if (outBytes.length > maxFileBytes) {
      removeCandidate(outAbs);
      hold(
        use.use_id,
        `encoded output ${outRel} is ${outBytes.length} bytes, over the ${maxFileBytes} byte limit`,
        'supply a shorter source or change the requirement; outputs are never re-encoded smaller'
      );
      continue;
    }

    let outProbe: ProbeInfo;
    try {
      outProbe = probeFile(ffprobe, outAbs);
    } catch (err) {
      removeCandidate(outAbs);
      hold(use.use_id, `encoded output failed ffprobe read-back: ${(err as Error).message}`, 're-run intake or supply a simpler source');
      continue;
    }
    const outVideo = (outProbe.streams ?? []).find((s) => s.codec_type === 'video') ?? video;
    const outputDuration = parseDuration(outProbe, outVideo) ?? parseDuration(probe, video) ?? 0;

    const judgment = judge(outAbs, outProbe, { use_id: use.use_id, source_hash: sourceHash, output_hash: outputHash });
    if (judgment.verdict !== 'acceptable') {
      // Retained candidate (B-F4): the operator or agent reviews exactly these
      // bytes when recording the judgment; nothing else consumes the file.
      hold(
        use.use_id,
        `quality judgment '${judgment.verdict}': ${judgment.reasons.join('; ') || 'no reasons recorded'}`,
        'improve the source or record an acceptable judgment',
        { output_path: outRel, output_hash: outputHash, captions: [] }
      );
      continue;
    }

    const cleanupStaged = (): void => {
      removeCandidate(outAbs);
      for (const c of captionsSoFar) removeCandidate(path.join(root, c.path));
    };
    const captionsSoFar: MapCaption[] = [];
    let captionFailure: string | null = null;
    const pendingEmbedded = new Map<string, CaptionDecl>();
    for (const cap of use.captions) {
      if (cap.path === '') {
        pendingEmbedded.set(normLang(cap.language), cap);
        continue;
      }
      const capAbs = path.join(root, cap.path);
      if (!fs.existsSync(capAbs)) {
        captionFailure = `declared caption ${cap.path} not found`;
        break;
      }
      const capBytes = fs.readFileSync(capAbs);
      let cues: VttCue[];
      try {
        cues = parseVttCues(capBytes.toString('utf8'));
      } catch (err) {
        captionFailure = `caption ${cap.path} is not valid WebVTT: ${(err as Error).message}`;
        break;
      }
      const over = cues.filter((c) => c.end > outputDuration);
      if (over.length > 0) {
        captionFailure = `caption ${cap.path} has ${over.length} cue(s) ending past the ${outputDuration.toFixed(3)}s video duration`;
        break;
      }
      const capRel = path.posix.join(MANAGED_VIDEOS_REL, subdir, `${stem}-${normLang(cap.language)}.vtt`);
      const capDest = path.join(root, capRel);
      stageFile(capAbs, capDest);
      captionsSoFar.push({ path: capRel, hash: sha256Hex(capBytes), language: cap.language, label: cap.label });
    }
    if (captionFailure === null) {
      // D5: an embedded text subtitle converts only when its language tag
      // matches a declared caption language without a supplied file.
      const textSubs = subtitles.filter((s) => TEXT_SUBTITLE_CODECS.has(s.codec_name ?? ''));
      const subIndexes = new Map<ProbeStream, number>();
      subtitles.forEach((s, i) => { subIndexes.set(s, i); });
      for (const sub of textSubs) {
        const lang = normLang(sub.tags?.language ?? '');
        const decl = pendingEmbedded.get(lang);
        if (lang === '' || decl === undefined) continue;
        pendingEmbedded.delete(lang);
        const vttAbs = `${outTmp}.sub${String(subIndexes.get(sub) ?? 0)}.vtt`;
        try {
          runBin(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-i', sourceAbs, '-map', `0:s:${String(subIndexes.get(sub) ?? 0)}`, vttAbs]);
          const vttBytes = fs.readFileSync(vttAbs);
          const cues = parseVttCues(vttBytes.toString('utf8'));
          const over = cues.filter((c) => c.end > outputDuration);
          if (over.length > 0) {
            fs.rmSync(vttAbs, { force: true });
            captionFailure = `embedded subtitle (${lang}) has ${over.length} cue(s) ending past the ${outputDuration.toFixed(3)}s video duration`;
            break;
          }
          const capRel = path.posix.join(MANAGED_VIDEOS_REL, subdir, `${stem}-${lang}.vtt`);
          const capDest = path.join(root, capRel);
          stageFile(vttAbs, capDest);
          fs.rmSync(vttAbs, { force: true });
          captionsSoFar.push({ path: capRel, hash: sha256Hex(vttBytes), language: decl.language, label: decl.label });
        } catch (err) {
          fs.rmSync(vttAbs, { force: true });
          captionFailure = `embedded subtitle conversion failed: ${(err as Error).message}`;
          break;
        }
      }
      if (captionFailure === null && pendingEmbedded.size > 0) {
        captionFailure = `declared caption language(s) ${[...pendingEmbedded.keys()].join(', ')} have no file and no matching embedded track`;
      }
    }
    if (captionFailure !== null) {
      cleanupStaged();
      hold(use.use_id, captionFailure, 'fix the caption declaration or supply a companion WebVTT');
      continue;
    }
    const captions = captionsSoFar;

    let posterRel: string;
    if (use.poster !== undefined) {
      const resolved = photoMap === null ? null : resolveMappedOutput(photoMap, path.posix.basename(use.poster));
      if (resolved === null) {
        removeCandidate(outAbs);
        hold(use.use_id, `declared poster ${use.poster} resolves to no unique photo-map entry`, 'add the poster to the photo pool or remove the poster field');
        continue;
      }
      posterRel = resolved;
    } else {
      const posterRelPath = path.posix.join(MANAGED_VIDEOS_REL, subdir, `${stem}${POSTER_EXT}`);
      const posterAbs = path.join(root, posterRelPath);
      const posterTmp = path.join(path.dirname(posterAbs), PARTIAL_PREFIX + path.basename(posterAbs));
      try {
        if (!fs.existsSync(posterAbs)) await makePoster(ffmpeg, sourceAbs, posterAbs, posterTmp);
      } catch (err) {
        removeCandidate(outAbs);
        fs.rmSync(posterTmp, { force: true });
        hold(use.use_id, `poster generation failed: ${(err as Error).message}`, 'supply a standard video file or declare a poster');
        continue;
      }
      posterRel = posterRelPath;
    }

    const captionRevision = captionRevisionOf(captions);
    const needsReview = use.role !== 'background' && audios.length > 0;
    const review = use.listening_review;
    const reviewBinds =
      review !== undefined &&
      review.video_revision === outputHash &&
      review.caption_revision === captionRevision &&
      review.audio_track === '0:a:0' &&
      (review.speech_or_meaningful_sound === false
        || (review.speech_or_meaningful_sound === true && review.captions_cover_whole_track === true));
    if (needsReview && !reviewBinds) {
      // Retained candidate (B-F4): output, captions and the generated poster
      // stay on disk at their final names so the named reviewer listens to
      // the bytes the recorded review binds (video_revision/caption_revision).
      hold(
        use.use_id,
        review === undefined
          ? `content/uncertain use with audio has no listening review (video revision ${outputHash}, caption revision ${captionRevision})`
          : `listening review does not bind this revision (video revision ${outputHash}, caption revision ${captionRevision})`,
        REVIEW_REMEDY,
        {
          output_path: outRel,
          output_hash: outputHash,
          captions: captions.map((c) => ({ path: c.path, hash: c.hash })),
          ...(use.poster === undefined ? { poster: posterRel } : {})
        }
      );
      continue;
    }

    keepFiles.add(outRel);
    for (const c of captions) keepFiles.add(c.path);
    if (use.poster === undefined) keepFiles.add(posterRel);
    entries.push({
      use_id: use.use_id,
      role: use.role,
      source_path: sourceRel,
      source_hash: sourceHash,
      audio_tracks: audios.length,
      output_path: outRel,
      output_hash: outputHash,
      bytes: outBytes.length,
      poster: posterRel,
      captions,
      text_alternative: use.text_alternative,
      quality_judgment: judgment,
      ...(reviewBinds ? { listening_review: review } : {})
    });
  }

  entries.sort((a, b) => (a.use_id < b.use_id ? -1 : 1));
  holds.sort((a, b) => (a.use_id < b.use_id ? -1 : 1));
  const map: VideoMap = { revision: computeRevision(entries), recipe_version: RECIPE_VERSION, uses: entries, holds };
  fs.mkdirSync(webDir, { recursive: true });
  // The one completed-revision switch: a single atomic file rename.
  fs.writeFileSync(newMapPath, JSON.stringify(map, null, 2) + '\n', 'utf8');
  fs.renameSync(newMapPath, mapPath);
  // Retire staged outputs the new revision no longer lists, plus temp litter.
  for (const abs of walkFiles(managedDir)) {
    const rel = toPosix(path.relative(root, abs));
    if (!keepFiles.has(rel)) fs.rmSync(abs, { force: true });
  }

  return { map, produced: entries.length, held: holds.length };
}

const parseCli = (argv: string[]): { specRoot: string; judgments?: string } => {
  const specFlag = argv.indexOf('--spec-root');
  const judgmentsFlag = argv.indexOf('--judgments');
  const specRoot = specFlag >= 0 && argv[specFlag + 1] !== undefined && argv[specFlag + 1] !== ''
    ? argv[specFlag + 1]
    : process.cwd();
  const judgments = judgmentsFlag >= 0 && argv[judgmentsFlag + 1] !== undefined && argv[judgmentsFlag + 1] !== ''
    ? argv[judgmentsFlag + 1]
    : process.env.VIDEO_INTAKE_JUDGMENTS;
  return { specRoot, judgments };
};

if (import.meta.main) {
  const cli = parseCli(process.argv.slice(2));
  runVideoIntake(cli.specRoot, cli.judgments === undefined ? {} : { judge: directoryJudge(cli.judgments) }).then(
    (summary) => {
      console.log(JSON.stringify({ revision: summary.map.revision, produced: summary.produced, held: summary.held, holds: summary.map.holds }));
    },
    (err: unknown) => {
      console.error(`video-intake-optimizer failed: ${(err as Error).message}`);
      process.exitCode = 1;
    }
  );
}

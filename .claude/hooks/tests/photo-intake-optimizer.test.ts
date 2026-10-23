/**
 * Photo intake optimizer tests (U1: C1, C2, C3-tree, C5-detect, C6).
 *
 * Fixtures are generated in-test with sharp (plus hand-built GIF/TIFF bytes
 * for animated/multipage/16-bit cases sharp cannot author); expected
 * dimensions and hashes are computed independently of the module under test.
 * Each test uses its own mkdtemp spec root passed explicitly, so no repo-root
 * cache state is involved.
 */
import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';
import {
  MANAGED_PHOTOS_REL,
  PHOTO_MAP_REL,
  SOURCE_PHOTOS_REL,
  resolveMappedOutput,
  runPhotoIntake,
  type PhotoMap
} from '../../skills/_shared/scripts/photo-intake-optimizer';

const sha256Hex = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

const makeSpecRoot = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'photo-intake-'));

const writeSource = (specRoot: string, rel: string, bytes: Buffer): string => {
  const abs = path.join(specRoot, SOURCE_PHOTOS_REL, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, bytes);
  return abs;
};

const readMap = (specRoot: string): PhotoMap =>
  JSON.parse(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')) as PhotoMap;

const walkFiles = (dir: string): string[] => {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of fs.readdirSync(d)) {
      const abs = path.join(d, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else out.push(path.relative(dir, abs).split(path.sep).join('/'));
    }
  };
  walk(dir);
  return out.sort();
};

const solidPng = (w: number, h: number, r: number, g: number, b: number, alpha: number): Promise<Buffer> =>
  sharp({ create: { width: w, height: h, channels: 4, background: { r, g, b, alpha } } }).png().toBuffer();

/** Minimal 2-frame 1x1 animated GIF (sharp cannot author animations). */
const buildAnimGif = (): Buffer => {
  const parts: Buffer[] = [];
  parts.push(Buffer.from('GIF89a', 'ascii'));
  parts.push(Buffer.from([0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00]));
  parts.push(Buffer.from([0x00, 0x00, 0x00, 0xff, 0xff, 0xff]));
  parts.push(Buffer.from([0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0', 'ascii'), 0x03, 0x01, 0x00, 0x00, 0x00]));
  for (const px of [0x44, 0x4c]) {
    parts.push(Buffer.from([0x21, 0xf9, 0x04, 0x00, 0x0a, 0x00, 0x00, 0x00]));
    parts.push(Buffer.from([0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00]));
    parts.push(Buffer.from([0x02, 0x02, px, 0x01, 0x00]));
  }
  parts.push(Buffer.from([0x3b]));
  return Buffer.concat(parts);
};

/** Minimal TIFF writer: 1x1 grayscale pages, 8- or 16-bit. */
const buildTiff = (pages: { bits: 8 | 16; data: Buffer }[]): Buffer => {
  const ENTRY_COUNT = 8;
  const IFD_SIZE = 2 + ENTRY_COUNT * 12 + 4;
  const dataStart = 8 + pages.length * IFD_SIZE;
  const totalData = pages.reduce((n, p) => n + p.data.length, 0);
  const buf = Buffer.alloc(dataStart + totalData);
  buf.write('II', 0);
  buf.writeUInt16LE(42, 2);
  buf.writeUInt32LE(8, 4);
  let dataOff = dataStart;
  pages.forEach((page, i) => {
    const ifd = 8 + i * IFD_SIZE;
    buf.writeUInt16LE(ENTRY_COUNT, ifd);
    const entry = (n: number, tag: number, type: number, count: number, value: number): void => {
      const o = ifd + 2 + n * 12;
      buf.writeUInt16LE(tag, o);
      buf.writeUInt16LE(type, o + 2);
      buf.writeUInt32LE(count, o + 4);
      if (type === 3) {
        buf.writeUInt16LE(value, o + 8);
        buf.writeUInt16LE(0, o + 10);
      } else {
        buf.writeUInt32LE(value, o + 8);
      }
    };
    entry(0, 256, 3, 1, 1);
    entry(1, 257, 3, 1, 1);
    entry(2, 258, 3, 1, page.bits);
    entry(3, 259, 3, 1, 1);
    entry(4, 262, 3, 1, 1);
    entry(5, 273, 4, 1, dataOff);
    entry(6, 278, 4, 1, 1);
    entry(7, 279, 4, 1, page.data.length);
    buf.writeUInt32LE(i + 1 < pages.length ? ifd + IFD_SIZE : 0, ifd + 2 + ENTRY_COUNT * 12);
    page.data.copy(buf, dataOff);
    dataOff += page.data.length;
  });
  return buf;
};

describe('photo intake optimizer', () => {
  test('C1: recipe fidelity across EXIF, transparency, CMYK, 16-bit, webp and avif', async () => {
    const specRoot = makeSpecRoot();
    const exif = await sharp({ create: { width: 60, height: 40, channels: 3, background: { r: 5, g: 6, b: 7 } } })
      .jpeg().withMetadata({ orientation: 6 }).toBuffer();
    const big = await sharp({ create: { width: 4000, height: 3000, channels: 4, background: { r: 9, g: 9, b: 9, alpha: 0.5 } } })
      .png().toBuffer();
    const cmyk = await sharp({ create: { width: 64, height: 48, channels: 3, background: { r: 10, g: 20, b: 30 } } })
      .toColorspace('cmyk').jpeg().toBuffer();
    const deep = buildTiff([{ bits: 16, data: Buffer.from([0x12, 0x34]) }]);
    const webp = await sharp({ create: { width: 100, height: 80, channels: 3, background: { r: 1, g: 2, b: 3 } } })
      .webp().toBuffer();
    const avif = await sharp({ create: { width: 100, height: 80, channels: 3, background: { r: 3, g: 2, b: 1 } } })
      .avif().toBuffer();
    // Fixture self-validation: hand-built bytes must be what the test claims.
    expect((await sharp(deep).metadata()).depth).toBe('ushort');
    expect((await sharp(exif).metadata()).orientation).toBe(6);
    expect((await sharp(cmyk).metadata()).space).toBe('cmyk');

    const sources: [string, Buffer][] = [
      ['services/exif.jpg', exif],
      ['services/big.png', big],
      ['locations/cmyk.jpg', cmyk],
      ['deep.tiff', deep],
      ['photo.webp', webp],
      ['photo.avif', avif]
    ];
    for (const [rel, bytes] of sources) writeSource(specRoot, rel, bytes);
    const before = new Map(sources.map(([rel]) =>
      [rel, sha256Hex(fs.readFileSync(path.join(specRoot, SOURCE_PHOTOS_REL, rel)))] as [string, string]));

    const result = await runPhotoIntake(specRoot);
    expect(result.converted).toBe(6);
    expect(result.excluded).toBe(0);
    const map = readMap(specRoot);
    expect(map.recipe_version).toBe('1');
    expect(map.entries).toHaveLength(6);

    const bySource = new Map(map.entries.map((e) => [e.source_path, e]));
    for (const [rel] of sources) {
      const sourceRel = `${SOURCE_PHOTOS_REL}/${rel}`;
      const entry = bySource.get(sourceRel);
      expect(entry).toBeDefined();
      const outAbs = path.join(specRoot, entry!.output_path);
      const outBytes = fs.readFileSync(outAbs);
      const meta = await sharp(outAbs).metadata();
      expect(meta.format).toBe('webp');
      expect(meta.width).toBeLessThanOrEqual(1920);
      expect(meta.space === 'srgb' || meta.space === 'grey').toBe(true);
      expect(meta.exif).toBeUndefined();
      expect(entry!.source_hash).toBe(before.get(rel));
      expect(entry!.output_hash).toBe(sha256Hex(outBytes));
      expect(entry!.width).toBe(meta.width);
      expect(entry!.height).toBe(meta.height);
      expect(entry!.bytes).toBe(outBytes.length);
      expect(entry!.kind).toBe('photo');
      // Originals byte-identical after the run.
      expect(sha256Hex(fs.readFileSync(path.join(specRoot, SOURCE_PHOTOS_REL, rel)))).toBe(before.get(rel));
    }
    // Upright EXIF rotation: 60x40 with orientation 6 lands 40x60.
    expect(bySource.get(`${SOURCE_PHOTOS_REL}/services/exif.jpg`)!.width).toBe(40);
    expect(bySource.get(`${SOURCE_PHOTOS_REL}/services/exif.jpg`)!.height).toBe(60);
    // 4000px transparent PNG: capped at 1920 wide, alpha kept.
    const bigEntry = bySource.get(`${SOURCE_PHOTOS_REL}/services/big.png`)!;
    expect(bigEntry.width).toBe(1920);
    expect(bigEntry.height).toBe(1440);
    expect((await sharp(path.join(specRoot, bigEntry.output_path)).metadata()).channels).toBe(4);
    // Same subfolders preserved.
    expect(bigEntry.output_path.startsWith(`${MANAGED_PHOTOS_REL}/services/`)).toBe(true);
    // brand-raster-webp: the photo recipe is now shared with the brand lane;
    // the managed derivative must remain byte-identical to the literal recipe.
    const literalRecipe = await sharp(big)
      .rotate()
      .resize({ width: 1920, withoutEnlargement: true })
      .toColorspace('srgb')
      .webp({ quality: 80, alphaQuality: 100 })
      .toBuffer();
    expect(fs.readFileSync(path.join(specRoot, bigEntry.output_path))).toEqual(literalRecipe);
  }, { timeout: 120000 });

  test('C2: same-stem sources get distinct stable output names', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'team/team.jpg', await sharp({ create: { width: 20, height: 20, channels: 3, background: { r: 1, g: 1, b: 1 } } }).jpeg().toBuffer());
    writeSource(specRoot, 'team/team.png', await solidPng(20, 20, 2, 2, 2, 1));
    const first = await runPhotoIntake(specRoot);
    const map1 = readMap(specRoot);
    expect(first.converted).toBe(2);
    const names = map1.entries.map((e) => e.output_path);
    expect(new Set(names).size).toBe(2);
    await runPhotoIntake(specRoot);
    const map2 = readMap(specRoot);
    expect(map2).toEqual(map1);
  }, { timeout: 120000 });

  test('C3: rerun holds exactly the current set; stale staging and prev recover', async () => {
    const specRoot = makeSpecRoot();
    const a = await solidPng(20, 20, 1, 2, 3, 1);
    const b = await solidPng(20, 20, 4, 5, 6, 1);
    writeSource(specRoot, 'a.png', a);
    writeSource(specRoot, 'b.png', b);
    await runPhotoIntake(specRoot);
    fs.rmSync(path.join(specRoot, SOURCE_PHOTOS_REL, 'a.png'));
    fs.renameSync(path.join(specRoot, SOURCE_PHOTOS_REL, 'b.png'), path.join(specRoot, SOURCE_PHOTOS_REL, 'c.png'));
    await runPhotoIntake(specRoot);
    const map = readMap(specRoot);
    expect(map.entries.map((e) => e.source_path)).toEqual([`${SOURCE_PHOTOS_REL}/c.png`]);
    const treeFiles = walkFiles(path.join(specRoot, MANAGED_PHOTOS_REL));
    expect(treeFiles).toEqual(map.entries.map((e) => path.posix.relative(MANAGED_PHOTOS_REL, e.output_path)));

    // Temp litter from a killed run never leaks into the tree.
    const webDir = path.join(specRoot, '.spec/shared/business/media/web');
    const liveTree = path.join(specRoot, MANAGED_PHOTOS_REL);
    fs.writeFileSync(path.join(liveTree, '.partial-junk.webp'), Buffer.from('junk'));
    fs.writeFileSync(path.join(webDir, '.photo-map.json.new'), Buffer.from('junk'));
    await runPhotoIntake(specRoot);
    expect(fs.existsSync(path.join(liveTree, '.partial-junk.webp'))).toBe(false);
    expect(fs.existsSync(path.join(webDir, '.photo-map.json.new'))).toBe(false);
    expect(walkFiles(liveTree)).toEqual(
      readMap(specRoot).entries.map((e) => path.posix.relative(MANAGED_PHOTOS_REL, e.output_path)));
  }, { timeout: 120000 });

  test('C5-detect: HEIC, animated GIF and multipage TIFF are excluded untouched', async () => {
    const specRoot = makeSpecRoot();
    const gif = buildAnimGif();
    const multi = buildTiff([{ bits: 8, data: Buffer.from([0x7f]) }, { bits: 8, data: Buffer.from([0x80]) }]);
    expect((await sharp(gif).metadata()).pages).toBe(2);
    expect((await sharp(multi).metadata()).pages).toBe(2);
    writeSource(specRoot, 'old.heic', Buffer.from('not-a-real-heic-file'));
    writeSource(specRoot, 'anim.gif', gif);
    writeSource(specRoot, 'multi.tiff', multi);
    writeSource(specRoot, 'ok.png', await solidPng(20, 20, 7, 8, 9, 1));
    const before = new Map(['old.heic', 'anim.gif', 'multi.tiff'].map((rel) =>
      [rel, sha256Hex(fs.readFileSync(path.join(specRoot, SOURCE_PHOTOS_REL, rel)))] as [string, string]));

    const result = await runPhotoIntake(specRoot);
    expect(result.converted).toBe(1);
    expect(result.excluded).toBe(3);
    const map = readMap(specRoot);
    expect(map.entries).toHaveLength(1);
    expect(map.excluded.map((e) => e.source_path).sort()).toEqual(
      [`${SOURCE_PHOTOS_REL}/anim.gif`, `${SOURCE_PHOTOS_REL}/multi.tiff`, `${SOURCE_PHOTOS_REL}/old.heic`].sort());
    for (const excl of map.excluded) expect(excl.action).toBe('export as JPEG');
    for (const [rel, hash] of before)
      expect(sha256Hex(fs.readFileSync(path.join(specRoot, SOURCE_PHOTOS_REL, rel)))).toBe(hash);
  }, { timeout: 120000 });

  test('C5: APNG uploads are excluded even when sharp reports no pages', async () => {
    const specRoot: string = makeSpecRoot();
    // Valid 1x1 RGBA APNG with two frames, acTL, fcTL and fdAT chunks.
    const animation: Buffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACGFjVEwAAAACAAAAAPONk3AAAAAaZmNUTAAAAAAAAAABAAAAAQAAAAAAAAAAAAEACgAAWn8w0AAAAA1JREFUeJxj+M/A8B8ABQAB/4mZPR0AAAAaZmNUTAAAAAEAAAABAAAAAQAAAAAAAAAAAAEACgAAwQzaBAAAABFmZEFUAAAAAnicY2D4z/AfAAQBAf9i5+mcAAAAAElFTkSuQmCC', 'base64');
    expect((await sharp(animation).metadata()).format).toBe('png');
    expect((await sharp(animation).metadata()).pages).toBeUndefined();
    const source: string = writeSource(specRoot, 'animated.png', animation);
    try {
      const result: Awaited<ReturnType<typeof runPhotoIntake>> = await runPhotoIntake(specRoot);
      expect(result.converted).toBe(0);
      expect(result.map.entries).toHaveLength(0);
      expect(result.map.excluded).toEqual([{
        source_path: `${SOURCE_PHOTOS_REL}/animated.png`,
        reason: 'animated PNG',
        action: 'export as JPEG'
      }]);
      expect(fs.readFileSync(source)).toEqual(animation);
      expect(walkFiles(path.join(specRoot, MANAGED_PHOTOS_REL))).toEqual([]);
    } finally {
      fs.rmSync(specRoot, { recursive: true, force: true });
    }
  });

  test('C6: logos are byte-identical copies with matching hashes', async () => {
    const specRoot = makeSpecRoot();
    const brand = await solidPng(40, 20, 10, 20, 30, 1);
    writeSource(specRoot, 'logos/brand.png', brand);
    const result = await runPhotoIntake(specRoot);
    expect(result.copied).toBe(1);
    const map = readMap(specRoot);
    expect(map.entries).toHaveLength(1);
    const entry = map.entries[0];
    expect(entry.kind).toBe('logo');
    expect(entry.output_path.startsWith(`${MANAGED_PHOTOS_REL}/logos/brand-`)).toBe(true);
    expect(entry.output_path.endsWith('.png')).toBe(true);
    expect(sha256Hex(fs.readFileSync(path.join(specRoot, entry.output_path)))).toBe(sha256Hex(brand));
    expect(entry.output_hash).toBe(sha256Hex(brand));
    expect(entry.source_hash).toBe(sha256Hex(brand));
  }, { timeout: 120000 });

  test('B-F2: supplied README mapping stays readable and resolves to the derivative', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'team.png', await solidPng(20, 20, 1, 1, 1, 1));
    writeSource(specRoot, 'README.md', Buffer.from('# Best For\nteam.png: team hero\n'));
    await runPhotoIntake(specRoot);
    // The source README is readable after the run (originals untouched).
    const readme = fs.readFileSync(path.join(specRoot, SOURCE_PHOTOS_REL, 'README.md'), 'utf8');
    expect(readme.includes('team.png')).toBe(true);
    // The named original resolves through the map to an existing derivative.
    const map = readMap(specRoot);
    const resolved = resolveMappedOutput(map, 'team.png');
    expect(resolved).toBe(map.entries[0].output_path);
    expect(fs.existsSync(path.join(specRoot, resolved!))).toBe(true);
    // Unknown and ambiguous names resolve to null (semantic-search fallback).
    expect(resolveMappedOutput(map, 'nobody.png')).toBeNull();
    // The consumed inventory holds exactly the map-listed set (B-F3).
    expect(walkFiles(path.join(specRoot, MANAGED_PHOTOS_REL))).toEqual(
      map.entries.map((e) => path.posix.relative(MANAGED_PHOTOS_REL, e.output_path)));
  }, { timeout: 120000 });

  test('non-image files are ignored, not triaged', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'README.md', Buffer.from('# Best For\n'));
    writeSource(specRoot, 'notes.txt', Buffer.from('hi'));
    writeSource(specRoot, 'ok.png', await solidPng(20, 20, 1, 1, 1, 1));
    const result = await runPhotoIntake(specRoot);
    expect(result.converted).toBe(1);
    expect(result.excluded).toBe(0);
    const map = readMap(specRoot);
    expect(map.entries).toHaveLength(1);
    expect(map.excluded).toHaveLength(0);
  }, { timeout: 120000 });

  test('map hashes detect post-run tampering', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'ok.png', await solidPng(20, 20, 1, 1, 1, 1));
    await runPhotoIntake(specRoot);
    const map = readMap(specRoot);
    const outAbs = path.join(specRoot, map.entries[0].output_path);
    const tampered = fs.readFileSync(outAbs);
    tampered[Math.floor(tampered.length / 2)] = tampered[Math.floor(tampered.length / 2)] ^ 0xff;
    fs.writeFileSync(outAbs, tampered);
    expect(sha256Hex(fs.readFileSync(outAbs))).not.toBe(map.entries[0].output_hash);
  }, { timeout: 120000 });
});

describe('photo intake publication boundaries (B-F1)', () => {
  const OPTIMIZER_SRC = path.resolve(__dirname, '../../skills/_shared/scripts/photo-intake-optimizer.ts');

  const runKillerAt = (specRoot: string, marker: string): number => {
    const src = fs.readFileSync(OPTIMIZER_SRC, 'utf8');
    expect(src.includes(marker), `kill marker present: ${marker}`).toBe(true);
    const sharpAbs = path.resolve(__dirname, '../../../node_modules/sharp');
    const killer = src
      .replace(marker, marker + '\nprocess.exit(77);')
      .replaceAll("from 'sharp'", `from '${sharpAbs}'`);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'photo-killer-'));
    const killerPath = path.join(dir, 'killer.ts');
    fs.writeFileSync(killerPath, killer);
    try {
      const proc = Bun.spawnSync(['bun', killerPath, '--spec-root', specRoot], { stdout: 'pipe', stderr: 'pipe' });
      return proc.exitCode;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };

  // B's re-check read-back: the previous public map and every previous
  // mapped output remain readable with their old hashes.
  const assertPreviousReadable = (specRoot: string, mapJson: string): void => {
    expect(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')).toBe(mapJson);
    const old = JSON.parse(mapJson) as PhotoMap;
    for (const e of old.entries) {
      const abs = path.join(specRoot, e.output_path);
      expect(fs.existsSync(abs), `previous output readable: ${e.output_path}`).toBe(true);
      expect(sha256Hex(fs.readFileSync(abs))).toBe(e.output_hash);
    }
  };

  const assertLiveCurrent = (specRoot: string): void => {
    const map = readMap(specRoot);
    for (const e of map.entries) {
      expect(sha256Hex(fs.readFileSync(path.join(specRoot, e.source_path)))).toBe(e.source_hash);
      expect(sha256Hex(fs.readFileSync(path.join(specRoot, e.output_path)))).toBe(e.output_hash);
    }
    for (const x of map.excluded) expect(fs.existsSync(path.join(specRoot, x.source_path))).toBe(true);
  };

  const assertNoTempLitter = (specRoot: string): void => {
    const webDir = path.join(specRoot, '.spec/shared/business/media/web');
    expect(fs.existsSync(path.join(webDir, '.photo-map.json.new'))).toBe(false);
    const partials = walkFiles(path.join(specRoot, MANAGED_PHOTOS_REL)).filter((f) => path.posix.basename(f).startsWith('.partial-'));
    expect(partials).toEqual([]);
  };

  const seedRevision = async (): Promise<{ specRoot: string; mapJson: string }> => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'a.png', await solidPng(20, 20, 1, 2, 3, 1));
    await runPhotoIntake(specRoot);
    const mapJson = fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8');
    fs.renameSync(path.join(specRoot, SOURCE_PHOTOS_REL, 'a.png'), path.join(specRoot, SOURCE_PHOTOS_REL, 'b.png'));
    return { specRoot, mapJson };
  };

  const assertRerunCompletes = async (specRoot: string, oldRevision: string): Promise<void> => {
    await runPhotoIntake(specRoot);
    assertLiveCurrent(specRoot);
    expect(readMap(specRoot).revision).not.toBe(oldRevision);
    expect(walkFiles(path.join(specRoot, MANAGED_PHOTOS_REL))).toEqual(
      readMap(specRoot).entries.map((e) => path.posix.relative(MANAGED_PHOTOS_REL, e.output_path)));
    assertNoTempLitter(specRoot);
  };

  test('K1: kill mid-prepare leaves the previous revision fully readable', async () => {
    const { specRoot, mapJson } = await seedRevision();
    const oldRevision = (JSON.parse(mapJson) as PhotoMap).revision;
    expect(runKillerAt(specRoot, '        .toFile(tmpAbs);\n      fs.renameSync(tmpAbs, destAbs);')).toBe(77);
    assertPreviousReadable(specRoot, mapJson);
    await assertRerunCompletes(specRoot, oldRevision);
  }, { timeout: 120000 });

  test('K2: kill after prepare, before the switch, leaves the previous revision fully readable', async () => {
    const { specRoot, mapJson } = await seedRevision();
    const oldRevision = (JSON.parse(mapJson) as PhotoMap).revision;
    expect(runKillerAt(specRoot, "fs.writeFileSync(newMapPath, JSON.stringify(map, null, 2) + '\\n', 'utf8');")).toBe(77);
    assertPreviousReadable(specRoot, mapJson);
    await assertRerunCompletes(specRoot, oldRevision);
  }, { timeout: 120000 });

  test('K4: changed bytes land under a new name; old bytes stay readable until the switch', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'a.png', await solidPng(20, 20, 1, 2, 3, 1));
    await runPhotoIntake(specRoot);
    const mapJson = fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8');
    const oldRevision = (JSON.parse(mapJson) as PhotoMap).revision;
    writeSource(specRoot, 'a.png', await solidPng(20, 20, 9, 9, 9, 1));
    expect(runKillerAt(specRoot, "fs.writeFileSync(newMapPath, JSON.stringify(map, null, 2) + '\\n', 'utf8');")).toBe(77);
    assertPreviousReadable(specRoot, mapJson);
    const afterKill = walkFiles(path.join(specRoot, MANAGED_PHOTOS_REL));
    expect(afterKill).toHaveLength(2);
    await assertRerunCompletes(specRoot, oldRevision);
  }, { timeout: 120000 });

  test('K5: updated logo keeps old bytes readable until after the switch', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'logos/brand.png', await solidPng(20, 20, 255, 0, 0, 1));
    await runPhotoIntake(specRoot);
    const mapJson = fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8');
    const oldRevision = (JSON.parse(mapJson) as PhotoMap).revision;
    const oldHash = (JSON.parse(mapJson) as PhotoMap).entries[0].output_hash;
    const destAbs = path.join(specRoot, (JSON.parse(mapJson) as PhotoMap).entries[0].output_path);
    writeSource(specRoot, 'logos/brand.png', await solidPng(20, 20, 0, 0, 255, 1));
    expect(runKillerAt(specRoot, "fs.writeFileSync(newMapPath, JSON.stringify(map, null, 2) + '\\n', 'utf8');")).toBe(77);
    expect(fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8')).toBe(mapJson);
    expect(sha256Hex(fs.readFileSync(destAbs))).toBe(oldHash);
    await assertRerunCompletes(specRoot, oldRevision);
    const newEntry = readMap(specRoot).entries[0];
    expect(newEntry.output_path).not.toBe((JSON.parse(mapJson) as PhotoMap).entries[0].output_path);
    expect(sha256Hex(fs.readFileSync(path.join(specRoot, newEntry.output_path)))).toBe(newEntry.output_hash);
  }, { timeout: 120000 });

  test('K6: kill after the switch leaves the complete new revision including new logo bytes', async () => {
    const specRoot = makeSpecRoot();
    writeSource(specRoot, 'logos/brand.png', await solidPng(20, 20, 255, 0, 0, 1));
    await runPhotoIntake(specRoot);
    const mapJson = fs.readFileSync(path.join(specRoot, PHOTO_MAP_REL), 'utf8');
    const oldRevision = (JSON.parse(mapJson) as PhotoMap).revision;
    const oldEntry = (JSON.parse(mapJson) as PhotoMap).entries[0];
    writeSource(specRoot, 'logos/brand.png', await solidPng(20, 20, 0, 0, 255, 1));
    expect(runKillerAt(specRoot, 'fs.renameSync(newMapPath, mapPath);')).toBe(77);
    // Complete new revision readable before any recovery: new map plus every
    // listed output with matching bytes, including the new logo.
    assertLiveCurrent(specRoot);
    expect(readMap(specRoot).revision).not.toBe(oldRevision);
    // Retired old logo still present: the F4 unlisted-file trigger that holds
    // approval until a rerun restores the exact set.
    expect(fs.existsSync(path.join(specRoot, oldEntry.output_path))).toBe(true);
    await assertRerunCompletes(specRoot, oldRevision);
  }, { timeout: 120000 });

  test('K3: kill after the switch leaves the complete new revision; rerun restores the exact set', async () => {
    const { specRoot, mapJson } = await seedRevision();
    const oldRevision = (JSON.parse(mapJson) as PhotoMap).revision;
    expect(runKillerAt(specRoot, 'fs.renameSync(newMapPath, mapPath);')).toBe(77);
    assertLiveCurrent(specRoot);
    expect(readMap(specRoot).revision).not.toBe(oldRevision);
    await assertRerunCompletes(specRoot, oldRevision);
  }, { timeout: 120000 });
});

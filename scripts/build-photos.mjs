import exifr from 'exifr';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { saveBuildCache, syncPhotos } from './s3-sync.mjs';

const ROOT = process.cwd();
const PHOTOS_DIR = path.join(ROOT, 'photos');
const OUT_BASE = path.join(ROOT, 'public', 'gallery');
const META_OUT = path.join(ROOT, 'src', 'data', 'photos-meta.generated.json');
const CACHE_DIR = path.join(ROOT, 'node_modules', '.cache', 'ncg-gallery-cache');

const DIRS = {
  thumb: path.join(OUT_BASE, 'thumb'),
  medium: path.join(OUT_BASE, 'medium'),
  large: path.join(OUT_BASE, 'large'),
};

function toHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function colorDistSq(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

/**
 * Extract 5 representative palette colors using deterministic k-means on 48x32 RGB pixels.
 */
function extractPaletteAndLuminance(rgbBuffer) {
  const pixels = [];
  let lumSum = 0;
  for (let i = 0; i < rgbBuffer.length; i += 3) {
    const r = rgbBuffer[i];
    const g = rgbBuffer[i + 1];
    const b = rgbBuffer[i + 2];
    pixels.push([r, g, b]);
    lumSum += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  }

  const luminance = Number((lumSum / Math.max(1, pixels.length)).toFixed(3));
  const k = 5;
  const step = Math.max(1, Math.floor(pixels.length / k));
  let centroids = Array.from({ length: k }, (_, i) => [
    ...pixels[Math.min(i * step, pixels.length - 1)],
  ]);
  let counts = new Array(k).fill(0);

  for (let iter = 0; iter < 8; iter++) {
    const sums = Array.from({ length: k }, () => [0, 0, 0]);
    counts = new Array(k).fill(0);

    for (const px of pixels) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = colorDistSq(px, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      sums[bestIdx][0] += px[0];
      sums[bestIdx][1] += px[1];
      sums[bestIdx][2] += px[2];
      counts[bestIdx]++;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c] = [
          sums[c][0] / counts[c],
          sums[c][1] / counts[c],
          sums[c][2] / counts[c],
        ];
      }
    }
  }

  const ranked = centroids
    .map((rgb, i) => ({ rgb, count: counts[i] }))
    .sort((a, b) => b.count - a.count)
    .map((item) => toHex(item.rgb[0], item.rgb[1], item.rgb[2]));

  const unique = [];
  for (const hex of ranked) {
    if (!unique.includes(hex)) unique.push(hex);
  }
  while (unique.length < 5) {
    unique.push(unique[unique.length - 1] ?? '#22262E');
  }

  return { palette: unique.slice(0, 5), luminance };
}

function formatShutter(val) {
  if (typeof val === 'number' && val > 0) {
    if (val >= 1) return `${Number(val.toFixed(1))}s`;
    return `1/${Math.round(1 / val)}`;
  }
  return String(val ?? '');
}

function formatExifDate(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${val.getFullYear()}-${pad(val.getMonth() + 1)}-${pad(val.getDate())} ${pad(val.getHours())}:${pad(val.getMinutes())}:${pad(val.getSeconds())}`;
  }
  if (typeof val === 'string') {
    return val.trim().replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
  }
  return '';
}

async function needsBuild(outPath, srcMtimeMs) {
  try {
    const st = await fs.stat(outPath);
    return st.mtimeMs < srcMtimeMs;
  } catch {
    return true;
  }
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const results = new Array(items.length);
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function readExifFromFile(srcPath) {
  const fh = await fs.open(srcPath, 'r');
  try {
    const maxBytes = 262144;
    const buf = Buffer.allocUnsafe(maxBytes);
    const { bytesRead } = await fh.read(buf, 0, maxBytes, 0);
    return await exifr.parse(buf.subarray(0, bytesRead), {
      tiff: true,
      exif: true,
      gps: false,
      xmp: false,
      iptc: false,
      icc: false,
      jfif: false,
      ihdr: false,
      reviveValues: false,
      translateValues: false,
    });
  } finally {
    await fh.close();
  }
}

async function main() {
  const syncResult = await syncPhotos({
    root: ROOT,
    photosDir: PHOTOS_DIR,
    outBase: OUT_BASE,
    metaOut: META_OUT,
    cacheDir: CACHE_DIR,
  });

  if (syncResult.mode === 'cache-hit') {
    return;
  }

  await Promise.all([
    fs.mkdir(DIRS.thumb, { recursive: true }),
    fs.mkdir(DIRS.medium, { recursive: true }),
    fs.mkdir(DIRS.large, { recursive: true }),
    fs.mkdir(path.dirname(META_OUT), { recursive: true }),
  ]);

  const entries = (await fs.readdir(PHOTOS_DIR))
    .filter((f) => /\.jpe?g$/i.test(f))
    .sort();

  if (entries.length === 0) {
    throw new Error('No photos found in photos/');
  }

  console.log(`Found ${entries.length} photos. Processing derivatives & pure-JS EXIF metadata...`);

  let builtCount = 0;
  const metaRecords = await runPool(entries, 4, async (fileName) => {
    const srcPath = path.join(PHOTOS_DIR, fileName);
    const stem = path.basename(fileName, path.extname(fileName));
    const stat = await fs.stat(srcPath);

    const thumbWebp = path.join(DIRS.thumb, `${stem}.webp`);
    const medWebp = path.join(DIRS.medium, `${stem}.webp`);
    const medJpg = path.join(DIRS.medium, `${stem}.jpg`);
    const largeWebp = path.join(DIRS.large, `${stem}.webp`);

    const [needThumb, needMedWebp, needMedJpg, needLarge, imgMeta, exifRaw] = await Promise.all([
      needsBuild(thumbWebp, stat.mtimeMs),
      needsBuild(medWebp, stat.mtimeMs),
      needsBuild(medJpg, stat.mtimeMs),
      needsBuild(largeWebp, stat.mtimeMs),
      sharp(srcPath).metadata(),
      readExifFromFile(srcPath),
    ]);

    if (needThumb || needMedWebp || needMedJpg || needLarge) {
      const base = sharp(srcPath).rotate();
      const tasks = [];
      if (needThumb) {
        tasks.push(
          base
            .clone()
            .resize({ width: 640, withoutEnlargement: true })
            .webp({ quality: 80 })
            .toFile(thumbWebp)
        );
      }
      if (needMedWebp) {
        tasks.push(
          base
            .clone()
            .resize({ width: 1280, withoutEnlargement: true })
            .webp({ quality: 82 })
            .toFile(medWebp)
        );
      }
      if (needMedJpg) {
        tasks.push(
          base
            .clone()
            .resize({ width: 1280, withoutEnlargement: true })
            .jpeg({ quality: 82, progressive: true })
            .toFile(medJpg)
        );
      }
      if (needLarge) {
        tasks.push(
          base
            .clone()
            .resize({ width: 2200, withoutEnlargement: true })
            .webp({ quality: 85 })
            .toFile(largeWebp)
        );
      }
      await Promise.all(tasks);
      builtCount++;
    }

    const thumbSharp = sharp(thumbWebp);
    const [lqipBuf, rawSample] = await Promise.all([
      thumbSharp.clone().resize({ width: 24 }).webp({ quality: 55 }).toBuffer(),
      thumbSharp.clone().resize(48, 32, { fit: 'fill' }).removeAlpha().raw().toBuffer(),
    ]);

    const lqip = `data:image/webp;base64,${lqipBuf.toString('base64')}`;
    const { palette, luminance } = extractPaletteAndLuminance(rawSample);

    const exifOrientation = Number(imgMeta.orientation ?? 1);
    const swapDims = exifOrientation >= 5 && exifOrientation <= 8;
    const rawW = Number(imgMeta.width) || 8256;
    const rawH = Number(imgMeta.height) || 5504;
    const width = swapDims ? rawH : rawW;
    const height = swapDims ? rawW : rawH;
    const aspectRatio = Number((width / height).toFixed(4));
    const orientation =
      aspectRatio >= 2.0 ? 'panorama' : aspectRatio < 0.9 ? 'portrait' : 'landscape';

    const exif = exifRaw ?? {};
    const dateTaken = formatExifDate(exif.DateTimeOriginal);
    const focalLengthMm = Number(exif.FocalLength) || 35;
    const fNumber = Number(exif.FNumber) || 2.8;
    const iso = Number(exif.ISO) || 64;
    const shutter = formatShutter(exif.ExposureTime);

    return {
      id: stem,
      fileName,
      width,
      height,
      aspectRatio,
      orientation,
      dateTaken,
      day: dateTaken.slice(0, 10),
      time: dateTaken.slice(11, 16),
      camera: String(exif.Model ?? 'NIKON Z 7').trim(),
      lens: String(exif.LensModel ?? 'NIKKOR Z 24-70mm f/2.8 S').trim(),
      focalLengthMm,
      focalLengthLabel: `${Math.round(focalLengthMm)}mm`,
      fNumber,
      apertureLabel: `f/${Number(fNumber.toFixed(1))}`,
      shutter,
      iso,
      colorSpace:
        exif.ColorSpace === 1 || exif.ColorSpace === 'sRGB'
          ? 'sRGB'
          : String(exif.ColorSpace ?? 'sRGB'),
      fileSizeMB: Number((stat.size / (1024 * 1024)).toFixed(1)),
      lqip,
      palette,
      luminance,
    };
  });

  await fs.writeFile(META_OUT, JSON.stringify(metaRecords, null, 2) + '\n', 'utf8');
  console.log(
    `Done! Processed ${metaRecords.length} photos (${builtCount} newly rendered). Metadata saved to ${path.relative(ROOT, META_OUT)}.`
  );

  if (syncResult.mode === 's3' && syncResult.manifest) {
    await saveBuildCache({
      cacheDir: CACHE_DIR,
      outBase: OUT_BASE,
      metaOut: META_OUT,
      manifest: syncResult.manifest,
    });
    console.log(`[sync] Saved build cache to ${path.relative(ROOT, CACHE_DIR)}.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import { GetObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';
import { createWriteStream } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const DEFAULT_ROOT = process.cwd();

/**
 * Load .env / .env.local without overriding variables already set in process.env.
 */
export async function loadLocalEnvFiles(root = DEFAULT_ROOT) {
  for (const fileName of ['.env', '.env.local']) {
    const filePath = path.join(root, fileName);
    let raw;
    try {
      raw = await fs.readFile(filePath, 'utf8');
    } catch {
      continue;
    }
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

async function listLocalJpegs(photosDir) {
  try {
    const entries = await fs.readdir(photosDir);
    return entries.filter((f) => /\.jpe?g$/i.test(f)).sort();
  } catch {
    return [];
  }
}

function normalizePrefix(rawPrefix) {
  if (rawPrefix === undefined) return 'photos/';
  const cleaned = rawPrefix.trim().replace(/^\/+/, '');
  if (!cleaned) return '';
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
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

async function withRetries(fn, attempts = 3, baseDelayMs = 400) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, baseDelayMs * 2 ** i));
      }
    }
  }
  throw lastErr;
}

async function exists(targetPath) {
  try {
    await fs.access(targetPath);
    return true;
  } catch {
    return false;
  }
}

function manifestsMatch(a, b) {
  if (!a || !b) return false;
  if (a.version !== b.version || a.source !== b.source) return false;
  if (!Array.isArray(a.objects) || !Array.isArray(b.objects)) return false;
  if (a.objects.length !== b.objects.length) return false;
  for (let i = 0; i < a.objects.length; i++) {
    const x = a.objects[i];
    const y = b.objects[i];
    if (
      x.fileName !== y.fileName ||
      x.key !== y.key ||
      x.etag !== y.etag ||
      x.size !== y.size
    ) {
      return false;
    }
  }
  return true;
}

async function hasCompleteCachedDerivatives(cacheDir, manifest) {
  const cachedMeta = path.join(cacheDir, 'photos-meta.generated.json');
  if (!(await exists(cachedMeta))) return false;

  for (const obj of manifest.objects) {
    const stem = path.basename(obj.fileName, path.extname(obj.fileName));
    const expected = [
      path.join(cacheDir, 'gallery', 'thumb', `${stem}.webp`),
      path.join(cacheDir, 'gallery', 'medium', `${stem}.webp`),
      path.join(cacheDir, 'gallery', 'medium', `${stem}.jpg`),
      path.join(cacheDir, 'gallery', 'large', `${stem}.webp`),
    ];
    for (const file of expected) {
      if (!(await exists(file))) return false;
    }
  }
  return true;
}

async function tryRestoreFromCache({ cacheDir, outBase, metaOut, manifest }) {
  const manifestPath = path.join(cacheDir, 'manifest.json');
  let cachedManifest;
  try {
    cachedManifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  } catch {
    return false;
  }

  if (!manifestsMatch(cachedManifest, manifest)) return false;
  if (!(await hasCompleteCachedDerivatives(cacheDir, manifest))) return false;

  await fs.rm(outBase, { recursive: true, force: true });
  await fs.mkdir(path.dirname(outBase), { recursive: true });
  await fs.cp(path.join(cacheDir, 'gallery'), outBase, { recursive: true });

  await fs.mkdir(path.dirname(metaOut), { recursive: true });
  await fs.copyFile(path.join(cacheDir, 'photos-meta.generated.json'), metaOut);
  return true;
}

export async function saveBuildCache({
  cacheDir = path.join(DEFAULT_ROOT, 'node_modules', '.cache', 'ncg-gallery-cache'),
  outBase = path.join(DEFAULT_ROOT, 'public', 'gallery'),
  metaOut = path.join(DEFAULT_ROOT, 'src', 'data', 'photos-meta.generated.json'),
  manifest,
}) {
  if (!manifest) return;
  await fs.mkdir(cacheDir, { recursive: true });
  const cachedGallery = path.join(cacheDir, 'gallery');
  await fs.rm(cachedGallery, { recursive: true, force: true });
  await fs.cp(outBase, cachedGallery, { recursive: true });
  await fs.copyFile(metaOut, path.join(cacheDir, 'photos-meta.generated.json'));
  await fs.writeFile(
    path.join(cacheDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8'
  );
}

function createS3ClientFromEnv() {
  const endpoint = process.env.S3_ENDPOINT?.trim() || undefined;
  const region =
    process.env.S3_REGION?.trim() ||
    process.env.AWS_REGION?.trim() ||
    (endpoint ? 'auto' : 'us-east-1');
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === 'true';

  const accessKeyId =
    process.env.S3_ACCESS_KEY_ID?.trim() || process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey =
    process.env.S3_SECRET_ACCESS_KEY?.trim() || process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const sessionToken =
    process.env.S3_SESSION_TOKEN?.trim() || process.env.AWS_SESSION_TOKEN?.trim();

  const config = {
    region,
    ...(endpoint ? { endpoint } : {}),
    ...(forcePathStyle ? { forcePathStyle: true } : {}),
  };

  if (accessKeyId && secretAccessKey) {
    config.credentials = {
      accessKeyId,
      secretAccessKey,
      ...(sessionToken ? { sessionToken } : {}),
    };
  }

  return { client: new S3Client(config), endpoint, region };
}

async function listS3PhotoObjects(client, bucket, prefix) {
  const objects = [];
  let continuationToken;

  do {
    const res = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix || undefined,
        ContinuationToken: continuationToken,
      })
    );

    for (const item of res.Contents ?? []) {
      const key = item.Key ?? '';
      if (!key || key.endsWith('/')) continue;
      const fileName = path.basename(key);
      if (!/\.jpe?g$/i.test(fileName)) continue;
      objects.push({
        fileName,
        key,
        etag: String(item.ETag ?? '').replaceAll('"', ''),
        size: Number(item.Size ?? 0),
      });
    }

    continuationToken = res.IsTruncated ? res.NextContinuationToken : undefined;
  } while (continuationToken);

  objects.sort((a, b) => a.fileName.localeCompare(b.fileName));
  return objects;
}

async function readCuratedPhotoIds(root) {
  const curationPath = path.join(root, 'src', 'data', 'curation.ts');
  const source = await fs.readFile(curationPath, 'utf8');
  const matches = Array.from(source.matchAll(/id:\s*'([A-Za-z0-9_-]+)'/g)).map((m) => m[1]);
  return Array.from(new Set(matches));
}

async function downloadStreamToFile(readableBody, destPath) {
  const tmpPath = `${destPath}.part`;
  const stream =
    readableBody instanceof Readable ? readableBody : Readable.fromWeb(readableBody);
  await pipeline(stream, createWriteStream(tmpPath));
  await fs.rename(tmpPath, destPath);
}

/**
 * Ensure raw photos exist locally or restore prebuilt derivatives from cache.
 * Modes:
 *   - 'local': photos/ already contains images (default local workflow)
 *   - 'cache-hit': S3 manifest matched node_modules/.cache and derivatives were restored
 *   - 's3': downloaded missing/changed photos from S3-compatible bucket
 *   - 'http': downloaded curated photos from PHOTOS_PUBLIC_BASE_URL
 */
export async function syncPhotos({
  root = DEFAULT_ROOT,
  photosDir = path.join(root, 'photos'),
  outBase = path.join(root, 'public', 'gallery'),
  metaOut = path.join(root, 'src', 'data', 'photos-meta.generated.json'),
  cacheDir = path.join(root, 'node_modules', '.cache', 'ncg-gallery-cache'),
} = {}) {
  await loadLocalEnvFiles(root);

  const forceSync = process.env.S3_FORCE_SYNC === 'true';
  const localPhotos = await listLocalJpegs(photosDir);
  if (localPhotos.length > 0 && !forceSync) {
    console.log(`[sync] Using ${localPhotos.length} local photos in ${path.relative(root, photosDir) || 'photos'}/`);
    return { mode: 'local', count: localPhotos.length };
  }

  const bucket = process.env.S3_BUCKET?.trim();
  if (bucket) {
    const prefix = normalizePrefix(process.env.S3_PREFIX);
    const { client, endpoint, region } = createS3ClientFromEnv();
    console.log(
      `[sync] Listing s3://${bucket}/${prefix} (${endpoint ? `endpoint: ${endpoint}, ` : ''}region: ${region})...`
    );

    const objects = await listS3PhotoObjects(client, bucket, prefix);
    if (objects.length === 0) {
      throw new Error(
        `No .jpg/.jpeg objects found in s3://${bucket}/${prefix}. Check S3_BUCKET and S3_PREFIX.`
      );
    }

    const manifest = {
      version: 1,
      source: `${endpoint || 'aws'}/${bucket}/${prefix}`,
      objects,
    };

    if (!forceSync) {
      const restored = await tryRestoreFromCache({ cacheDir, outBase, metaOut, manifest });
      if (restored) {
        console.log(
          `[sync] Cache hit (${objects.length} photos unchanged). Restored derivatives & metadata from cache.`
        );
        return { mode: 'cache-hit', count: objects.length, manifest };
      }
    }

    await fs.mkdir(photosDir, { recursive: true });
    let downloaded = 0;
    let skipped = 0;

    await runPool(objects, 6, async (obj) => {
      const destPath = path.join(photosDir, obj.fileName);
      if (!forceSync && obj.size > 0) {
        try {
          const st = await fs.stat(destPath);
          if (st.size === obj.size) {
            skipped++;
            return;
          }
        } catch {
          // file does not exist yet
        }
      }

      await withRetries(async () => {
        const res = await client.send(
          new GetObjectCommand({
            Bucket: bucket,
            Key: obj.key,
          })
        );
        if (!res.Body) {
          throw new Error(`Empty response body for s3://${bucket}/${obj.key}`);
        }
        await downloadStreamToFile(res.Body, destPath);
      });
      downloaded++;
    });

    console.log(
      `[sync] S3 sync complete: ${downloaded} downloaded, ${skipped} reused (${objects.length} total).`
    );
    return { mode: 's3', count: objects.length, manifest };
  }

  const publicBase = process.env.PHOTOS_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '');
  if (publicBase) {
    const ids = await readCuratedPhotoIds(root);
    if (ids.length === 0) {
      throw new Error('Could not find curated photo IDs in src/data/curation.ts');
    }

    await fs.mkdir(photosDir, { recursive: true });
    let downloaded = 0;
    let skipped = 0;

    await runPool(ids, 6, async (id) => {
      const destPath = path.join(photosDir, `${id}.jpg`);
      if (!forceSync && (await exists(destPath))) {
        skipped++;
        return;
      }

      await withRetries(async () => {
        let res = await fetch(`${publicBase}/${id}.jpg`);
        if (res.status === 404) {
          res = await fetch(`${publicBase}/${id}.JPG`);
        }
        if (!res.ok || !res.body) {
          throw new Error(`HTTP ${res.status} downloading ${publicBase}/${id}.jpg`);
        }
        await downloadStreamToFile(res.body, destPath);
      });
      downloaded++;
    });

    console.log(
      `[sync] HTTP sync complete from ${publicBase}: ${downloaded} downloaded, ${skipped} reused.`
    );
    return { mode: 'http', count: ids.length };
  }

  throw new Error(
    [
      'No photos found locally in photos/ and no remote photo source is configured.',
      'Set either:',
      '  - S3_BUCKET (+ S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, optional S3_ENDPOINT, S3_PREFIX)',
      '  - or PHOTOS_PUBLIC_BASE_URL (e.g. https://cdn.example.com/photos)',
    ].join('\n')
  );
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  syncPhotos().catch((err) => {
    console.error('[sync] Failed:', err.message || err);
    process.exit(1);
  });
}

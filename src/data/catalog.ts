import rawMeta from './photos-meta.generated.json';
import {
  AUTHOR_INFO,
  CHAPTERS,
  PHOTO_CURATIONS,
  type ChapterId,
  type ChapterMeta,
  type PhotoCuration,
} from './curation';

export type Orientation = 'landscape' | 'portrait' | 'panorama';

export interface GeneratedPhotoMeta {
  id: string;
  fileName: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: Orientation;
  dateTaken: string;
  day: string;
  time: string;
  camera: string;
  lens: string;
  focalLengthMm: number;
  focalLengthLabel: string;
  fNumber: number;
  apertureLabel: string;
  shutter: string;
  iso: number;
  colorSpace: string;
  fileSizeMB: number;
  lqip: string;
  palette: string[];
  luminance: number;
}

export interface PhotoRecord extends PhotoCuration, GeneratedPhotoMeta {
  plateNumber: number;
  plateCode: string;
  chapter: ChapterMeta;
  srcThumbWebp: string;
  srcMedWebp: string;
  srcMedJpg: string;
  srcLargeWebp: string;
}

const BASE = import.meta.env.BASE_URL ?? '/';

const metaMap = new Map<string, GeneratedPhotoMeta>(
  (rawMeta as GeneratedPhotoMeta[]).map((m) => [m.id, m])
);

const chapterMap = new Map<ChapterId, ChapterMeta>(
  CHAPTERS.map((c) => [c.id, c])
);

export const PHOTOS: PhotoRecord[] = PHOTO_CURATIONS.map((curation, idx) => {
  const meta = metaMap.get(curation.id);
  if (!meta) {
    throw new Error(`Missing generated metadata for photo ${curation.id}`);
  }
  const chapter = chapterMap.get(curation.chapterId);
  if (!chapter) {
    throw new Error(`Missing chapter metadata for ${curation.chapterId}`);
  }
  const plateNumber = idx + 1;
  const plateCode = `PL. ${String(plateNumber).padStart(2, '0')}`;

  return {
    ...curation,
    ...meta,
    plateNumber,
    plateCode,
    chapter,
    srcThumbWebp: `${BASE}gallery/thumb/${curation.id}.webp`,
    srcMedWebp: `${BASE}gallery/medium/${curation.id}.webp`,
    srcMedJpg: `${BASE}gallery/medium/${curation.id}.jpg`,
    srcLargeWebp: `${BASE}gallery/large/${curation.id}.webp`,
  };
});

export const PHOTO_BY_ID = new Map<string, PhotoRecord>(
  PHOTOS.map((p) => [p.id, p])
);

export const HERO_PHOTOS: PhotoRecord[] = [
  PHOTO_BY_ID.get('DSC_0794')!,
  PHOTO_BY_ID.get('DSC_0638')!,
  PHOTO_BY_ID.get('DSC_0671')!,
  PHOTO_BY_ID.get('DSC_0749')!,
];

export const CHAPTER_GROUPS = CHAPTERS.map((chapter) => ({
  chapter,
  photos: PHOTOS.filter((p) => p.chapterId === chapter.id),
}));

export const ALL_TAGS: Array<{ tag: string; count: number }> = (() => {
  const counts = new Map<string, number>();
  for (const photo of PHOTOS) {
    for (const tag of photo.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-Hans-CN'));
})();

export interface TelemetryStats {
  total: number;
  landscapeCount: number;
  portraitCount: number;
  panoramaCount: number;
  focalBuckets: Array<{ label: string; count: number; pct: number }>;
  dayBuckets: Array<{ dayLabel: string; count: number; pct: number }>;
  isoRange: string;
  apertureRange: string;
}

export const TELEMETRY: TelemetryStats = (() => {
  const total = PHOTOS.length;
  const landscapeCount = PHOTOS.filter((p) => p.orientation === 'landscape').length;
  const portraitCount = PHOTOS.filter((p) => p.orientation === 'portrait').length;
  const panoramaCount = PHOTOS.filter((p) => p.orientation === 'panorama').length;

  const focalDefs = [
    { label: '24–28mm', test: (mm: number) => mm <= 28 },
    { label: '33–45mm', test: (mm: number) => mm > 28 && mm <= 45 },
    { label: '47–59mm', test: (mm: number) => mm > 45 && mm <= 59 },
    { label: '70mm', test: (mm: number) => mm > 59 },
  ];

  const focalBuckets = focalDefs.map((def) => {
    const count = PHOTOS.filter((p) => def.test(p.focalLengthMm)).length;
    return {
      label: def.label,
      count,
      pct: Math.round((count / total) * 100),
    };
  });

  const dayDefs = [
    { key: '2026-11-12', dayLabel: '11.12 哈尔滨夜' },
    { key: '2026-11-13', dayLabel: '11.13 旧厂铁轨' },
    { key: '2026-11-14', dayLabel: '11.14 雾凇晨途' },
    { key: '2026-11-15', dayLabel: '11.15 大庆冰原' },
  ];

  const dayBuckets = dayDefs.map((d) => {
    const count = PHOTOS.filter((p) => p.day === d.key).length;
    return {
      dayLabel: d.dayLabel,
      count,
      pct: Math.round((count / total) * 100),
    };
  });

  const isos = PHOTOS.map((p) => p.iso);
  const fNums = PHOTOS.map((p) => p.fNumber);

  return {
    total,
    landscapeCount,
    portraitCount,
    panoramaCount,
    focalBuckets,
    dayBuckets,
    isoRange: `ISO ${Math.min(...isos)} — ${Math.max(...isos)}`,
    apertureRange: `f/${Math.min(...fNums)} — f/${Math.max(...fNums)}`,
  };
})();

export { AUTHOR_INFO, CHAPTERS, type ChapterId };

export type ChapterId = 'ch1' | 'ch2' | 'ch3' | 'ch4';

export type LayoutRole = 'featured' | 'panorama' | 'standard';
export type GridSpan = 4 | 6 | 8 | 12;

export interface ChapterMeta {
  id: ChapterId;
  roman: string;
  titleZh: string;
  titleEn: string;
  period: string;
  location: string;
  plateRange: string;
  introZh: string;
  introEn: string;
}

export interface PhotoCuration {
  id: string;
  chapterId: ChapterId;
  titleZh: string;
  titleEn: string;
  caption: string;
  tags: string[];
  role: LayoutRole;
  span: GridSpan;
  isHeroCandidate?: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveAuthorNames(): {
  nameZh: string;
  nameEn: string;
  displayName: string;
  displayNameZhParen: string;
} {
  const rawZh = (import.meta.env.VITE_AUTHOR_NAME ?? '').trim();
  const rawEn = (import.meta.env.VITE_AUTHOR_NAME_EN ?? '').trim();

  let zh: string;
  let en: string;
  if (!rawZh && !rawEn) {
    zh = '张三';
    en = 'Zhang San';
  } else if (rawZh && rawEn && rawZh !== rawEn) {
    zh = rawZh;
    en = rawEn;
  } else {
    zh = rawZh || rawEn;
    en = '';
  }

  const nameZh = escapeHtml(zh);
  const nameEn = escapeHtml(en);
  return {
    nameZh,
    nameEn,
    displayName: nameEn ? `${nameZh} (${nameEn})` : nameZh,
    displayNameZhParen: nameEn ? `${nameZh}（${nameEn}）` : nameZh,
  };
}

const RESOLVED_AUTHOR = resolveAuthorNames();

export const AUTHOR_INFO = {
  ...RESOLVED_AUTHOR,
  exhibitionZh: '北地初冬',
  exhibitionEn: 'NORTH OF NOVEMBER',
  subtitleZh: '松嫩平原与冰城四日影像志 · 2026.11.12 — 11.15',
  subtitleEn: 'Four Days Across Harbin & Daqing · November 12–15, 2026',
  statementZh: [
    '十一月中旬，北方尚未迎来深冬的大雪，却已褪去秋日的最后一丝温度。在哈尔滨与大庆之间的四天里，我沿着松花江畔的旧街、红砖围合的院落、穿过枯林的废弃铁轨，以及大庆油田辽阔的冰湖苇原行走。',
    '这组五十一幅影像记录了白昼极短的北国初冬：夜幕在下午四点半悄然垂落，索菲亚教堂的砖拱在钴蓝夜色中亮起暖光；次日正午的斜阳穿过格子窗，照亮一间空室里的红椅；而在寒潮初临的荒原上，磕头机在结冰的湖面与芦苇之间不知疲倦地上下往复，直到暮色把最后一缕余晖沉入冰面之下。',
  ],
  statementEn:
    'Photographed over four November days across Harbin and the Songnen Plain, these fifty-one plates trace the quiet threshold between late autumn and deep winter—where red-brick colonnades, silent railway spurs, hoarfrost paths, and rhythmic oilfield pumpjacks meet the earliest blue dusk.',
};

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'ch1',
    roman: 'I',
    titleZh: '冰城夜色',
    titleEn: 'Nightfall in the Ice City',
    period: '2026.11.12 · 17:34 — 18:37',
    location: '哈尔滨 · 沿江与索菲亚广场',
    plateRange: 'PL. 01 — 08',
    introZh:
      '初冬的哈尔滨，五点半已入深蓝夜幕。江畔廊柱的投光、纪念塔的剪影与百年红砖穹顶，在零下气温里保持着克制而温热的秩序。',
    introEn:
      'By half past five, cobalt night settles over the Songhua River. Floodlit colonnades and Byzantine brick arches hold a quiet warmth against the frost.',
  },
  {
    id: 'ch2',
    roman: 'II',
    titleZh: '红砖与铁轨',
    titleEn: 'Red Brick & Silent Rails',
    period: '2026.11.13 · 11:14 — 12:27',
    location: '哈尔滨 · 旧工业区与林间支线',
    plateRange: 'PL. 09 — 25',
    introZh:
      '正午的阳光斜切过红砖厂房与枯枝林荫。空室窗前的一把红椅、碎石坪上的长影、以及隐入薄雾的旧铁轨，留存着东北工业记忆的静默刻度。',
    introEn:
      'Low midday sun cuts across red-brick barracks and leafless oaks. An empty room holds a crimson chair; rusted rails disappear into pale winter haze.',
  },
  {
    id: 'ch3',
    roman: 'III',
    titleZh: '初霜与荒原',
    titleEn: 'First Frost & Oilfield Marsh',
    period: '2026.11.14 — 15 · 09:24 — 11:43',
    location: '松嫩平原 · 雾凇林径与大庆湿地',
    plateRange: 'PL. 26 — 42',
    introZh:
      '一夜寒潮带来了枝头雾凇。向西进入大庆湿地，芦苇枯黄、湖面初封，明黄与朱红的抽油机在湛蓝晴空下以恒定节拍起落，与荒原达成奇异的共生。',
    introEn:
      'Overnight hoarfrost coats the pines before the road opens onto Daqing’s frozen marshes, where crimson and yellow pumpjacks keep steady rhythm amidst russet reeds.',
  },
  {
    id: 'ch4',
    roman: 'IV',
    titleZh: '工业暮色',
    titleEn: 'Industrial Dusk & Last Light',
    period: '2026.11.15 · 14:25 — 15:02',
    location: '大庆 · 炼厂、管桥与冰湖堤道',
    plateRange: 'PL. 43 — 51',
    introZh:
      '下午两点半，太阳已迅速西沉。高耸的烟囱、被夕阳镀金的输油管桥、冷却塔升起的白烟，以及最终归于冰湖蓝调的芦苇剪影，为四日行程画下静谧句点。',
    introEn:
      'Before three in the afternoon, low amber light grazes smokestacks and overhead pipelines, fading into twilight over icy reeds and a lone causeway.',
  },
];

export const PHOTO_CURATIONS: PhotoCuration[] = [
  // Chapter 1: 8 photos
  {
    id: 'DSC_0635',
    chapterId: 'ch1',
    titleZh: '廊柱流光',
    titleEn: 'Colonnade of Night Light',
    caption: '沿江长廊的罗马柱列在探照灯束下勾勒出夜色弧线，行人走入光影尽头的垂柳下。',
    tags: ['夜色', '建筑'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0636',
    chapterId: 'ch1',
    titleZh: '纪念塔蓝调',
    titleEn: 'Monument in Cobalt Dusk',
    caption: '深蓝天幕下，防洪纪念塔与紫金灯带在广场一端静立，城市刚进入初冬的夜晚。',
    tags: ['夜色', '建筑'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0637',
    chapterId: 'ch1',
    titleZh: '柱间剪影',
    titleEn: 'Silhouettes Between Columns',
    caption: '两位驻足眺望的旅人剪影嵌在对称石柱之间，远处塔身被暖红灯束点亮。',
    tags: ['夜色', '人文'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0638',
    chapterId: 'ch1',
    titleZh: '索菲亚之夜',
    titleEn: 'Saint Sophia at Nightfall',
    caption: '绿色洋葱头穹顶与赭红砖墙在泛光照明下浮现，周围现代楼宇退为冷蓝背景。',
    tags: ['夜色', '建筑'],
    role: 'featured',
    span: 12,
    isHeroCandidate: true,
  },
  {
    id: 'DSC_0644',
    chapterId: 'ch1',
    titleZh: '穹顶与金十字',
    titleEn: 'Brick Arches & Gilded Cross',
    caption: '长焦压缩下的砖砌券窗与金色十字架，灯光从拱券内侧向上漫溢。',
    tags: ['夜色', '建筑'],
    role: 'standard',
    span: 8,
  },
  {
    id: 'DSC_0645',
    chapterId: 'ch1',
    titleZh: '仰望洋葱顶',
    titleEn: 'Spire Against Indigo Sky',
    caption: '竖幅仰拍将繁复的红砖塔楼与穹顶置于深靛蓝夜空之中，庄重而静谧。',
    tags: ['夜色', '建筑'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0653',
    chapterId: 'ch1',
    titleZh: '红砖灯廊',
    titleEn: 'Red-Brick Lantern Arcade',
    caption: '连续壁灯沿厚重红砖外墙延伸至铁艺拱门，暖光落在潮冷的石板地面。',
    tags: ['夜色', '红砖', '建筑'],
    role: 'standard',
    span: 8,
  },
  {
    id: 'DSC_0654',
    chapterId: 'ch1',
    titleZh: '廊檐暖灯',
    titleEn: 'Warm Sconces on Brickwork',
    caption: '近景聚焦砖墙肌理与三盏阶梯状壁灯，暗部沉入黑夜，暖意收束在檐角。',
    tags: ['夜色', '红砖'],
    role: 'standard',
    span: 4,
  },

  // Chapter 2: 17 photos
  {
    id: 'DSC_0664',
    chapterId: 'ch2',
    titleZh: '旧砖楼前',
    titleEn: 'Passing the Red-Brick Barracks',
    caption: '穿白羽绒服的母亲牵着孩子走过红砖旧楼前的砂石广场，冬衣与砖墙形成朴素呼应。',
    tags: ['红砖', '人文', '建筑'],
    role: 'featured',
    span: 8,
  },
  {
    id: 'DSC_0668',
    chapterId: 'ch2',
    titleZh: '砂石坪与三烟囱',
    titleEn: 'Across the Gravel Courtyard',
    caption: '空旷的灰褐碎石坪尽头矗立着三座旧烟囱，远处的行人几乎隐没在尺度之中。',
    tags: ['人文', '工业'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0671',
    chapterId: 'ch2',
    titleZh: '窗前红椅',
    titleEn: 'Crimson Chair by Winter Light',
    caption: '十一月斜阳穿过铁格窗在灰墙上投下斑驳光栅，一把红椅静置在暖气片旁。',
    tags: ['室内', '光影'],
    role: 'featured',
    span: 12,
    isHeroCandidate: true,
  },
  {
    id: 'DSC_0673',
    chapterId: 'ch2',
    titleZh: '逆光枯枝与黑廊',
    titleEn: 'Bare Trees & Dark Wings',
    caption: '广角将深色长廊与院中枯树一同收拢，苍白冬光在枝桠间散射出清冽的质感。',
    tags: ['建筑', '冬树'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0677',
    chapterId: 'ch2',
    titleZh: '寒林广场',
    titleEn: 'Gnarled Oaks on the Square',
    caption: '落尽叶片的老榆树与深绿针叶林列在广场一侧，远方楼影隐约于冬雾。',
    tags: ['冬树', '建筑'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0678',
    chapterId: 'ch2',
    titleZh: '雾中孤树',
    titleEn: 'Solitary Tree in Winter Haze',
    caption: '竖构图突显一棵舒展枯枝的大树，薄雾让远处的厂房与居民楼退成淡灰剪影。',
    tags: ['冬树'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0681',
    chapterId: 'ch2',
    titleZh: '林间旧铁轨',
    titleEn: 'Old Rails Through Bare Woods',
    caption: '覆满落叶的碎石路基上，两条锈迹钢轨笔直穿过枯林，一侧是斑驳的旧厂房外墙。',
    tags: ['铁轨', '冬树'],
    role: 'featured',
    span: 8,
  },
  {
    id: 'DSC_0693',
    chapterId: 'ch2',
    titleZh: '落叶林荫道',
    titleEn: 'Avenue of Fallen Leaves',
    caption: '长焦将两列杨树压成一条对称甬道，金褐落叶厚厚铺满整条林间小径。',
    tags: ['冬树'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0694',
    chapterId: 'ch2',
    titleZh: '驶向冬雾的钢轨',
    titleEn: 'Tracks Into Pale Mist',
    caption: '站在道心望向远方，铁轨在淡蓝雾气中逐渐收拢，尽头隐约可见旧日站台轮廓。',
    tags: ['铁轨', '冬树'],
    role: 'standard',
    span: 8,
  },
  {
    id: 'DSC_0695',
    chapterId: 'ch2',
    titleZh: '背光松列',
    titleEn: 'Backlit Northern Spruces',
    caption: '一排黑绿云杉在强烈逆光中投下整齐的长影，地面的砾石泛着银灰冷光。',
    tags: ['冬树', '光影'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0696',
    chapterId: 'ch2',
    titleZh: '枕木与碎石',
    titleEn: 'Rusted Spur & Gravel',
    caption: '斑驳树影斜铺在铁路支线上，每一根枕木与碎石都带着干冷空气的清晰棱角。',
    tags: ['铁轨'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0698',
    chapterId: 'ch2',
    titleZh: '松柏与枯杨',
    titleEn: 'Pines Meeting Winter Poplars',
    caption: '左侧常青松林与右侧枯黄杨树形成鲜明冷暖对照，在蓝天之下划出对称中轴。',
    tags: ['冬树'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0700',
    chapterId: 'ch2',
    titleZh: '寒松矩阵',
    titleEn: 'Colonnade of Winter Pines',
    caption: '整齐的云杉列阵向左下方延展，冬日晴空干净得近乎透明。',
    tags: ['冬树'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0701',
    chapterId: 'ch2',
    titleZh: '枯枝掩红砖',
    titleEn: 'Red Brick Beneath Bare Boughs',
    caption: '倾斜的老树枝桠探向绿顶红砖平房，午后阳光把砖面烘出温和的橘红。',
    tags: ['红砖', '建筑'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0704',
    chapterId: 'ch2',
    titleZh: '斜影与寒空',
    titleEn: 'Diagonal Shadow on Stone',
    caption: '一道锐利的建筑阴影斜切过石子地面，与高耸的枯树形成严谨的几何分割。',
    tags: ['冬树', '光影'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0707',
    chapterId: 'ch2',
    titleZh: '砖墙与石凳',
    titleEn: 'Sunlit Brick & Quiet Bench',
    caption: '粗壮树干守在红砖墙角，墙根下一方白色石凳承接着正午微弱的日光。',
    tags: ['红砖', '光影'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0709',
    chapterId: 'ch2',
    titleZh: '树下双影',
    titleEn: 'Two Elders Under the Arching Tree',
    caption: '两位老人并肩坐在树荫长凳上晒太阳，构成了这座旧院落里最松弛的瞬间。',
    tags: ['人文', '冬树'],
    role: 'featured',
    span: 4,
  },

  // Chapter 3: 17 photos
  {
    id: 'DSC_0713',
    chapterId: 'ch3',
    titleZh: '雾凇晨径',
    titleEn: 'Hoarfrost Morning Path',
    caption: '寒潮过后的清晨，白桦与松柏挂满银白雾凇，林间小径铺满未化的秋叶。',
    tags: ['初霜', '冬树'],
    role: 'featured',
    span: 8,
  },
  {
    id: 'DSC_0718',
    chapterId: 'ch3',
    titleZh: '芦荡冰径',
    titleEn: 'Footpath Through Russet Reeds',
    caption: '俯拍枯褐芦苇荡中踩出的白色小径，远端连着初结薄冰的水面。',
    tags: ['芦苇', '冰湖'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0721',
    chapterId: 'ch3',
    titleZh: '芦苇深处磕头机',
    titleEn: 'Pumpjacks Beyond Tall Reeds',
    caption: '密实枯黄的芦苇占据大半画幅，天际线上三座红色抽油机正缓缓仰俯。',
    tags: ['芦苇', '磕头机'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0726',
    chapterId: 'ch3',
    titleZh: '湛蓝电杆',
    titleEn: 'Utility Poles in Cerulean Sky',
    caption: '极简的仰视视角，双股水泥电杆与斜拉线刺破纯粹的北方晴空。',
    tags: ['工业', '荒原'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0727',
    chapterId: 'ch3',
    titleZh: '冰塘倒影',
    titleEn: 'Frozen Pond & Distant Rigs',
    caption: '几株白芦苇摇曳在半冻的冰塘前，对岸红黑相间的磕头机清晰可辨。',
    tags: ['冰湖', '芦苇', '磕头机'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0728',
    chapterId: 'ch3',
    titleZh: '苍茫苇原 · 宽银幕',
    titleEn: 'Vast Reed Plain (21:9)',
    caption: '21:9 宽银幕画幅摊开一整片起伏的褐色苇原，天空与大地以近乎二八分的比例相接。',
    tags: ['芦苇', '荒原'],
    role: 'panorama',
    span: 12,
  },
  {
    id: 'DSC_0736',
    chapterId: 'ch3',
    titleZh: '苇花与红机',
    titleEn: 'Crimson Pumpjack Above Reeds',
    caption: '长焦把风中的银白苇穗拉至眼前，背后高举的红黑游梁如一只钢铁巨鸟。',
    tags: ['芦苇', '磕头机'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0746',
    chapterId: 'ch3',
    titleZh: '荒原阵列',
    titleEn: 'Oilfield Rigs Across the Marsh',
    caption: '逆光下十余座磕头机散布于枯苇湿地，在微寒空气里呈现剪影般的工业诗意。',
    tags: ['磕头机', '荒原'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0748',
    chapterId: 'ch3',
    titleZh: '霜苇临冰',
    titleEn: 'Wind-Swept Reeds by Ice',
    caption: '芦苇斜倾在半冻湖畔，水岸另一侧的采油架与电线杆构成水平延展。',
    tags: ['芦苇', '冰湖', '磕头机'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0749',
    chapterId: 'ch3',
    titleZh: '冰原抽油机 · 宽银幕',
    titleEn: 'Frozen Lake Horizon (21:9)',
    caption: '超宽画幅横扫封冻的浅蓝湖面，斑驳冰花与远岸油井群延展出北地的孤寂尺度。',
    tags: ['冰湖', '磕头机'],
    role: 'panorama',
    span: 12,
    isHeroCandidate: true,
  },
  {
    id: 'DSC_0751',
    chapterId: 'ch3',
    titleZh: '冰纹向远岸',
    titleEn: 'Ice Patterns Toward Yellow Rigs',
    caption: '浅灰与淡蓝交织的冰面纹理推向远岸，几台明黄色抽油机成为冷色调里的亮斑。',
    tags: ['冰湖', '磕头机'],
    role: 'standard',
    span: 8,
  },
  {
    id: 'DSC_0753',
    chapterId: 'ch3',
    titleZh: '乳白冰面',
    titleEn: 'Milky Ice & Oilfield Shore',
    caption: '竖幅构图压缩了冰面纵深，层层叠叠的冰纹如素描笔触铺向彼岸油井。',
    tags: ['冰湖', '磕头机'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0755',
    chapterId: 'ch3',
    titleZh: '路畔冰湖',
    titleEn: 'Roadside Trees & Ice-Blue Water',
    caption: '柏油路边缘四棵枯树并排而立，枝干背后是清冽的蓝白冰湖。',
    tags: ['冰湖', '冬树'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0759',
    chapterId: 'ch3',
    titleZh: '晴空黄机',
    titleEn: 'Yellow Pumpjacks in Cobalt Sky',
    caption: '高饱和的午间蓝天下，三台亮黄色抽油机从干草坡后探出，与电杆遥相呼应。',
    tags: ['磕头机', '荒原'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0769',
    chapterId: 'ch3',
    titleZh: '跨湖长桥',
    titleEn: 'Viaduct Over Frozen Blue Water',
    caption: '高架长桥横跨大片冰蓝水域，近景的枯苇与垂枝为硬朗线条增添了呼吸感。',
    tags: ['冰湖', '芦苇', '建筑'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0774',
    chapterId: 'ch3',
    titleZh: '钢铁仰角',
    titleEn: 'Steel Geometry Against Azure',
    caption: '近距离仰拍明黄与深绿涂装的游梁抽油机，工业桁架在纯蓝天幕下极具雕塑感。',
    tags: ['磕头机', '工业'],
    role: 'featured',
    span: 4,
  },
  {
    id: 'DSC_0776',
    chapterId: 'ch3',
    titleZh: '枯枝映冰塘',
    titleEn: 'Bare Branches & Marsh Rigs',
    caption: '稀疏垂枝框住冰塘对岸的两座抽油机，寒风将芦花吹向同一方向。',
    tags: ['冰湖', '磕头机'],
    role: 'standard',
    span: 4,
  },

  // Chapter 4: 9 photos
  {
    id: 'DSC_0780',
    chapterId: 'ch4',
    titleZh: '仰望高囱的旅人',
    titleEn: 'Traveler Beneath the Smokestack',
    caption: '厂区大门外，一位穿军绿大衣的旅人驻足仰望直插蓝天的高大红白烟囱。',
    tags: ['工业', '人文'],
    role: 'featured',
    span: 8,
  },
  {
    id: 'DSC_0782',
    chapterId: 'ch4',
    titleZh: '暮空高囱与残月',
    titleEn: 'Smokestack & Crescent Moon',
    caption: '下午两点的暮色提前降临，高耸烟囱左侧的深蓝天幕上悬着一弯极细的昼月。',
    tags: ['工业', '暮色'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0783',
    chapterId: 'ch4',
    titleZh: '斜阳拱窗',
    titleEn: 'Low Sun on Soviet Arches',
    caption: '金黄夕照斜抹过老式工业办公楼的连续拱形外立面，窗格与空调外机秩序井然。',
    tags: ['建筑', '工业', '光影'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0785',
    chapterId: 'ch4',
    titleZh: '夕照输油管桥',
    titleEn: 'Sunset Glow on Pipeline Bridge',
    caption: '跨过铁轨的黄色高架管桥背后，整片树梢被落日余晖染成温暖的橘粉。',
    tags: ['工业', '铁轨', '暮色'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0791',
    chapterId: 'ch4',
    titleZh: '冷却塔白烟',
    titleEn: 'Cooling Tower Steam at Dusk',
    caption: '公路尽头，巨大冷却塔正将滚滚白汽送入冷暖交织的黄昏天际。',
    tags: ['工业', '暮色'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0794',
    chapterId: 'ch4',
    titleZh: '冰湖余晖',
    titleEn: 'Last Amber Light Over Frozen Reeds',
    caption: '橘金落日沿着地平线缓缓沉落，冰面与风中的枯苇剪影共同承接最后的光芒。',
    tags: ['暮色', '芦苇', '冰湖'],
    role: 'featured',
    span: 8,
    isHeroCandidate: true,
  },
  {
    id: 'DSC_0795',
    chapterId: 'ch4',
    titleZh: '冰河落日',
    titleEn: 'Frozen River at Twilight',
    caption: '竖幅收拢冰河蜿蜒的走势，冷蓝冰面反射着天边逐渐褪去的暖橙霞光。',
    tags: ['暮色', '冰湖'],
    role: 'standard',
    span: 4,
  },
  {
    id: 'DSC_0797',
    chapterId: 'ch4',
    titleZh: '暮色堤道孤车',
    titleEn: 'Headlights on the Twilight Causeway',
    caption: '四点钟的荒原已近蓝夜，一辆白色越野车亮起尾灯与大灯驶过冰湖间的窄堤。',
    tags: ['暮色', '荒原', '人文'],
    role: 'standard',
    span: 6,
  },
  {
    id: 'DSC_0798',
    chapterId: 'ch4',
    titleZh: '寒夜将临',
    titleEn: 'Final Ember Over Blue Ice',
    caption: '天际仅剩一抹微弱余烬，整片冰湖彻底沉入深邃而静谧的北方冬夜。',
    tags: ['暮色', '芦苇', '冰湖'],
    role: 'standard',
    span: 6,
  },
];

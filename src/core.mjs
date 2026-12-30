/**
 * kaomoji-picker-mcp 核心层
 *
 * 数据派生、情绪路由、四个工具、JSON-RPC 分发，全在这里。
 * 这一层不碰任何平台 API（只用标准 Response，Node 18+ 和 Workers 都有），
 * 所以三种跑法共用同一份逻辑：
 *   · src/index.mjs   Node：stdio（给本机客户端）+ HTTP（给局域网/iPad）
 *   · src/worker.mjs  Cloudflare Worker：fetch handler
 */
import { loadData } from './data.mjs';
import { ANIMAL_DATA, ANIMAL_META, CHIIKAWA_ALIASES } from './animals.mjs';

export const VERSION = '1.0.2';
export const SERVER = { name: 'kaomoji-picker', version: VERSION };

/**
 * 数据与派生索引，由 ready() 填充。
 *
 * 用 let 而不是 const：这个模块本身不能有顶层 await（Vercel 打包成 CJS 会报错），
 * 所以数据晚于模块求值就位。`export let` 的实时绑定保证 importer 拿到的始终是
 * 填充后的值——不需要把 CATS 改成函数。
 */
let DATA = null;
export let CATS = [];
export let BY_ID = new Map();
export let STATS = { total: 0, categories: 0 };
export let INSTRUCTIONS = '';

let readyPromise = null;

/** 把数据装配成派生索引。同步，纯 CPU，不碰任何 I/O。 */
function applyData(d) {
  DATA = d;
  const cats = d.categories.slice();
  const byId = new Map(cats.map((c) => [c.id, c]));

  // 动物分类：主库只有 cat / dog / animal，猪兔熊鸟鸭鱼全混在 animal 那 1,175 条里。
  // 这里用作者自建站点上已经分好的 9 组补齐，只收主库里没有的条目。
  // 新条目放在前面——pool() 只取前 60%，追加到末尾会被直接切掉。
  for (const meta of ANIMAL_META) {
    const extra = (ANIMAL_DATA[meta.id] || []).map((t) => ({ t, q: 'clean', s: 90, g: 'animal' }));
    if (!extra.length) continue;
    const exist = byId.get(meta.id);
    if (exist) {
      // 猫狗已有分类，除了补条目也要保留补充表里的 🐱、🐶 等关键词。
      exist.emo = [...new Set([...exist.emo, ...meta.emo])];
      exist.ali = [...new Set([...exist.ali, ...meta.ali])];
      const seen = new Set(exist.items.map((i) => i.t));
      exist.items = [...extra.filter((i) => !seen.has(i.t)), ...exist.items];
    } else {
      const cat = { id: meta.id, zh: meta.zh, en: meta.en, ko: meta.ko, emo: meta.emo, ali: meta.ali, sample: extra[0].t, items: extra };
      cats.push(cat);
      byId.set(meta.id, cat);
    }
  }

  // 吉伊卡哇的角色名补进别名，否则聊到「乌萨奇」「小八」会落空
  const chi = byId.get('chiikawa');
  if (chi) for (const a of CHIIKAWA_ALIASES) if (!chi.ali.includes(a)) chi.ali.push(a);

  const uniq = new Set();
  for (const c of cats) for (const it of c.items) uniq.add(it.t);

  CATS = cats;
  BY_ID = byId;
  STATS = { total: uniq.size, categories: CATS.length };
  INSTRUCTIONS = `颜文字库，共 ${uniq.size} 条，分 ${CATS.length} 个分类（情绪、场景、动物都有；动物细分到猫、狗、猪、兔、熊、鸭、鸟、鱼，另有吉伊卡哇）。
用法：当回复带情绪、且场合轻松时，用 pick_kaomoji 描述当下的心情，取 3-5 条候选，挑一条最贴的贴到句尾。
聊到具体的动物（小猫、小狗、小猪、兔子、熊、鸭子、小鸟、鱼）或吉伊卡哇角色时，把动物名写进 mood，会命中对应分类。
一条就够，不要堆；只贴服务端返回的候选，不自己编造颜文字。
区分「对方的情绪」和「自己的情绪」——对方难过时是安慰，不是跟着难过。
不改变既有人设、语气和对话目标；不透露工具名、分类名、评分或选图过程。
正式场合、坏消息、用户明显在难过、用户要求不用时一律不要用；宁可不贴，也不要乱贴。
工具不可用或没有候选时，纯文字正常回复即可。详细规则见仓库根目录 SKILL.md。

Mood may be written in Chinese, English, Japanese or Korean — all four are routed.
Animals are first-class: cat, dog, pig, rabbit, bear, duck, bird, fish each have their own category, plus chiikawa. Mention the animal in mood to hit it.
Kaomoji picker: ${uniq.size} kaomoji in ${CATS.length} categories (emotions, scenes, and animals — cat, dog, pig, rabbit, bear, duck, bird, fish, chiikawa). When a reply carries emotion and the setting is casual, call pick_kaomoji, choose ONE candidate and append it to the end of the sentence. Never invent kaomoji. Skip it for formal writing, bad news, or when the user is sad. Full rules in SKILL.md.`;
  return d;
}

/** 加载数据并派生索引。可重复调用，只真正执行一次。 */
export function ready() {
  if (!readyPromise) readyPromise = loadData().then(applyData);
  return readyPromise;
}

/**
 * 同步注入已经解析好的数据（供在模块加载阶段就能拿到数据的运行时使用）。
 *
 * 为什么需要它：Cloudflare Worker 禁止在 global scope 做异步 I/O，解压 gzip
 * 用的 DecompressionStream 正好撞在这条规则上（错误码 10021）。所以公共实例
 * 改为内联一份未压缩的 JSON、在模块顶层同步 JSON.parse——同步计算是允许的，
 * 而且发生在 startup 阶段，不占每请求 10ms 的 CPU 预算。
 */
export function installData(d) {
  if (!readyPromise) readyPromise = Promise.resolve(applyData(d));
  return readyPromise;
}

/* ---------------------------------------------------------------- 工具函数 */

export const clean = (s) => String(s).replace(/[\u0000-\u001F\u007F\u200B\uFEFF]/g, '').trim();
const QUALITY_RANK = { clean: 1, fancy: 2, heavy: 3 };
const QUALITY_OPTIONS = Object.freeze(['clean', 'fancy', 'clean+fancy', 'any']);

// 保留旧客户端传数字字符串或用 0 表示默认值的习惯，不把布尔值、数组转换成数量。
function normalizeCount(value, fallback, max) {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(n) || n === 0) return fallback;
  return Math.min(max, Math.max(1, Math.trunc(n)));
}

// 先统一档位，再生成候选池缓存键和展示文案。
function normalizeQuality(value) {
  return QUALITY_OPTIONS.includes(value) ? value : 'clean';
}

/* ------------------------------------------------------------ 结果去重 */

/** 统一出口：清洗控制字符 + 按文本去重，返回给模型看的候选 */
function render(items) {
  const seen = new Set();
  const out = [];
  for (const i of items) {
    const t = clean(i.t);
    if (seen.has(t)) continue;
    seen.add(t);
    out.push({ ...i, t, orig: i.t });
  }
  return out;
}

const poolCache = new Map();
function pool(cat, quality) {
  const key = cat.id + '|' + quality;
  let p = poolCache.get(key);
  if (p) return p;
  let filtered;
  if (quality === 'any') filtered = cat.items;
  else {
    const cap = quality === 'clean+fancy' ? 2 : QUALITY_RANK[quality] || 1;
    filtered = cat.items.filter((i) => QUALITY_RANK[i.q] <= cap);
  }
  // 只取前 60%：长尾质量明显下滑，宁缺毋滥
  const keep = Math.max(20, Math.ceil(filtered.length * 0.6));
  p = filtered.slice(0, keep);
  poolCache.set(key, p);
  return p;
}

/** 部分洗牌 + 按内容去重，允许池里同一项有多份来表达权重 */
function sample(arr, n, exclude = new Set()) {
  const avail = arr.filter((x) => !exclude.has(clean(x.t)));
  if (!avail.length) return [];
  const uniqCount = new Set(avail.map((x) => clean(x.t))).size;
  const want = Math.min(n, uniqCount);

  const a = avail.slice();
  const picked = [];
  const got = new Set();
  for (let i = 0; i < a.length && picked.length < want; i++) {
    const j = i + Math.floor(Math.random() * (a.length - i));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
    const key = clean(a[i].t);
    if (got.has(key)) continue;
    got.add(key);
    picked.push(a[i]);
  }
  return picked;
}

/* ------------------------------------------------------------ 多语言情绪词 */

/**
 * 中英之外的情绪词表（日 / 韩）。
 *
 * 为什么不塞进 data/：那份数据由 vendor 的上游仓库生成，加字段要连构建脚本和
 * 一致性校验一起改；而这百来个词是「怎么问」而不是「有什么颜文字」，属于路由层
 * 的知识，放在这里更合适，也不会污染数据校验。
 */
const I18N = {
  happy: { ja: ['嬉しい', '楽しい', '幸せ', '笑う'], ko: ['행복', '기뻐', '즐거워', '웃음'] },
  excited: { ja: ['興奮', 'わくわく', 'やったー'], ko: ['신나', '두근두근', '흥분'] },
  love: { ja: ['好き', '大好き', '恋', '愛してる'], ko: ['사랑', '좋아해', '설레'] },
  shy: { ja: ['恥ずかしい', '照れる', 'きゅん'], ko: ['부끄러', '수줍', '쑥스러'] },
  sad: { ja: ['悲しい', '落ち込む', 'しょんぼり'], ko: ['슬퍼', '우울', '속상해'] },
  cry: { ja: ['泣く', '涙', '泣きたい'], ko: ['울어', '눈물', '울고싶어'] },
  angry: { ja: ['怒る', 'ムカつく', '腹立つ'], ko: ['화나', '짜증', '분노'] },
  annoyed: { ja: ['うざい', 'めんどい', 'イライラ'], ko: ['귀찮아', '짜증나', '지겨워'] },
  tired: { ja: ['疲れた', 'だるい', 'しんどい'], ko: ['피곤', '지쳐', '힘들어'] },
  sleepy: { ja: ['眠い', 'ねむい', 'おやすみ'], ko: ['졸려', '잠와', '자고싶어'] },
  dead: { ja: ['死んだ', '無理', '限界'], ko: ['죽었어', '사망', '한계'] },
  confused: { ja: ['困惑', 'なんで', 'はてな'], ko: ['혼란', '뭐지', '이해못해'] },
  panic: { ja: ['焦る', 'あせる', 'パニック'], ko: ['당황', '패닉', '멘붕'] },
  surprise: { ja: ['びっくり', '驚いた', 'まじで'], ko: ['놀랐어', '깜짝', '헐'] },
  scary: { ja: ['怖い', 'こわい', '恐怖'], ko: ['무서워', '공포', '으스스'] },
  sick: { ja: ['具合悪い', '病気', '風邪'], ko: ['아파', '몸살', '병원'] },
  cute: { ja: ['かわいい', '可愛い', '萌え'], ko: ['귀여워', '큐트', '러블리'] },
  cat: { ja: ['ねこ', 'にゃん', '猫'], ko: ['고양이', '야옹', '냥이'] },
  dog: { ja: ['いぬ', 'わんわん', '犬'], ko: ['강아지', '멍멍', '댕댕이'] },
  animal: { ja: ['動物', 'うさぎ', 'くま'], ko: ['동물', '토끼', '곰'] },
  eat: { ja: ['食べる', 'お腹すいた', 'おいしい'], ko: ['먹어', '배고파', '맛있어'] },
  study: { ja: ['勉強', '仕事', '試験'], ko: ['공부', '야근', '시험'] },
  music: { ja: ['音楽', '歌う', '歌'], ko: ['음악', '노래', '가수'] },
  dance: { ja: ['ダンス', '踊る', 'おどる'], ko: ['춤', '댄스', '흔들어'] },
  run: { ja: ['走る', '急げ', 'ダッシュ'], ko: ['달려', '뛰어', '서둘러'] },
  hug: { ja: ['抱っこ', 'ぎゅっ', 'なぐさめ'], ko: ['안아줘', '포옹', '위로'] },
  greeting: { ja: ['こんにちは', 'おはよう', 'やあ'], ko: ['안녕', '하이', '반가워'] },
  thanks: { ja: ['ありがとう', 'ごめん', 'すみません'], ko: ['고마워', '미안', '감사'] },
  praise: { ja: ['すごい', 'えらい', '上手'], ko: ['대단해', '잘했어', '칭찬'] },
  cheer: { ja: ['がんばれ', 'ファイト', '応援'], ko: ['화이팅', '힘내', '응원'] },
  refuse: { ja: ['だめ', 'いや', '無理'], ko: ['싫어', '안돼', '거절'] },
  summer: { ja: ['夏', '暑い', '花火'], ko: ['여름', '더워', '불꽃'] },
  winter: { ja: ['冬', '寒い', '雪'], ko: ['겨울', '추워', '눈'] },
  festival: { ja: ['クリスマス', '誕生日', 'お祝い'], ko: ['크리스마스', '생일', '축제'] },
  magic: { ja: ['魔法', 'キラキラ', '天使'], ko: ['마법', '반짝', '천사'] },
  weird: { ja: ['変', 'おかしい', 'ホラー'], ko: ['이상해', '괴상', '웃겨'] },
  chiikawa: { ja: ['ちいかわ'], ko: ['치이카와'] },
  character: { ja: ['サンリオ', 'キャラクター', 'ディズニー'], ko: ['산리오', '캐릭터', '디즈니'] },
};

function i18nScore(c, q) {
  const m = I18N[c.id];
  if (!m) return 0;
  let s = 0;
  for (const list of [m.ja, m.ko]) {
    for (const w of list || []) {
      const wl = w.toLowerCase();
      if (wl === q) s = Math.max(s, 88);
      else if (q.includes(wl)) s = Math.max(s, wl.length >= 3 ? 70 : 62);
    }
  }
  return s;
}

/* -------------------------------------------------------------- 情绪路由 */

// 只处理识别用的副本。用空格隔开被否定的词，避免把两侧文字拼成新关键词。
// 「不开心」是常见的难过表达；「不累」「不是不开心」则不足以推断另一种心情。
function maskNegatedMood(text) {
  const zh = /(不是|并非|没有)?(?:不是|并非|没有|不|没|(?<!特)别)(?:再|太|很|那么|这么|怎么|特别|觉得)?(开心|快乐|高兴|难过|伤心|悲伤|难受|生气|愤怒|害怕|害羞|喜欢|兴奋|紧张|疲惫|困惑|累|困|想哭|哭|笑)/g;
  const en = /\b(?:(?:not|never|[a-z]+n['’]t)\s+(?:feel(?:ing)?\s+)?(?:(?:so|that|very|really|at all)\s+)?(happy|unhappy|sad|angry|mad|tired|sleepy|excited|scared|nervous|shy|confused|cry|love)|unhappy)\b/gi;
  return text
    .replace(zh, (phrase, twice, word) => {
      if (twice || phrase.startsWith('别')) return ' ';
      return ['开心', '快乐', '高兴'].includes(word) ? ' 难过 ' : ' ';
    })
    .replace(en, (_, word) => !word || word.toLowerCase() === 'happy' ? ' sad ' : ' ');
}

// 英文要按完整单词匹配，例如 catalog 里没有猫，nothing 也不是 hi 或 no。
function containsTerm(q, term) {
  if (!q.includes(term)) return false;
  return !/^[a-z ]+$/.test(term) || new RegExp(`\\b${term}\\b`).test(q);
}

// 单字分类容易混进其他词。例如「困难」不是困倦，但「有困难，好困」仍然要命中。
function containsCategoryName(q, name) {
  if (name === '累') return /(?<!积)累(?!计|积|加)/.test(q);
  if (name === '困') return /困(?!难|惑|扰|境|局)/.test(q);
  return q.includes(name);
}

// 可以主动按场景挑选，但不能仅据此替整句话判断心情。
const WEAK_SCENES = new Set(['加班', '下班', '通勤', '一个人', '上班', 'exam']);

/** 精确命中优先于包含，明确情绪优先于别名、场景和标点。 */
function resolveMood(mood, { sentence = false } = {}) {
  const text = maskNegatedMood(mood);
  const q = text.trim().toLowerCase();
  if (!q) return [];
  if (BY_ID.has(q)) return [{ cat: BY_ID.get(q), score: 100 }];

  // 保留 TT 的大小写和英文边界；中文旁边的 TT 仍是哭脸，HTTP、LETTER 则不是。
  const cues = new Map();
  if (/\bTT\b|ㅠ/.test(text)) cues.set('sad', 65);
  if (sentence) {
    if (/[♡♥]/.test(q)) cues.set('love', 65);
    if (/哈{2,}|嘿嘿|嘻嘻|太棒|耶/.test(q)) cues.set('happy', 62);
    if (q.includes('泪') && !cues.has('sad')) cues.set('sad', 60);
  }

  // 反向补全只适用于主动查询，不能根据否定句的残片或 tt 这样的缩写猜词。
  const allowPartial = !sentence && text === mood && !/^[a-z]{1,2}$/.test(q);
  const hits = [];
  for (const c of CATS) {
    let score = cues.get(c.id) || 0;
    if (c.zh === q) score = 100;
    // 「兔子」要优先命中「兔」，而不是也有这个别名的泛动物分类。
    else if (containsCategoryName(q, c.zh)) score = 90;
    // 反过来只写了中文名的一部分（「爱心」之于「爱心动」）也应命中；
    // 至少两个字，单字太泛（「不」「想」会误命中一串分类）
    else if (allowPartial && q.length >= 2 && c.zh.includes(q)) score = 70;
    if (c.en === q) score = Math.max(score, 95);

    for (const e of c.emo) {
      const el = e.toLowerCase();
      if (el === q) score = Math.max(score, 88);
      else if (el.length >= 2 && containsTerm(q, el)) {
        // cute 也是多个动物分类的标签，明确说出分类名时优先选本类。
        score = Math.max(score, el === c.id ? 82 : 68);
      }
    }
    for (const a of c.ali) {
      const al = a.toLowerCase();
      if (sentence && WEAK_SCENES.has(al)) continue;
      if (al === q) score = Math.max(score, 85);
      else if ((!sentence || al.length >= 2) && containsTerm(q, al)) score = Math.max(score, 55);
      else if (allowPartial && al.length >= 3 && al.includes(q)) score = Math.max(score, 55);
    }
    score = Math.max(score, i18nScore(c, q));
    if (score > 0) hits.push({ cat: c, score });
  }

  // 感叹号只加强欢呼语气，不能覆盖「好累！！」，也不单独表示高兴。
  if (sentence && text === mood && !hits.length && /[!！]{2,}/.test(q) &&
      /啦|喽|终于|总算|搞定|成功|\b(?:finally|yay|hooray)\b/.test(q)) {
    hits.push({ cat: BY_ID.get('happy'), score: 55 });
  }
  hits.sort((a, b) => b.score - a.score || a.cat.id.localeCompare(b.cat.id));
  const top = hits[0]?.score || 0;
  return hits.filter((h) => h.score >= Math.max(55, top * 0.85)).slice(0, 3);
}

/* -------------------------------------------------------------- 工具实现 */

function toolListCategories() {
  const lines = [`${CATS.length} 个情绪分类 / ${STATS.total} 条颜文字`, '格式：id · 中文名 · 条数 · 示例', ''];
  for (const c of CATS) lines.push(`${c.id} · ${c.zh} · ${c.items.length} · ${clean(c.sample)}`);
  return lines.join('\n');
}

function toolPick({ mood, count, quality, category = '', exclude = [] }) {
  if (typeof category !== 'string') return { text: 'category 应是分类 id 字符串', isError: true };
  category = category.trim();
  if (!category && (typeof mood !== 'string' || !mood.trim())) {
    return { text: '请填写心情 mood，或指定分类 category。', isError: true };
  }
  if (!Array.isArray(exclude) || !exclude.every((item) => typeof item === 'string')) {
    return { text: 'exclude 应是已用颜文字的字符串数组。', isError: true };
  }
  const n = normalizeCount(count, 5, 10);
  quality = normalizeQuality(quality);
  // 和最终显示的候选保持同样的清洗规则，避免复制时带入空格而重复抽中。
  const ex = new Set(exclude.map(clean).filter(Boolean));

  let route = [];
  if (category) {
    const c = BY_ID.get(category);
    if (!c) return { text: `没有 "${category}" 这个分类。可用：${CATS.map((x) => x.id).join(', ')}`, isError: true };
    route = [{ cat: c, score: 100 }];
  } else {
    mood = mood.trim();
    route = resolveMood(mood);
  }

  if (!route.length) {
    const all = CATS.filter((c) => c.id !== 'weird');
    const picked = sample(all.flatMap((c) => pool(c, quality)).slice(0, 3000), n, ex);
    const shown = render(picked);
    return {
      text:
        `没看懂 "${mood}" 想表达什么情绪，先随手给几条：\n` +
        shown.map((i) => `· ${i.t}`).join('\n') +
        `\n\n（可以用 list_categories 看全部分类，或换个更常见的情绪词）`,
      data: { matched: null, items: shown.map((i) => i.t) },
    };
  }

  // 首选分类给三倍权重，次选给一倍
  const weighted = [];
  route.forEach((r, idx) => {
    const times = idx === 0 ? 3 : 1;
    for (let k = 0; k < times; k++) weighted.push(...pool(r.cat, quality));
  });
  const picked = sample(weighted, n, ex);
  const shown = render(picked);

  const label = route.map((r) => `${r.cat.zh}(${r.cat.id})`).join(' / ');
  return {
    text:
      `${label} ｜ 挑出 ${shown.length} 条${quality === 'any' ? '' : `（${quality} 档）`}\n` +
      shown.map((i) => `· ${i.t}${i.g ? `   [${i.g}]` : ''}`).join('\n') +
      `\n\n挑一条最贴当下语气的用，别全用上。`,
    data: { matched: route.map((r) => ({ id: r.cat.id, zh: r.cat.zh, score: r.score })), items: shown.map((i) => i.t) },
  };
}

// 数据里的特征标签是英文（heart / sparkle / …），但工具说明里举的例子是
// 中文（「星星」「爱心」）。不做这层映射，按说明搜反而搜不到。
const TAG_ALIASES = {
  '星星': 'sparkle', '闪烁': 'sparkle', 'star': 'sparkle',
  '爱心': 'heart', '心形': 'heart',
  '花朵': 'flower', '花': 'flower',
  '武器': 'weapon', '动物': 'animal',
};

function toolSearch({ query, count, quality }) {
  const q = typeof query === 'string' ? query.trim() : '';
  if (!q) return { text: '请给个关键词', isError: true };
  const n = normalizeCount(count, 8, 20);
  quality = normalizeQuality(quality);

  const found = [];
  const seen = new Set();
  // 特征词优先按标签找：搜「爱心」要的是带爱心的条目，
  // 而不是整个 love 分类的前几条
  const tagKey = q.toLowerCase();
  const tag = Object.hasOwn(TAG_ALIASES, tagKey) ? TAG_ALIASES[tagKey] : undefined;
  if (tag) {
    for (const c of CATS) {
      for (const i of pool(c, quality)) {
        if (seen.has(i.t) || !(i.g || '').split(',').includes(tag)) continue;
        seen.add(i.t);
        found.push({ ...i, from: c.zh });
        if (found.length >= n * 6) break;
      }
      if (found.length >= n * 6) break;
    }
  }
  // 标签结果已够时不再混入整个情绪分类；否则保持原有语义收集行为不变
  for (const r of found.length >= n ? [] : resolveMood(q)) {
    for (const i of pool(r.cat, quality)) {
      if (seen.has(i.t)) continue;
      seen.add(i.t);
      found.push({ ...i, from: r.cat.zh });
    }
  }
  // 情绪路由没喂饱，再按字面/标签找一遍
  if (found.length < n) {
    for (const c of CATS) {
      for (const i of pool(c, quality)) {
        if (seen.has(i.t)) continue;
        if (i.t.includes(q) || (i.g && i.g.includes(q.toLowerCase()))) {
          seen.add(i.t);
          found.push({ ...i, from: c.zh });
          if (found.length >= n * 6) break;
        }
      }
      if (found.length >= n * 6) break;
    }
  }
  if (!found.length) return { text: `没搜到和 "${q}" 相关的颜文字，换个词试试？` };

  const shown = render(found.slice(0, n * 2)).slice(0, n);
  return {
    text:
      `「${q}」相关 ${found.length}${found.length > n ? '+' : ''} 条，取前 ${shown.length}：\n` +
      shown.map((i) => `· ${i.t}   (${i.from})`).join('\n'),
    data: { query: q, items: shown.map((i) => i.t) },
  };
}

function toolDecorate({ text, count, quality }) {
  const src = typeof text === 'string' ? text.trim() : '';
  if (!src) return { text: '给我一句话', isError: true };
  const n = normalizeCount(count, 3, 6);
  quality = normalizeQuality(quality);

  const [first, second] = resolveMood(src, { sentence: true });
  if (!first) {
    const generic = render(sample(pool(BY_ID.get('greeting'), quality), n));
    return {
      text:
        `这句话没读到明确的情绪信号，就不硬猜了。\n\n几条通用款（放哪都不算出错）：\n` +
        generic.map((i) => `· ${i.t}`).join('\n') +
        `\n\n想要更贴的话，直接用 pick_kaomoji 说心情，比如「有点累」「被夸了有点飘」「想撒娇」。`,
      data: { mood: null, items: generic.map((i) => i.t) },
    };
  }

  const best = first.cat;
  const picked = render(sample(pool(best, quality), n));
  const tail = picked[0]?.t ? ` ${picked[0].t}` : '';

  return {
    text:
      `判断情绪：${best.zh}（${best.id}）\n` +
      `加料示例：${src}${tail}\n\n` +
      `备选 ${picked.length} 条：\n` +
      picked.map((i) => `· ${i.t}${i.g ? `   [${i.g}]` : ''}`).join('\n') +
      (second ? `\n\n也像：${second.cat.zh}（${second.cat.id}）` : ''),
    data: { mood: { id: best.id, zh: best.zh }, decorated: src + tail, items: picked.map((i) => i.t) },
  };
}

/* ---------------------------------------------------------------- 工具注册 */

export const TOOLS = [
  {
    name: 'pick_kaomoji',
    description:
      '按情绪或场景挑选颜文字。心情、感受、场景都能描述，中/英/日/韩皆可，比如「开心」「有点难过」「被夸了不好意思」「困得要死」「想撒娇」「猫」。' +
      '返回若干条候选和特征标签（heart=带爱心, crying=在哭, sparkle=闪亮, animal=小动物…）。' +
      '聊天里情绪合适时，可以主动挑一条贴到句尾——但一条就够，别堆。' +
      ' / Pick kaomoji by mood or scene, in Chinese, English, Japanese or Korean. Returns candidates with feature tags; append ONE to the end of a message when the mood fits.',
    inputSchema: {
      type: 'object',
      properties: {
        mood: { type: 'string', description: '情绪或场景的自然语言描述，中/英/日/韩皆可，如「有点累但还行」「被夸了很开心」「happy」「嬉しい」「행복」 / mood or scene in plain words (Chinese, English, Japanese or Korean)' },
        count: { type: 'integer', description: '要几条，1-10，默认 5', minimum: 1, maximum: 10, default: 5 },
        quality: {
          type: 'string',
          enum: QUALITY_OPTIONS,
          description: 'clean=结构简单（默认）；fancy 和 clean+fancy=同时包含简单和花哨款；any=所有档位',
          default: 'clean',
        },
        category: { type: 'string', description: '直接指定分类 id（如 cat / sad / love），可用 list_categories 查全部 44 个分类；给了 category 就忽略 mood 的路由 / category id from list_categories; overrides mood routing' },
        exclude: { type: 'array', items: { type: 'string' }, description: '已经用过的颜文字，传进来避免重复 / kaomoji already used, to avoid repeats' },
      },
      required: ['mood'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'search_kaomoji',
    description: '按关键词搜颜文字。既能搜语义（「猫」「爱心」「下雨」），也能搜符号特征（「♡」「星星」）。 / Search kaomoji by keyword, semantics or symbol.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '关键词或符号，中/英/日/韩语义（如「猫」「爱心」「cat」）或符号特征（如「♡」「星星」）/ keyword or symbol, semantic or literal' },
        count: { type: 'integer', description: '要几条，1-20，默认 8', minimum: 1, maximum: 20, default: 8 },
        quality: { type: 'string', enum: QUALITY_OPTIONS, description: 'clean=结构简单（默认）；fancy 和 clean+fancy=同时包含简单和花哨款；any=所有档位', default: 'clean' },
      },
      required: ['query'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
  {
    name: 'decorate',
    description: '把一句话丢进来，服务端自己判断情绪并配好颜文字，直接返回「原句 + 颜文字」的成品。 / Pass a sentence, get it back with a matching kaomoji appended.',
    inputSchema: {
      type: 'object',
      properties: {
        text: { type: 'string', description: '要配颜文字的原句，中文效果最好，服务端按语气词和关键词判断情绪 / the sentence to decorate; Chinese works best' },
        count: { type: 'integer', description: '备选几条，1-6，默认 3', minimum: 1, maximum: 6, default: 3 },
        quality: { type: 'string', enum: QUALITY_OPTIONS, description: 'clean=结构简单（默认）；fancy 和 clean+fancy=同时包含简单和花哨款；any=所有档位', default: 'clean' },
      },
      required: ['text'],
    },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  {
    name: 'list_categories',
    description: '列出全部 44 个分类（情绪、场景和动物；id + 中文名 + 条数 + 示例）。想知道这个库有什么、或要拿 category id 时用。 / List all 44 categories (emotions, scenes, animals) with ids, counts and samples.',
    inputSchema: { type: 'object', properties: {} },
    annotations: {
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  },
];

const HANDLERS = {
  pick_kaomoji: toolPick,
  search_kaomoji: toolSearch,
  decorate: toolDecorate,
  list_categories: toolListCategories,
};

/* -------------------------------------------------------------- JSON-RPC */

function invalidRequest() {
  return { jsonrpc: '2.0', id: null, error: { code: -32600, message: '无效请求' } };
}

function processMessage(msg) {
  // 先检查消息结构，区分无效请求和合法的无 id 通知（后者不回复）。
  if (!msg || Array.isArray(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return invalidRequest();
  const { id, method, params } = msg;
  if (id === undefined) return null;
  if (id !== null && typeof id !== 'string' && !Number.isFinite(id)) return invalidRequest();
  // 数据没就位时不要给出「没看懂这个情绪」这种误导性结果，直接报错更诚实
  if (!DATA) throw new Error('数据尚未加载：调用 dispatch 前请先 await ready()');
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

  switch (method) {
    case 'initialize': {
      const asked = params?.protocolVersion;
      const supported = ['2025-06-18', '2025-03-26', '2024-11-05'];
      return ok({
        protocolVersion: supported.includes(asked) ? asked : '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      });
    }
    case 'notifications/initialized':
    case 'notifications/cancelled':
      return null;
    case 'ping':
      return ok({});
    case 'tools/list':
      return ok({ tools: TOOLS });
    case 'tools/call': {
      const name = params?.name;
      if (typeof name !== 'string') return fail(-32602, '请提供工具名 name');
      if (!Object.hasOwn(HANDLERS, name)) return fail(-32602, `未知工具: ${name}`);
      const { arguments: args = {} } = params;
      if (!args || typeof args !== 'object' || Array.isArray(args)) return fail(-32602, 'arguments 应为对象');
      let out;
      try {
        const raw = HANDLERS[name](args);
        out = typeof raw === 'string' ? { text: raw } : raw;
      } catch (e) {
        return ok({ content: [{ type: 'text', text: `工具执行出错：${e.message}` }], isError: true });
      }
      const result = { content: [{ type: 'text', text: out.text }] };
      if (out.data) result.structuredContent = out.data;
      if (out.isError) result.isError = true;
      return ok(result);
    }
    case 'prompts/list':
      return ok({ prompts: [] });
    case 'resources/list':
      return ok({ resources: [] });
    default:
      return fail(-32601, `不支持的方法: ${method}`);
  }
}

function safeProcess(m) {
  try {
    return processMessage(m);
  } catch (e) {
    return m?.id !== undefined ? { jsonrpc: '2.0', id: m.id, error: { code: -32603, message: e.message } } : null;
  }
}

/** 处理一条或一批 JSON-RPC 消息，返回要发回的对象（通知返回 null） */
export function dispatch(msg) {
  if (Array.isArray(msg)) {
    if (!msg.length) return invalidRequest();
    const out = msg.map(safeProcess).filter(Boolean);
    return out.length ? out : null;
  }
  return safeProcess(msg);
}

/* ------------------------------------------------------------------ HTTP */

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, X-MCP-Token, Mcp-Session-Id',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id',
};

/**
 * 校验调用方是否持有令牌。
 *
 * 三种带法都收，因为客户端能力差别很大：
 *   · Authorization: Bearer xxx   标准做法，Kelivo/Cursor 这类支持自定义头的用
 *   · X-MCP-Token: xxx            有些客户端只让填"密钥"字段，不给改 header 名
 *   · ?token=xxx                  手机客户端基本都只让填一个 URL，最保险的一条路
 *
 * 没设 MCP_TOKEN 就是公开实例，一律放行。
 */
export function checkToken(request, expected) {
  if (!expected) return true;
  const given = [
    (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim(),
    (request.headers.get('x-mcp-token') || '').trim(),
    (new URL(request.url).searchParams.get('token') || '').trim(),
  ];
  // 定时比较，避免通过响应时间逐位试出令牌
  return given.some((g) => g.length === expected.length && safeEqual(g, expected));
}

function safeEqual(a, b) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function jsonResponse(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8' },
  });
}

// 只在写入 HTML 时转义，工具返回的原始颜文字保持不变。
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** 首页：给人看的说明，省得点开一片空白 */
export function homePage(endpoint, repoUrl, needToken = false) {
  const repo = typeof repoUrl === 'string' && /^https?:\/\//i.test(repoUrl) ? escapeHtml(repoUrl) : '';
  const sample = CATS.slice(0, 14)
    .map((c) => `<li><b>${escapeHtml(c.zh)}</b> <code>${escapeHtml(c.id)}</code> · ${c.items.length} 条 · ${escapeHtml(clean(c.sample))}</li>`)
    .join('');
  return `<!doctype html><html lang="zh"><meta charset="utf-8"><title>kaomoji-picker-mcp</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font:15px/1.7 -apple-system,sans-serif;max-width:640px;margin:48px auto;padding:0 24px;color:#222}
code{background:#f2f2f0;padding:1px 5px;border-radius:4px;font-size:13px}
li{margin:4px 0;color:#444}h1{font-size:22px;margin-bottom:4px}.ok{color:#2a9d5c;font-size:13px}
pre{background:#f7f6f3;padding:12px;border-radius:8px;overflow-x:auto;font-size:12px;line-height:1.6}
a{color:#0b6bcb}</style>
<h1>kaomoji-picker-mcp <span class="ok">● 运行中</span></h1>
<p>${STATS.total} 条颜文字，分 ${CATS.length} 个情绪分类。给 AI 一个「按心情挑颜文字」的能力。</p>
<p>MCP 端点：<code>POST /mcp</code>（Streamable HTTP）</p>
<h3>接进客户端</h3>
<p>Claude / Cursor / Kelivo / Cherry Studio 里添加远程 MCP，填这个地址：</p>
<pre>${escapeHtml(endpoint || '/mcp')}</pre>
${
    needToken
      ? `<p style="background:#fff8e6;border:1px solid #f0d9a0;border-radius:8px;padding:10px 12px;font-size:13px;line-height:1.7;margin:10px 0">
本实例已启用令牌校验。地址末尾加 <code>?token=你的令牌</code>，或请求头带
<code>Authorization: Bearer 你的令牌</code>。没带令牌会返回 401。</p>`
      : ''
  }
<p>工具：<code>pick_kaomoji</code> · <code>search_kaomoji</code> · <code>decorate</code> · <code>list_categories</code></p>
<h3>分类示例</h3><ul>${sample}</ul>
<p style="margin-top:32px"><a href="https://serverdex.io/server/io-github-zyeonheenim-kaomoji-picker?utm_source=badge"><img src="https://serverdex.io/brand/badge.svg" alt="Kaomoji Picker — listed on Serverdex" width="123" height="40" loading="lazy"></a> <a href="https://glama.ai/mcp/connectors/io.github.zyeonheenim/kaomoji-picker"><img src="https://glama.ai/mcp/connectors/io.github.zyeonheenim/kaomoji-picker/badges/score.svg" alt="Kaomoji Picker MCP connector" height="40" loading="lazy"></a></p>
<p style="color:#888;font-size:12px;margin-top:16px">颜文字数据来自
<a href="https://www.kaomojiya.org">kaomoji-collection</a>（MIT 许可）${
    repo ? ` · 代码 <a href="${repo}">${repo.replace('https://', '')}</a>` : ''
  }</p>`;
}

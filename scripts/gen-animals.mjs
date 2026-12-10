import fs from 'fs';

// 用法：node scripts/gen-animals.mjs <站点导出的 emoticon_data.json 路径>
// 站点数据不入库，需要时自己导出后传路径进来。
const SITE_PATH = process.argv[2] || 'emoticon_data.json';

if (!fs.existsSync(SITE_PATH)) {
  console.error(`找不到站点数据：${SITE_PATH}`);
  console.error('用法：node scripts/gen-animals.mjs <emoticon_data.json 路径>');
  process.exit(1);
}

const site = JSON.parse(fs.readFileSync(SITE_PATH, 'utf8'));
const mcp = JSON.parse(fs.readFileSync(new URL('../data/kaomoji.json', import.meta.url), 'utf8'));
const have = new Set();
for (const c of mcp.categories) for (const it of c.items) have.add(it.t);

const META = {
  bear:     { zh: '熊',   en: 'bear',   ko: '곰',    emo: ['bear', '🐻'],     ali: ['熊', '小熊', '熊熊', 'bear', 'くま', '곰', '곰돌이'] },
  rabbit:   { zh: '兔',   en: 'rabbit', ko: '토끼',  emo: ['rabbit', '🐰'],   ali: ['兔', '兔子', '小兔', '兔兔', 'rabbit', 'bunny', 'うさぎ', '토끼'] },
  pig:      { zh: '猪',   en: 'pig',    ko: '돼지',  emo: ['pig', '🐷'],      ali: ['猪', '小猪', '猪猪', 'pig', 'ぶた', '돼지'] },
  duck:     { zh: '鸭',   en: 'duck',   ko: '오리',  emo: ['duck', '🦆'],     ali: ['鸭', '鸭子', '小鸭', 'duck', 'あひる', '오리'] },
  bird:     { zh: '鸟',   en: 'bird',   ko: '새',    emo: ['bird', '🐦'],     ali: ['鸟', '小鸟', '雀', 'bird', 'とり', '새'] },
  fish:     { zh: '鱼',   en: 'fish',   ko: '물고기', emo: ['fish', '🐟'],     ali: ['鱼', '小鱼', '海洋生物', 'fish', 'さかな', '물고기'] },
  cat:      { zh: '猫',   en: 'cat',    ko: '고양이', emo: ['cat', '🐱'],      ali: [] },
  dog:      { zh: '狗',   en: 'dog',    ko: '강아지', emo: ['dog', '🐶'],      ali: [] },
  chiikawa: { zh: '吉伊卡哇', en: 'chiikawa', ko: '먼작귀', emo: ['chiikawa'], ali: [] },
};
const ORDER = ['bear', 'rabbit', 'pig', 'duck', 'bird', 'fish', 'cat', 'dog', 'chiikawa'];
const SITE_ID = { dog: 'puppy' };

const out = {};
for (const id of ORDER) {
  const g = site.find((x) => x.id === (SITE_ID[id] || id));
  if (!g) continue;
  const uniq = [...new Set(g.items.map(String))];
  const fresh = uniq.filter((t) => !have.has(t) && t.trim());
  if (fresh.length) out[id] = fresh;
}

const CHIIKAWA_ALIASES = ['小八', '哈契瓦雷', '哈奇瓦雷', '八字猫', '乌萨奇', 'うさぎ', '栗子馒头', '栗子饅頭', '小桃', 'モモンガ', 'ちいかわ'];

const lines = [];
lines.push('/**');
lines.push(' * 动物分类数据');
lines.push(' *');
lines.push(' * 由 scripts/gen-animals.mjs 生成，勿手改。');
lines.push(' * 来源：公开网络上的颜文字合集，经作者筛选、去重、分类整理。');
lines.push(' * 只收录主库 22,364 条里没有的条目，避免重复。');
lines.push(' * 来源说明与权利主张见 NOTICE 的「动物分类数据」一节。');
lines.push(' */');
lines.push('');
lines.push('export const ANIMAL_DATA = {');
for (const id of ORDER) {
  if (!out[id]) continue;
  const arr = out[id].map((t) => JSON.stringify(t)).join(', ');
  lines.push(`  ${id}: [${arr}],`);
}
lines.push('};');
lines.push('');
lines.push('/** 新建分类的元信息；cat / dog / chiikawa 已存在，只往里面补条目 */');
lines.push('export const ANIMAL_META = [');
for (const id of ORDER) {
  if (!out[id]) continue;
  const m = META[id];
  lines.push(`  { id: ${JSON.stringify(id)}, zh: ${JSON.stringify(m.zh)}, en: ${JSON.stringify(m.en)}, ko: ${JSON.stringify(m.ko)}, emo: ${JSON.stringify(m.emo)}, ali: ${JSON.stringify(m.ali)} },`);
}
lines.push('];');
lines.push('');
lines.push('export const CHIIKAWA_ALIASES = [' + CHIIKAWA_ALIASES.map((a) => JSON.stringify(a)).join(', ') + '];');
lines.push('');

fs.writeFileSync(new URL('../src/animals.mjs', import.meta.url), lines.join('\n'), 'utf8');
const counts = Object.entries(out).map(([k, v]) => k + ':' + v.length).join('  ');
console.log('已写入 src/animals.mjs');
console.log(counts);
console.log('总新增', Object.values(out).reduce((s, a) => s + a.length, 0));

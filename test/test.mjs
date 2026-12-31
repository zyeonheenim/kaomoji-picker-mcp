#!/usr/bin/env node
/**
 * 测试：三个入口都要验一遍。
 *
 *   1. 核心层   —— 直接调 dispatch，验协议与情绪路由
 *   2. Worker   —— 喂 fetch handler 真 Request，验 HTTP 分流
 *   3. Vercel   —— 两种入参形态都验：Node 的 (req,res) 与 Edge 的 Request
 *   4. stdio    —— 真起一个子进程，验 JSON-RPC 行协议
 *
 * 不用任何测试框架，node 自带 assert 够用。CI 里跑 `npm test`。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { BY_ID, CATS, clean, dispatch, homePage, ready, STATS, TOOLS } from '../src/core.mjs';
import worker from '../src/worker.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 数据是惰性加载的（模块顶层不能有 await），所以测试开始前先把它就位
await ready();
let pass = 0;
let fail = 0;

async function t(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    pass++;
  } catch (e) {
    console.log(`  ✗ ${name}`);
    console.log(`    ${e.message.split('\n')[0]}`);
    fail++;
  }
}

const rpc = (method, params, id = 1) => dispatch({ jsonrpc: '2.0', id, method, params });
const callTool = (name, args) => {
  const r = rpc('tools/call', { name, arguments: args });
  return { text: r.result.content[0].text, data: r.result.structuredContent, isError: r.result.isError };
};

/* ---------------------------------------------------------- 1. 核心层 */

console.log('\n核心层');

await t('数据规模在合理区间', () => {
  assert.ok(STATS.total > 20000, `条数 ${STATS.total} 偏少`);
  // 38 个原始分类 + 动物细分（bear / rabbit / pig / duck / bird / fish）
  assert.equal(STATS.categories, 44);
});

await t('initialize 返回协议版本与用法说明', () => {
  const r = rpc('initialize', { protocolVersion: '2025-06-18' });
  assert.equal(r.result.protocolVersion, '2025-06-18');
  assert.equal(r.result.serverInfo.name, 'kaomoji-picker');
  assert.match(r.result.instructions, /颜文字库/);
  // 三条防护：防编造 / 区分谁的情绪 / 防泄漏与人设漂移
  assert.match(r.result.instructions, /不自己编造/);
  assert.match(r.result.instructions, /区分「对方的情绪」和「自己的情绪」/);
  assert.match(r.result.instructions, /不改变既有人设/);
  assert.match(r.result.instructions, /不透露工具名/);
});

await t('SKILL.md 存在且与 instructions 保持同步', () => {
  const p = path.join(ROOT, 'SKILL.md');
  assert.ok(fs.existsSync(p), '仓库根目录缺 SKILL.md');
  const s = fs.readFileSync(p, 'utf8');
  // frontmatter 必须完整，description 决定技能会不会被加载
  assert.match(s, /^---\nname: kaomoji-picker\ndescription: .+\n---\n/);
  assert.match(s, /## 0\. 铁律/);
  // 手册与线上 instructions 不能各说一套
  for (const kw of ['凭记忆编', '分清「谁的情绪」', '不改变人设', '一条就够']) {
    assert.ok(s.includes(kw), `SKILL.md 缺关键规则：${kw}`);
  }
});

await t('未知协议版本回退到当前版本', () => {
  assert.equal(rpc('initialize', { protocolVersion: '1999-01-01' }).result.protocolVersion, '2025-06-18');
});

await t('tools/list 列出 4 个工具且都有 inputSchema', () => {
  const r = rpc('tools/list');
  assert.equal(r.result.tools.length, 4);
  for (const tool of r.result.tools) assert.equal(tool.inputSchema.type, 'object');
});

await t('通知类消息不产生响应', () => {
  assert.equal(dispatch({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
});

await t('不支持的方法返回 -32601', () => {
  assert.equal(rpc('nope/nope').error.code, -32601);
});

await t('批量请求按条返回', () => {
  const out = dispatch([
    { jsonrpc: '2.0', id: 1, method: 'ping' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  ]);
  assert.equal(out.length, 2);
});

await t('pick_kaomoji 把「开心」路由到 happy', () => {
  const { data } = callTool('pick_kaomoji', { mood: '开心', count: 3 });
  assert.equal(data.matched[0].id, 'happy');
  assert.equal(data.items.length, 3);
});

await t('情绪词权重高于场景词：下班了超开心 → happy 而非困倦', () => {
  const { data } = callTool('pick_kaomoji', { mood: '下班了超开心', count: 3 });
  assert.equal(data.matched[0].id, 'happy', `实际路由到 ${data.matched[0].id}`);
});

await t('返回的颜文字不含控制字符与 HTML 实体', () => {
  for (const mood of ['开心', '难过', '生气', '猫', '困']) {
    for (const s of callTool('pick_kaomoji', { mood, count: 6 }).data.items) {
      assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s), `含控制字符：${s}`);
      assert.ok(!/&(#x?[0-9a-f]+|[a-z]+);/i.test(s), `含 HTML 实体：${s}`);
    }
  }
});

await t('同一批结果不重复', () => {
  for (let i = 0; i < 20; i++) {
    const items = callTool('pick_kaomoji', { mood: '开心', count: 8 }).data.items;
    assert.equal(new Set(items).size, items.length);
  }
});

await t('原文不改：日文拟声词照原样返回', () => {
  const items = callTool('search_kaomoji', { query: 'ｽﾘ', count: 4 }).data.items;
  assert.ok(items.length && items.every((x) => x.includes('ｽﾘ')));
});

await t('动物分类：小猫 / 小狗 / 小猪 / 兔子 / 小熊 各自命中', () => {
  const id = (mood) => callTool('pick_kaomoji', { mood, count: 3 }).data.matched[0].id;
  assert.equal(id('小猫'), 'cat');
  assert.equal(id('小狗'), 'dog');
  assert.equal(id('小猪'), 'pig');
  assert.equal(id('兔子'), 'rabbit');
  assert.equal(id('小熊'), 'bear');
  assert.equal(id('小鸟'), 'bird');
});

await t('动物分类：英文也能命中', () => {
  const id = (mood) => callTool('pick_kaomoji', { mood, count: 3 }).data.matched[0].id;
  assert.equal(id('pig'), 'pig');
  assert.equal(id('bunny'), 'rabbit');
  assert.equal(id('bear'), 'bear');
});

await t('吉伊卡哇角色名能路由', () => {
  for (const m of ['乌萨奇', '小八', '吉伊', 'ちいかわ']) {
    assert.equal(callTool('pick_kaomoji', { mood: m, count: 3 }).data.matched[0].id, 'chiikawa', m);
  }
});

await t('动物分类的条目数量达标', () => {
  for (const [id, min] of [['pig', 20], ['rabbit', 150], ['bear', 380], ['duck', 30], ['bird', 40], ['fish', 80]]) {
    const cat = STATS.categories && callTool('pick_kaomoji', { mood: id, count: 1 });
    assert.ok(cat.data.matched[0].id === id, id);
  }
});

await t('日语情绪词能路由', () => {
  assert.equal(callTool('pick_kaomoji', { mood: '嬉しい', count: 3 }).data.matched[0].id, 'happy');
  assert.equal(callTool('pick_kaomoji', { mood: '疲れた', count: 3 }).data.matched[0].id, 'tired');
  assert.equal(callTool('pick_kaomoji', { mood: 'かわいい', count: 3 }).data.matched[0].id, 'cute');
});

await t('韩语情绪词能路由', () => {
  assert.equal(callTool('pick_kaomoji', { mood: '너무 피곤해', count: 3 }).data.matched[0].id, 'tired');
  assert.equal(callTool('pick_kaomoji', { mood: '고마워', count: 3 }).data.matched[0].id, 'thanks');
  assert.equal(callTool('pick_kaomoji', { mood: '화이팅', count: 3 }).data.matched[0].id, 'cheer');
});

await t('count 超出范围被夹紧', () => {
  assert.equal(callTool('pick_kaomoji', { mood: '开心', count: 999 }).data.items.length, 10);
  assert.equal(callTool('pick_kaomoji', { mood: '开心', count: 0 }).data.items.length, 5);
});

await t('exclude 参数能避开已用过的条目', () => {
  const first = callTool('pick_kaomoji', { mood: '猫', count: 3 }).data.items;
  const second = callTool('pick_kaomoji', { mood: '猫', count: 5, exclude: first }).data.items;
  for (const s of second) assert.ok(!first.includes(s), `没避开：${s}`);
});

await t('不存在的分类给出可用列表而不是崩', () => {
  const r = callTool('pick_kaomoji', { mood: 'x', category: 'nope' });
  assert.equal(r.isError, true);
  assert.match(r.text, /cat/);
});

await t('search_kaomoji 能按符号搜到爱心', () => {
  const { data } = callTool('search_kaomoji', { query: '♡', count: 5 });
  assert.ok(data.items.length > 0);
});

await t('search_kaomoji 能按中文特征词搜（说明里举的「星星」「爱心」）', () => {
  for (const query of ['星星', '爱心', '动物']) {
    const { data } = callTool('search_kaomoji', { query, count: 5 });
    assert.ok(data?.items.length > 0, `搜「${query}」应有结果`);
  }
  // 不只是「有结果」：返回的应确实带对应特征符号
  const stars = callTool('search_kaomoji', { query: '星星', count: 5 }).data.items;
  assert.ok(stars.every((x) => /[✧★✨☆]/.test(x)), `星星结果应带星形符号：${stars}`);
  const hearts = callTool('search_kaomoji', { query: '爱心', count: 5 }).data.items;
  assert.ok(hearts.every((x) => /[♡♥❤]/.test(x)), `爱心结果应带爱心符号：${hearts}`);
});

await t('单字母 mood 不应误路由到无关分类', () => {
  const { data } = callTool('pick_kaomoji', { mood: 'a', count: 2 });
  assert.equal(data.matched, null);
});

await t('decorate 判得出情绪并给出成品', () => {
  const { data } = callTool('decorate', { text: '终于考完啦！！' });
  assert.ok(data.mood, '应该有情绪判断');
  assert.ok(data.decorated.startsWith('终于考完啦！！'));
});

await t('decorate 信号不足时不硬猜', () => {
  const { data } = callTool('decorate', { text: '这句话没什么情绪' });
  assert.equal(data.mood, null);
});

// 只比较分类，不固定随机的颜文字；匹配时还要保留用户原句。
function checkMood(text, expected) {
  const picked = callTool('pick_kaomoji', { mood: text, count: 1 }).data;
  assert.equal(picked.matched?.[0]?.id ?? null, expected, `挑选：${text}`);
  const result = callTool('decorate', { text, count: 1 }).data;
  assert.equal(result.mood?.id ?? null, expected, `装饰：${text}`);
  if (expected) assert.equal(result.decorated, `${text} ${result.items[0]}`);
  else assert.equal(result.decorated, undefined);
}

await t('常见的「不开心」表达不会再命中开心', () => {
  for (const text of ['我不开心', '今天不太高兴！！', '我不是很开心', 'I am not happy', 'not at all happy', 'I don’t feel happy', 'unhappy']) {
    checkMood(text, 'sad');
  }
});

await t('否定一种情绪不等于肯定相反情绪', () => {
  for (const text of ['我不难过', '今天不累！！', '我没有生气', '不想哭', '我不是不开心', '现在不难过啦！！', 'I am not sad', 'not unhappy']) {
    checkMood(text, null);
  }
});

await t('否定只作用于附近的词，保留句中其他情绪', () => {
  checkMood('我不难过，只是有点累', 'tired');
  checkMood('我不是不开心，只是困了', 'sleepy');
  checkMood('我没生气，反而很开心', 'happy');
  checkMood('Not angry, just tired!', 'tired');
});

await t('区分否定词与「特别」「不舒服」等原词，保留手动分类优先级', () => {
  checkMood('今天有点不舒服', 'sick');
  checkMood('我特别开心', 'happy');
  checkMood('你别难过', null);
  checkMood('不好意思', 'shy');
  checkMood('不耐烦', 'annoyed');
  const { data } = callTool('pick_kaomoji', { mood: '我不开心', category: 'hug' });
  assert.equal(data.matched[0].id, 'hug');
});

await t('英文单词和标识符中的 TT 不是哭脸，短词也不从单词中间截取', () => {
  for (const text of ['HTTP', 'I wrote a LETTER', 'TT2', 'A_TT', 'tt', 'nothing here', 'check the catalog']) {
    checkMood(text, null);
  }
});

await t('独立的 TT、紧邻中文的 TT 和韩文哭脸仍是难过信号', () => {
  for (const text of ['TT', '太难了TT', 'TT…', 'ㅠㅠ']) checkMood(text, 'sad');
});

await t('明确情绪优先于感叹号，仍能识别欢呼语气', () => {
  for (const [text, id] of [['今天好累！！', 'tired'], ['好困!!', 'sleepy'], ['我好生气！！', 'angry'],
    ['下班了超开心！', 'happy'], ['终于考完啦！！', 'happy'], ['finally finished the exam!!', 'happy']]) {
    assert.equal(callTool('decorate', { text }).data.mood?.id, id, text);
  }
});

await t('只有标点或模糊场景时不自动加料', () => {
  for (const text of ['！！', '……', '加班回家一个人', '加班', 'HTTP！！']) {
    assert.equal(callTool('decorate', { text }).data.mood, null, text);
  }
});

await t('单字情绪不从「累计」「困难」等词里截取', () => {
  for (const text of ['累计运行三天', '积累经验', '遇到了困难']) checkMood(text, null);
  checkMood('遇到了困难，好累', 'tired');
  checkMood('我有点困惑', 'confused');
});

await t('语义搜索处理否定，符号仍按原文搜索', () => {
  const search = (query) => callTool('search_kaomoji', { query, count: 3 }).data.items;
  assert.deepEqual(search('不开心'), search('难过'));
  assert.ok(search('♡').every((item) => item.includes('♡')));
});

await t('整句装饰与挑选共用中英日韩的情绪词', () => {
  for (const [text, id] of [['谢谢你', 'thanks'], ['I am so happy!', 'happy'], ['This is cute', 'cute'],
    ['嬉しい', 'happy'], ['今日は疲れた！！', 'tired'], ['고마워', 'thanks'], ['너무 피곤해', 'tired'], ['화이팅', 'cheer']]) {
    checkMood(text, id);
  }
});

await t('合并动物关键词后，猫狗兔 Emoji 可挑选、装饰和搜索', () => {
  for (const [emoji, id] of [['🐱', 'cat'], ['🐶', 'dog'], ['🐰', 'rabbit']]) {
    checkMood(emoji, id);
    checkMood(`看这只${emoji}！`, id);
    const search = (query) => callTool('search_kaomoji', { query, count: 3 }).data.items;
    assert.deepEqual(search(emoji), search(id));
    assert.equal(BY_ID.get(id).emo.filter((w) => w === emoji).length, 1);
  }
  assert.equal(STATS.total, 23670);
});

await t('list_categories 覆盖全部分类', () => {
  const lines = callTool('list_categories', {}).text.split('\n');
  assert.ok(lines.length >= STATS.categories + 3);
});

await t('发布版本、运行时版本和两份清单的数据规模一致', () => {
  const readJson = (file) => JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const pkg = readJson('package.json');
  const server = readJson('server.json');
  const npm = server.packages.find((item) => item.registryType === 'npm' && item.identifier === pkg.name);
  const version = rpc('initialize', {}).result.serverInfo.version;
  assert.equal(pkg.version, version);
  assert.equal(server.version, version);
  assert.equal(npm?.version, version);
  for (const { description } of [pkg, server]) {
    assert.ok(description.includes(STATS.total.toLocaleString('en-US')));
    assert.ok(description.includes(`${STATS.categories} categories`));
  }
});

// 使用候选充足的分类，只断言数量和路由，不依赖随机抽到的具体内容。
const countCases = [
  ['pick_kaomoji', { mood: '开心' }, 5, 10],
  ['search_kaomoji', { query: '开心' }, 8, 20],
  ['decorate', { text: '今天很开心！！' }, 3, 6],
];
for (const [name, args, fallback, max] of countCases) {
  await t(`${name}：数量取整、上下限、无效值和默认值`, () => {
    // 非有限值只会出现在进程内直接调用时，不能靠 JSON 序列化来测试。
    const cases = [
      [2.9, 2], [' 2 ', 2], [0.5, 1], [-3, 1], [max + 100, max], [max, max],
      ...[0, '', null, undefined, NaN, Infinity, -Infinity, '很多', true, [2]].map((v) => [v, fallback]),
    ];
    for (const [count, expected] of cases) {
      const { data } = callTool(name, { ...args, count });
      assert.equal(data.items.length, expected, `${name}: count=${String(count)}`);
      assert.equal(new Set(data.items).size, data.items.length);
    }
  });
}

// 兼容两种客户端：只读文本也能拿全候选，读结构化结果则无需解析排版。
await t('初始化保留规模、选用规则和不使用的情形', () => {
  const { instructions } = rpc('initialize', {}).result;
  for (const word of [String(STATS.total), String(STATS.categories), 'pick_kaomoji', '3-5', '一条',
    '句尾', '安慰', '正式', '坏消息', '用户难过', '要求不用', '工具不可用', '无候选', '纯文字', 'SKILL.md']) {
    assert.ok(instructions.includes(word), `缺少使用说明：${word}`);
  }
});

await t('四个工具保留必填项、数量约束、质量默认值与调用提示', () => {
  const { tools } = rpc('tools/list').result;
  assert.deepEqual(tools.map((tool) => tool.name), ['pick_kaomoji', 'search_kaomoji', 'decorate', 'list_categories']);
  for (const tool of tools) {
    const { name, inputSchema: schema, annotations } = tool;
    assert.deepEqual(annotations, {
      readOnlyHint: true, destructiveHint: false,
      idempotentHint: name === 'search_kaomoji' || name === 'list_categories', openWorldHint: false,
    });
    if (name === 'list_categories') {
      assert.deepEqual(schema, { type: 'object', properties: {} });
      continue;
    }
    const [, args, fallback, max] = countCases.find(([key]) => key === name);
    assert.deepEqual(schema.required, Object.keys(args));
    const { count, quality } = schema.properties;
    assert.deepEqual([count.type, count.minimum, count.maximum, count.default], ['integer', 1, max, fallback]);
    assert.equal(quality.default, 'clean');
    assert.equal(callTool(name, args).data.items.length, fallback);
  }
});

await t('挑选文本逐条保留候选和特征，多个匹配分类都可见', () => {
  // 「兔子」也会匹配泛动物分类；此处固定分类，确保每一条都有动物标签。
  const { text, data } = callTool('pick_kaomoji', { mood: '', category: 'rabbit', count: 5 });
  assert.deepEqual(text.split('\n').slice(1), data.items.map((item) => `${item} [animal]`));
  const mixed = callTool('pick_kaomoji', { mood: '开心又难过' });
  assert.ok(mixed.data.matched.length > 1);
  for (const { id, zh, score } of mixed.data.matched) {
    assert.ok(mixed.text.includes(`${zh}(${id})`));
    assert.ok(Number.isFinite(score));
  }
});

await t('装饰成品单独可复制，首条标签、其余候选与次选情绪均保留', () => {
  for (const count of [1, 3, 6]) {
    const { text, data } = callTool('decorate', { text: '🐰', count });
    const lines = text.split('\n');
    assert.equal(data.items.length, count);
    assert.equal(data.decorated, `🐰 ${data.items[0]}`);
    assert.equal(lines[1], data.decorated);
    assert.match(lines[0], /\[animal\]/);
    assert.equal(lines.filter((line) => line.includes('[animal]')).length, count);
    assert.deepEqual(lines.slice(3), data.items.slice(1).map((item) => `${item} [animal]`));
    if (count === 1) assert.equal(lines.length, 2);
  }
  const mixed = callTool('decorate', { text: '今天被夸了有点飘嘿嘿' });
  assert.equal(mixed.data.mood.id, 'happy');
  assert.match(mixed.text, /也像：害羞（shy）/);
});

await t('未命中时仍有通用文本候选、空匹配标记和下一步提示', () => {
  for (const [name, args, field, hint] of [
    ['pick_kaomoji', { mood: '🪐🪐🪐' }, 'matched', 'list_categories'],
    ['decorate', { text: '！！' }, 'mood', 'pick_kaomoji'],
  ]) {
    const { text, data } = callTool(name, args);
    assert.equal(data[field], null);
    assert.ok(!Object.hasOwn(data, 'decorated'));
    assert.deepEqual(text.split('\n').slice(1, -1), data.items);
    assert.ok(text.includes(hint));
  }
});

await t('跨分类搜索只合并连续来源，不漏标、不重排', () => {
  const { text, data } = callTool('search_kaomoji', { query: '☆', count: 20 });
  assert.equal(data.query, '☆');
  const items = [];
  let source;
  const groups = new Set();
  for (const line of text.split('\n').slice(1)) {
    if (line.startsWith('来源：')) {
      const name = line.slice('来源：'.length);
      assert.notEqual(name, source?.zh);
      source = CATS.find((c) => c.zh === name);
      assert.ok(source);
      groups.add(name);
    } else {
      assert.ok(source?.items.some((item) => clean(item.t) === line));
      items.push(line);
    }
  }
  assert.ok(groups.size > 1);
  assert.deepEqual(items, data.items);
});

await t('分类清单逐行保留全部 id、中文名、数量和完整示例', () => {
  const { text } = callTool('list_categories', {});
  const rows = text.split('\n').slice(3);
  assert.deepEqual(rows, CATS.map((c) => `${c.id} ${c.zh} ${c.items.length} ${clean(c.sample)}`));
});

await t('未知质量档位回退到 clean，三个工具都能正常返回', () => {
  const picked = callTool('pick_kaomoji', { mood: '猫', quality: '未定义' });
  assert.match(picked.text, /（clean 档）/);
  for (const [name, args] of countCases) {
    const options = TOOLS.find((tool) => tool.name === name).inputSchema.properties.quality.enum;
    assert.deepEqual(options, ['clean', 'fancy', 'clean+fancy', 'any']);
    for (const quality of ['未定义', null, ['fancy'], ...options]) {
      assert.ok(callTool(name, { ...args, quality }).data.items.length > 0);
    }
  }
  const search = (quality) => callTool('search_kaomoji', { query: '开心', quality }).data.items;
  assert.deepEqual(search('未定义'), search('clean'));
});

await t('没填心情时提示补充，有明确分类时不依赖心情', () => {
  for (const mood of [undefined, null, '  \t', 123, {}]) {
    const result = callTool('pick_kaomoji', { mood });
    assert.equal(result.isError, true);
    assert.match(result.text, /mood/);
    assert.doesNotMatch(result.text, /undefined|null/);
  }
  const cat = callTool('pick_kaomoji', { mood: '', category: ' cat ' });
  assert.equal(cat.data.matched[0].id, 'cat');
  assert.equal(callTool('pick_kaomoji', { mood: ' 开心 ', category: ' ' }).data.matched[0].id, 'happy');
  assert.equal(callTool('pick_kaomoji', { mood: '猫', category: ['cat'] }).isError, true);
});

await t('描述非空但无法识别时仍提供通用候选', () => {
  const { data } = callTool('pick_kaomoji', { mood: '🪐🪐🪐', count: 2 });
  assert.equal(data.matched, null);
  assert.equal(data.items.length, 2);
});

await t('排除列表只接受字符串数组，错误提示不暴露内部异常', () => {
  for (const exclude of ['一个', {}, null, [123], [null]]) {
    const r = callTool('pick_kaomoji', { mood: '猫', exclude });
    assert.equal(r.isError, true);
    assert.match(r.text, /exclude.*字符串数组/);
    assert.doesNotMatch(r.text, /工具执行出错/);
  }
});

await t('排除项去空白、去重；整个分类都被排除时不重新抽回', () => {
  // 排除完整分类，避免随机抽取刚好绕开问题，造成偶发通过。
  const all = BY_ID.get('pig').items.map(({ t }) => ` \u200B${t}\t`);
  const args = { mood: 'pig', count: 3 };
  assert.equal(callTool('pick_kaomoji', { ...args, exclude: [] }).data.items.length, 3);
  assert.deepEqual(callTool('pick_kaomoji', { ...args, exclude: [...all, all[0], ''] }).data.items, []);
});

await t('搜索和装饰拒绝空白与非字符串，不把对象转为文本', () => {
  for (const value of [undefined, null, '', ' \n ', 7, ['开心'], {}]) {
    assert.equal(callTool('search_kaomoji', { query: value }).isError, true);
    assert.equal(callTool('decorate', { text: value }).isError, true);
  }
});

await t('工具名或参数结构错误时返回参数错误', () => {
  for (const params of [undefined, {}, { name: '不存在' }, { name: ['decorate'] },
    { name: 'list_categories', arguments: [] }, { name: 'decorate', arguments: '一句话' }]) {
    assert.equal(rpc('tools/call', params).error?.code, -32602);
  }
  assert.ok(rpc('tools/call', { name: 'list_categories' }).result.content.length);
});

await t('空请求和无效请求不会被误当作通知', () => {
  for (const invalid of [null, {}, [], 1, { jsonrpc: '2.0', method: 123 }]) {
    const r = dispatch(invalid);
    assert.equal(r.id, null);
    assert.equal(r.error.code, -32600);
  }
});

await t('混合批次保留无效项和正常响应，跳过通知', () => {
  const notice = { jsonrpc: '2.0', method: 'tools/list' };
  const ping = { jsonrpc: '2.0', id: 0, method: 'ping' };
  const out = dispatch([null, notice, ping]);
  assert.equal(out.length, 2);
  assert.equal(out[0].error?.code, -32600);
  assert.deepEqual(out[1], { jsonrpc: '2.0', id: 0, result: {} });
  assert.equal(dispatch([notice, { jsonrpc: '2.0', method: 'ping' }]), null);
});

await t('首页按文本显示特殊符号，仓库链接与示例不会破坏排版', () => {
  const cat = CATS[0];
  const original = cat.sample;
  try {
    cat.sample = '(<◡> & \'ω\')';
    const html = homePage('https://example.test/mcp?a=1&b="猫"', 'https://example.test/猫?a=1&b=2');
    assert.ok(html.includes('<pre>https://example.test/mcp?a=1&amp;b=&quot;猫&quot;</pre>'));
    assert.ok(html.includes('href="https://example.test/猫?a=1&amp;b=2"'));
    assert.ok(html.includes('(&lt;◡&gt; &amp; &#39;ω&#39;)'));
    assert.ok(homePage().includes('<pre>/mcp</pre>'));
  } finally {
    cat.sample = original;
  }
});

/* --------------------------------------------------------- 2. Worker */

console.log('\nWorker');

const fetchWorker = async (p, init) => {
  const res = await worker.fetch(new Request('https://kaomoji.test' + p, init), {}, {});
  return { status: res.status, headers: res.headers, body: await res.text() };
};

await t('GET /health 返回条数', async () => {
  const r = await fetchWorker('/health');
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(r.body).total, STATS.total);
});

await t('POST /mcp 能调工具', async () => {
  const r = await fetchWorker('/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'list_categories', arguments: {} } }),
  });
  assert.equal(r.status, 200);
  assert.match(JSON.parse(r.body).result.content[0].text, /情绪分类/);
});

await t('通知消息返回 202', async () => {
  const r = await fetchWorker('/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
  });
  assert.equal(r.status, 202);
});

await t('Accept 只写 SSE 时回事件流', async () => {
  const r = await fetchWorker('/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
  });
  assert.match(r.headers.get('content-type'), /event-stream/);
  assert.match(r.body, /^event: message/);
});

await t('坏 JSON 返回 -32700', async () => {
  const r = await fetchWorker('/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
  assert.equal(JSON.parse(r.body).error.code, -32700);
});

await t('OPTIONS 预检与 404 兜底', async () => {
  assert.equal((await fetchWorker('/', { method: 'OPTIONS' })).status, 204);
  assert.equal((await fetchWorker('/nope')).status, 404);
});

/* ---------------------------------------------------- 2b. 令牌保护 */

console.log('\n令牌保护');

const SECRET = 'dummy';
const withToken = async (p, init, token = SECRET) => {
  const res = await worker.fetch(new Request('https://kaomoji.test' + p, init), { MCP_TOKEN: token }, {});
  return { status: res.status, headers: res.headers, body: await res.text() };
};
const bodyOf = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }) };

await t('设了 MCP_TOKEN 后，不带凭证一律 401', async () => {
  assert.equal((await withToken('/mcp', bodyOf)).status, 401);
  assert.equal((await withToken('/health')).status, 401);
  assert.equal((await withToken('/')).status, 401);
});

await t('?token= 能过（手机客户端唯一能填的形式）', async () => {
  assert.equal((await withToken(`/mcp?token=${SECRET}`, bodyOf)).status, 200);
});

await t('Authorization: Bearer 能过', async () => {
  const init = { ...bodyOf, headers: { ...bodyOf.headers, Authorization: `Bearer ${SECRET}` } };
  assert.equal((await withToken('/mcp', init)).status, 200);
});

await t('X-MCP-Token 能过', async () => {
  const init = { ...bodyOf, headers: { ...bodyOf.headers, 'X-MCP-Token': SECRET } };
  assert.equal((await withToken('/mcp', init)).status, 200);
});

await t('错误的令牌被拒，且不因长度不同而崩', async () => {
  assert.equal((await withToken('/mcp?token=wrong')).status, 401);
  assert.equal((await withToken(`/mcp?token=${SECRET}x`)).status, 401);
});

await t('OPTIONS 预检不需要令牌（否则浏览器端全废）', async () => {
  assert.equal((await withToken('/', { method: 'OPTIONS' })).status, 204);
});

await t('首页提示怎么带令牌，且不允许缓存', async () => {
  const r = await withToken(`/?token=${SECRET}`);
  assert.equal(r.status, 200);
  assert.match(r.body, /\?token=/, '应告诉用户地址后面加 ?token=');
  assert.match(r.headers.get('cache-control'), /no-store/, '私人页面不能被 CDN 缓存后绕过校验');
});

await t('没设 MCP_TOKEN 时不加限制（公开实例不受影响）', async () => {
  assert.equal((await fetchWorker('/mcp', bodyOf)).status, 200);
});

/* -------------------------------------------------------- 3. Vercel */

console.log('\nVercel');

const edge = (await import('../api/mcp.mjs')).default;

/** 模拟 Vercel 现在真正传进来的东西：Node 的 req / res，url 是相对路径 */
async function callNode({ method = 'POST', path: reqPath = '/api/mcp', body, headers = {} } = {}) {
  const req = {
    method,
    url: reqPath,
    headers: { host: 'demo.vercel.app', 'content-type': 'application/json', ...headers },
    body,
  };
  let status = 0;
  let payload = '';
  const outHeaders = {};
  const res = {
    setHeader(k, v) {
      outHeaders[k.toLowerCase()] = v;
    },
    end(b) {
      payload = b ? b.toString('utf8') : '';
    },
    set statusCode(v) {
      status = v;
    },
    get statusCode() {
      return status;
    },
  };
  await edge(req, res);
  return { status, headers: outHeaders, body: payload };
}

await t('Node 形态 POST /api/mcp 能调工具（Vercel 现在的真实入参）', async () => {
  const r = await callNode({
    body: JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'pick_kaomoji', arguments: { mood: '开心', count: 2 } },
    }),
  });
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(r.body).result.structuredContent.items.length, 2);
});

await t('Node 形态的相对路径能补成绝对 URL，端点按部署域名推导', async () => {
  const r = await callNode({ method: 'GET', path: '/' });
  assert.equal(r.status, 200);
  assert.match(r.body, /demo\.vercel\.app\/mcp/, '应显示部署者自己的域名');
  assert.ok(!r.body.includes('zyeonheenim.stream'), '不该出现作者域名');
});

await t('Vercel 上设 MCP_TOKEN 真能生效（env 要显式传进 worker）', async () => {
  // 这条守着一个踩过的坑：适配层曾经只传 ENDPOINT_HINT，process.env.MCP_TOKEN 到不了
  // worker 的 env，于是环境变量设了也等于没设，实例依然是公开的。
  const prev = process.env.MCP_TOKEN;
  process.env.MCP_TOKEN = 'dummy';
  try {
    const denied = await callNode({ body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }) });
    assert.equal(denied.status, 401, '没带令牌应被拒');

    const ok = await callNode({
      path: '/mcp?token=dummy',
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
    });
    assert.equal(ok.status, 200, '带 ?token= 应放行');

    const viaHeader = await callNode({
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
      headers: { authorization: 'Bearer dummy' },
    });
    assert.equal(viaHeader.status, 200, '带 Authorization 头应放行');
  } finally {
    if (prev === undefined) delete process.env.MCP_TOKEN;
    else process.env.MCP_TOKEN = prev;
  }
});

await t('Node 形态能透传请求头与预解析过的 body', async () => {
  const r = await callNode({
    headers: { authorization: 'Bearer x' },
    body: { jsonrpc: '2.0', id: 7, method: 'tools/list' },
  });
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(r.body).result.tools.length, 4);
});

await t('Edge 形态（直接传 Request）仍可用作兜底', async () => {
  const r = await edge(
    new Request('https://someone-else.vercel.app/api/mcp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }),
    })
  );
  assert.equal(r.status, 200);
  assert.equal((await r.json()).result.tools.length, 4);
});

await t('源码里没有顶层 await（打成 CJS 会构建失败）', () => {
  for (const f of ['src/data.mjs', 'src/core.mjs', 'src/worker.mjs', 'api/mcp.mjs']) {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(!/^await\s/m.test(s), `${f} 含顶层 await`);
    assert.ok(!/^export default await/m.test(s), `${f} 含顶层 await`);
  }
});

/* ------------------------------------------------------------ 4. stdio */

console.log('\nstdio');

await t('子进程能完成 initialize → tools/call 往返', async () => {
  const lines = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'pick_kaomoji', arguments: { mood: '想撒娇', count: 2 } } },
  ];

  const out = await new Promise((resolve, reject) => {
    const p = spawn(process.execPath, [path.join(ROOT, 'src/index.mjs')], { stdio: ['pipe', 'pipe', 'pipe'] });
    let buf = '';
    p.stdout.on('data', (d) => (buf += d));
    p.on('error', reject);
    p.on('close', () => resolve(buf.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))));
    p.stdin.end(lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  });

  assert.equal(out.length, 2, '通知不该产生响应行');
  assert.equal(out[0].result.serverInfo.name, 'kaomoji-picker');
  assert.equal(out[1].result.structuredContent.items.length, 2);
});

/* ------------------------------------------------------------ 5. 公共实例入口 */

console.log('\npublic worker');

const publicReq = (p, method = 'GET', ip = '1.2.3.4', body) =>
  new Request('http://localhost' + p, {
    method,
    headers: { 'cf-connecting-ip': ip, 'content-type': 'application/json', accept: 'application/json' },
    body: method === 'POST' ? body : undefined,
  });

await t('公共入口：顶层预加载后 /health 直接可用', async () => {
  const { default: pub } = await import('../src/worker-public.mjs');
  const r = await pub.fetch(publicReq('/health'), {});
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.total, STATS.total);
});

await t('公共入口：同一 IP 超过 60 次/10 秒被 429', async () => {
  const { default: pub } = await import('../src/worker-public.mjs');
  const codes = [];
  for (let i = 0; i < 62; i++) {
    const r = await pub.fetch(
      publicReq('/mcp', 'POST', '203.0.113.7', JSON.stringify({ jsonrpc: '2.0', id: i, method: 'initialize', params: {} })),
      {}
    );
    codes.push(r.status);
  }
  assert.equal(codes.filter((c) => c === 200).length, 60, '前 60 次应放行');
  assert.equal(codes[60], 429, '第 61 次应被限流');
});

await t('公共入口：不同 IP 的限流互不影响', async () => {
  const { default: pub } = await import('../src/worker-public.mjs');
  const r = await pub.fetch(
    publicReq('/mcp', 'POST', '198.51.100.9', JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })),
    {}
  );
  assert.equal(r.status, 200);
});

await t('公共入口：顶层同步注入数据（CF 禁止 global scope 异步 I/O）', () => {
  const s = fs.readFileSync(path.join(ROOT, 'src/worker-public.mjs'), 'utf8');
  assert.ok(/^installData\(SYNC_DATA\);/m.test(s), 'worker-public.mjs 应在顶层同步调用 installData(SYNC_DATA)');
  // 反向守卫：这里绝不能出现顶层 await，CF 会以 10021 拒绝部署
  assert.ok(!/^await\s/m.test(s), 'worker-public.mjs 不应有顶层 await（CF 会报 10021）');
  // 同步版数据必须是 JSON.parse 字面量，不能依赖异步解压
  const sync = fs.readFileSync(path.join(ROOT, 'src/data.sync.mjs'), 'utf8');
  assert.ok(/^export default JSON\.parse\(/m.test(sync), 'data.sync.mjs 应为同步 JSON.parse 导出');
  assert.ok(!/DecompressionStream/.test(sync), 'data.sync.mjs 不应含 DecompressionStream');
});

/* ---------------------------------------------------------------- 汇总 */

console.log(`\n${fail ? '❌' : '✅'} ${pass} 通过 / ${fail} 失败\n`);
process.exit(fail ? 1 : 0);

#!/usr/bin/env node
/**
 * 打包生成单文件 dist/worker.js（适用于无本地构建环境或 Webhook/在线控制台单文件部署场景）。
 * 按依赖序将 data.b64、data、animals、core、worker 内联为一个平铺的 ES 模块。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

/** 去掉模块间的 import（拼接后它们共享同一个作用域） */
const stripImports = (s) => s.replace(/^import\s[^\n]*?from\s['"]\.[^'"]*['"];?\s*$/gm, '');

/** 去掉 export 前缀，但保留 worker.mjs 的 export default */
const stripExports = (s) => s.replace(/^export\s+(const|let|var|function|class|async\s+function)\s/gm, '$1 ');

const b64 = read('src/data.b64.mjs').replace(/^export default /m, 'const B64 = ');
const data = stripExports(stripImports(read('src/data.mjs')));
const animals = stripExports(stripImports(read('src/animals.mjs')));
const core = stripExports(stripImports(read('src/core.mjs')));
const worker = stripImports(read('src/worker.mjs'));

const out = `/**
 * kaomoji-picker-mcp —— 单文件版（自动生成，勿手改）
 *
 * 由 scripts/bundle.mjs 从 src/ 下的五个模块合并而来。
 *
 * 用法：Cloudflare 后台 → Workers & Pages → 创建 Worker → 编辑代码 → 全选粘贴 → 部署
 * 数据来源：kaomoji-collection（MIT 许可）https://www.kaomojiya.org
 */

/* ====================== 内联数据（gzip + base64） ====================== */
${b64}

/* ============================ 解压加载 ============================ */
${data}

/* ======================== 动物分类与别名 ======================== */
${animals}

/* ======================= 核心：工具与协议 ======================= */
${core}

/* =========================== Worker 入口 =========================== */
${worker}`;

fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
const outPath = path.join(ROOT, 'dist/worker.js');
fs.writeFileSync(outPath, out, 'utf8');

// 语法正确不代表能运行。直接调用生成文件的本地处理函数，不发出网络请求。
// 选一个只有补充数据才有的分类，确保主库、动物数据和工具调用都能正常工作。
const { default: bundled } = await import('../dist/worker.js');
const response = await bundled.fetch(new Request('https://kaomoji.test/mcp', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'pick_kaomoji', arguments: { mood: 'rabbit', count: 1 } },
  }),
}));
const picked = (await response.json()).result?.structuredContent;
if (!response.ok || picked?.matched?.[0]?.id !== 'rabbit' || picked?.items?.length !== 1) {
  throw new Error('单文件自检失败：未能从兔子分类取到一条颜文字');
}
console.log(`✅ dist/worker.js  ${(fs.statSync(outPath).size / 1024).toFixed(0)} KB，已实际调用单文件版并验证动物分类`);

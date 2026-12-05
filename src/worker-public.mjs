/**
 * 公共实例专用入口（Cloudflare Worker）
 *
 * 和 src/worker.mjs 的差别有三处：
 *   1. 数据在模块顶层同步注入（installData），请求阶段零解析开销。
 *      CF 禁止 global scope 做异步 I/O——最初写的「顶层 await ready()」会被
 *      直接拒绝（错误码 10021，DecompressionStream 算异步 I/O）。改用未压缩
 *      的 data.sync.mjs + 同步 JSON.parse 绕开：同步计算允许，且发生在
 *      startup 阶段，不计入每请求 10ms 的 CPU 预算。
 *   2. 内置 isolate 级 IP 限流（第三层防御）。第一层是 CF 的 Rate Limiting Rule
 *      （WAF 层拦截，不消耗 Worker 请求额度也不耗 CPU），第二层是 Bot Fight Mode；
 *      这层只兜单实例内的突发，不跨 isolate。
 *   3. 不设 MCP_TOKEN：公共实例要零 key 体验。
 *
 * 部署：wrangler deploy -c wrangler.public.toml
 */
import SYNC_DATA from './data.sync.mjs';
import { checkToken, dispatch, installData, homePage, jsonResponse, CORS, STATS, VERSION } from './core.mjs';

// === 顶层同步预加载：发生在 Worker startup，不占请求 CPU ===
installData(SYNC_DATA);

const REPO = 'https://github.com/zyeonheenim/kaomoji-picker-mcp';
const MCP_PATHS = new Set(['/mcp', '/', '/api/mcp']);

// === 第三层防御：isolate 级滑动窗口 ===
const WINDOW_MS = 10_000;
const MAX_HITS = 60; // 比 WAF 的 30 宽松，避免和 WAF 双重误伤
const MAX_KEYS = 5000; // Map 上限，防止内存膨胀
const hits = new Map(); // ip -> 时间戳数组

function overLimit(ip) {
  const now = Date.now();
  let arr = hits.get(ip);
  if (!arr) {
    arr = [];
    hits.set(ip, arr);
  }

  // 丢掉窗口外的旧记录
  let i = 0;
  while (i < arr.length && now - arr[i] > WINDOW_MS) i++;
  if (i) arr.splice(0, i);

  if (arr.length >= MAX_HITS) return true;
  arr.push(now);

  // 粗清理：Map 太大时扫一遍，踢掉过期的
  if (hits.size > MAX_KEYS) {
    for (const [k, v] of hits) {
      if (!v.length || now - v[v.length - 1] > WINDOW_MS) hits.delete(k);
      if (hits.size <= MAX_KEYS * 0.8) break;
    }
  }
  return false;
}

function clientIp(request) {
  return (
    request.headers.get('cf-connecting-ip') ||
    (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown'
  );
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    // 只卡 MCP 调用；首页和 /health 几乎不耗 CPU，卡它们只会伤正常访问
    if (MCP_PATHS.has(url.pathname) && request.method === 'POST' && overLimit(clientIp(request))) {
      return jsonResponse(
        { error: '请求太频繁', hint: '公共实例每 10 秒最多 60 次，稍后再试；长期使用建议 fork 自建' },
        429
      );
    }

    // 可选令牌：公共实例默认不设；fork 的人想加也能加
    if (!checkToken(request, env.MCP_TOKEN)) {
      return jsonResponse(
        { error: '未授权', hint: '在地址末尾加 ?token=你的令牌，或用 Authorization: Bearer 你的令牌' },
        401
      );
    }

    if (url.pathname === '/health') {
      return jsonResponse({ ok: true, ...STATS, version: VERSION });
    }

    // 首页：端点地址按实际部署位置推导，别人部署后不会显示成作者的域名
    if (MCP_PATHS.has(url.pathname) && request.method === 'GET') {
      const endpoint = env.ENDPOINT_HINT || `${url.origin}/mcp`;
      return new Response(homePage(endpoint, REPO, Boolean(env.MCP_TOKEN)), {
        headers: {
          ...CORS,
          'Content-Type': 'text/html; charset=utf-8',
          // 开了令牌就是私人页面，别让 CDN 缓存后绕过校验发给别人
          'Cache-Control': env.MCP_TOKEN ? 'private, no-store' : 'public, max-age=3600',
        },
      });
    }

    // 规范路径是 POST /mcp；根路径也接受，省得客户端少打一段就报错
    if (MCP_PATHS.has(url.pathname) && request.method === 'POST') {
      let raw;
      try {
        raw = await request.text();
      } catch {
        return jsonResponse({ error: '读不到请求体' }, 400);
      }
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return jsonResponse({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
      }
      const out = dispatch(msg);
      if (!out) return new Response(null, { status: 202, headers: CORS });

      // 有些客户端只吃 SSE 响应，按 Accept 分流
      const accept = request.headers.get('accept') || '';
      const wantsSse = accept.includes('text/event-stream') && !accept.includes('application/json');
      if (wantsSse) {
        const body = `event: message\ndata: ${JSON.stringify(out)}\n\n`;
        return new Response(body, {
          headers: { ...CORS, 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' },
        });
      }
      return jsonResponse(out);
    }

    return jsonResponse({ error: '没有这个路径', hint: 'POST /mcp 调用工具，GET / 看说明' }, 404);
  },
};

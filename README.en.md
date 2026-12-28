# kaomoji-picker-mcp

[中文](README.md) · **English**

<p align="center">
  <img src="assets/hero.png" width="820" alt="kaomoji-picker-mcp — pick a kaomoji by mood. 23,670 kaomoji · 44 categories · zero dependencies">
</p>

> 💡 Featured since 2026.12.07 in [Awesome AI Companion](https://github.com/DasterProkio/awesome-ai-companion) · [人机恋开源项目大全 (zh-CN)](https://github.com/DasterProkio/awesome-ai-companion/blob/main/README.zh-CN.md) <a href="https://github.com/DasterProkio/awesome-ai-companion"><img src="https://raw.githubusercontent.com/DasterProkio/awesome-ai-companion/main/assets/featured-in-awesome-ai-companion.png" alt="Featured in Awesome AI Companion" height="20"></a>

[![Kaomoji Picker MCP server](https://glama.ai/mcp/servers/zyeonheenim/kaomoji-picker-mcp/badges/score.svg)](https://glama.ai/mcp/servers/zyeonheenim/kaomoji-picker-mcp)
[![CI](https://github.com/zyeonheenim/kaomoji-picker-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/zyeonheenim/kaomoji-picker-mcp/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![stars](https://img.shields.io/github/stars/zyeonheenim/kaomoji-picker-mcp?style=flat-square&logo=github&color=ffd700)](https://github.com/zyeonheenim/kaomoji-picker-mcp/stargazers)

**Give your AI a sense of mood, not a pile of emoticons. 23,670 kaomoji in 44 categories, zero dependencies.**

Your model already understands feelings. What it lacks is a drawer to pull from — something that reads "my boss just praised me and I'm trying not to look smug" and returns three kaomoji that actually fit.

Stuffing 24k emoticons into context is not an option. So it works the other way round: **the AI describes the mood, the server answers with 3-5 candidates**, the AI appends one.

**Start here:** [Fork this repository](https://github.com/zyeonheenim/kaomoji-picker-mcp/fork) first, then [run it on desktop or deploy your copy for mobile](#quick-start). To try a local change, run `npm test` in the project root, then follow [Development](#development).

## What it looks like

```
"happy"          → happy
                   (_´ω｀_)    (˙˘˙*)    ( ˘ᵕ˘ )    (*ˊᗜˋ*)

"tired"          → tired
                   (；´д｀)    (´･ω･`)    _(:3 」∠)_

"嬉しい"          → happy
                   (｡>艸<｡)♡    ( ⌒‿⌒)✧

"너무 피곤해"      → tired
                   (´-ω-`)    _(┐「ε:)_

"cat"            → cat
                   ฅ(＾・ω・＾ฅ)    ꒰( ∗•ω•∗ )꒱    (≡･ᴥ･≡)
```

## Talk about an animal, get that animal

Animals aren't lumped into one "other" bucket — each has its own category:

| You say | Category | Entries |
|---|---|---|
| cat / 小猫 / 猫咪 | cat | 661 |
| dog / puppy / 小狗 | dog | 509 |
| bear / 小熊 | bear | 388 |
| rabbit / bunny / 兔子 | rabbit | 147 |
| pig / 小猪 | pig | 19 |
| duck / 鸭子 | duck | 33 |
| bird / 小鸟 | bird | 38 |
| fish / 鱼 | fish | 88 |
| chiikawa / 乌萨奇 / ちいかわ | chiikawa | 159 |

```
"pig"      → pig        (•̀🐽ᵔ●)ง      ˵ ͠° (oo) °͠ ˵
"bear"     → bear       ʕ︲ᴥ︲ʔ         ʚʕᴖ ̫ᴖʔɞ
"chiikawa" → chiikawa   ( ՞˶ᵕ˶՞ )
```

> The animal data is compiled from public kaomoji collections online. Kaomoji are internet folk culture and no copyright is claimed — see [NOTICE](NOTICE).
>
> The main data has 22,364 entries in 38 categories. Another 1,306 entries add six categories (bear, rabbit, pig, duck, bird, fish) and expand cat, dog and chiikawa, for **23,670 entries in 44 categories**.

Or hand it a whole sentence and let it judge:

```
decorate("finally finished the exam!!")
→ mood: happy
  decorated: finally finished the exam!! (๑˃ᴗ˂)ﻭ
  also like: excited
```

## Ask in any language

`mood: "happy"`, `"开心"`, `"嬉しい"`, `"행복"` all route to the same category. Japanese and Korean each have 100+ hand-written mood words — not machine translation behind the scenes.

Kaomoji come back verbatim. `(´-ω-`)シンドイ…` stays `(´-ω-`)シンドイ…` — the symbols are the international part, and rewriting them only makes them read wrong.

## Quick start

| Your setup | Use | Cost |
|---|---|---|
| Desktop client (Claude Desktop, Cursor, Cherry Studio) | **① npx**, runs locally over stdio | none |
| Phone / tablet (Kelivo, RikkaHub) | **② deploy your own**, get an HTTPS URL | one click |
| You have a server | **③ Docker or source** | your machine |

### ① stdio — nothing to deploy

[![npm version](https://img.shields.io/npm/v/kaomoji-picker-mcp.svg?style=flat-square&color=cb3837)](https://www.npmjs.com/package/kaomoji-picker-mcp)

```bash
npx -y kaomoji-picker-mcp
```

This starts the published npm package and waits for a client over stdio. To run the code from your own fork instead, clone it and use `node src/index.mjs` in the project root.

`claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "kaomoji": {
      "command": "npx",
      "args": ["-y", "kaomoji-picker-mcp"]
    }
  }
}
```

Claude Code:

```bash
claude mcp add kaomoji -- npx -y kaomoji-picker-mcp
```

No server, no account, no token. The only catch: a phone client cannot start a process on your laptop, so mobile needs the remote path below.

### ② Remote — deploy your own instance

Mobile clients only speak HTTP. Fork this repo first on GitHub, then deploy **your** copy so the instance runs independently under your own account:

- Vercel: `https://vercel.com/new/clone?repository-url=https://github.com/zyeonheenim/kaomoji-picker-mcp` (this clones the repo into your account for you), or import your own fork via *Add New → Project*.
- Render: `https://render.com/deploy?repo=https://github.com/zyeonheenim/kaomoji-picker-mcp`

You end up with `https://<your-project>.vercel.app/mcp` or `https://<your-service>.onrender.com/mcp`. Then add a remote MCP server in your client:

| Field | Value |
|---|---|
| Transport | **Streamable HTTP** (not STDIO, not SSE) |
| URL | the `/mcp` endpoint; with a token: `.../mcp?token=<yours>` |
| Auth | leave empty unless you set `MCP_TOKEN` |

**No domain needed.** The free subdomain is fine.

> **Just want to try it?** There is a free public instance, paid for by the author, rate limited, and it may go offline at any time: `https://kaomoji.zyeonheenim.stream/mcp`. It is a demo, not a service — for daily use, self-host or use `npx`.

#### Lock it down with a token

The subdomain is guessable, so an open instance is someone else's free CPU. Four steps:

```bash
openssl rand -hex 16        # 1. generate a secret
```

2. Add an environment variable named exactly `MCP_TOKEN` (Vercel → Settings → Environment Variables, all three environments; Render → Environment; Docker → `-e MCP_TOKEN=...`; Cloudflare → `wrangler secret put MCP_TOKEN`). On Vercel you must **redeploy** afterwards — variables are baked at build time.

3. Pass it from the client, any of three ways:

| Method | Value | Good for |
|---|---|---|
| In the URL | `.../mcp?token=<yours>` | mobile clients that only accept one URL |
| Standard header | `Authorization: Bearer <yours>` | anything that can set headers |
| Short header | `X-MCP-Token: <yours>` | clients with a single "API key" box |

4. Verify:

```bash
curl -o /dev/null -w "%{http_code}\n" https://<your-project>.vercel.app/health
# expect 401 — a 200 means the token did not take effect
```

### ③ Your own machine

```bash
docker build -t kaomoji-picker-mcp .
docker run -p 8080:8080 kaomoji-picker-mcp
# → http://127.0.0.1:8080/mcp
```

Or without Docker:

```bash
git clone https://github.com/zyeonheenim/kaomoji-picker-mcp.git
cd kaomoji-picker-mcp
node src/index.mjs                 # stdio
node src/index.mjs --http          # HTTP on 0.0.0.0:8790
node src/index.mjs --http --port 9000 --host 127.0.0.1
```

HTTP mode speaks both `POST /mcp` (Streamable HTTP) and `GET /sse` (legacy SSE). If your phone and laptop are not on the same network, a [Tailscale](https://tailscale.com) 100.x address works without exposing anything.

## Tools

| Tool | What it does |
|---|---|
| `pick_kaomoji` | The core one. Describe a mood, get candidates. Supports category, count, `exclude` |
| `decorate` | Hand it a sentence, get it back with a matching kaomoji appended |
| `search_kaomoji` | Keyword or symbol search (`"cat"`, `"♡"`, `"star"`) |
| `list_categories` | All 44 categories with counts and a sample |

```
pick_kaomoji(mood: "proud but pretending not to be", count: 3)
pick_kaomoji(mood: "", category: "cat", quality: "any")
pick_kaomoji(mood: "happy", exclude: ["(^m^)"])     // avoid what you already used
pick_kaomoji(mood: "开心", exclude: ["(^m^)"])       // skip what the last turn used
decorate(text: "finally finished the exam!!")
search_kaomoji(query: "♡")
```

### Input behavior

| Tool | Default count | Range | Input |
|---|---:|---:|---|
| `pick_kaomoji` | 5 | 1–10 | Describe a `mood`, or pass `mood: ""` with a specific `category` |
| `search_kaomoji` | 8 | 1–20 | A keyword or symbol in `query` |
| `decorate` | 3 | 1–6 | A sentence in `text` |

- Send an integer for `count`. The server also accepts numeric strings, truncates fractions, then clamps to the range above. Missing, zero or invalid values use the default. It never repeats items to reach the requested count.
- Without a category, a blank mood returns a prompt to fill it in. An unrecognized nonblank mood returns general candidates with `matched: null`. `query` and `text` must be nonblank strings.
- `exclude` must be an array of strings. The server trims, cleans and deduplicates them. Excluding the entire pool returns an empty array.
- `quality` accepts `clean`, `fancy`, `clean+fancy` or `any`. Unknown or omitted values use `clean`. Clients may reject inputs that do not match the schema before sending them.

## Choosing a quality tier

A big chunk of any 22k kaomoji collection depends on exotic fonts — hieroglyphs, rare combining marks. Send those to WeChat or iMessage and you get a row of empty boxes. The table covers the 22,364 main entries. The 1,306 additional animal entries are tagged `clean` and are not counted here:

| Tier | Meaning | Count |
|---|---|---|
| `clean` | simple structure, less font-dependent (default) | 14,185 |
| `fancy` | fancier, font-dependent | 3,670 |
| `heavy` | long or combining-heavy, likely to break | 4,509 |

The default is `clean` only. Both `fancy` and `clean+fancy` include the first two tiers; `any` includes all three. Each category keeps the top 60% of eligible items, retaining at least 20 if available.

## `SKILL.md` — the manual written for the model

The repo root has **[`SKILL.md`](./SKILL.md)**, which is not an introduction for humans but an instruction sheet for the AI: when to attach a kaomoji, when absolutely not to, and what to do when the tool is unavailable.

`initialize` returns a short `instructions` summary on every connection; `SKILL.md` is the long version, loadable by clients that support Agent Skills:

```bash
mkdir -p ~/.claude/skills/kaomoji-picker
cp SKILL.md ~/.claude/skills/kaomoji-picker/SKILL.md
```

Claude Code only reads the whole file when it decides a message carries emotion, so it costs no tokens the rest of the time. You can also paste it into any client's system prompt.

Tests keep the two in sync: change `instructions` and forget `SKILL.md`, and `npm test` goes red.

> The hardest rule in there: *only use the candidates the server returned, never invent one.* The library has 23,670 entries; anything the model makes up from memory is probably not in it, and may well render as a box on a phone. Ground truth lives on the server, expression belongs to the model.

## Platform matrix

Same `core.mjs`, four shells. Switching platform means rewriting the entry point, not the logic.

| Platform | Entry | Transport | Notes |
|---|---|---|---|
| Vercel | `api/mcp.mjs` (Node function) | Streamable HTTP | stateless; `/mcp` rewritten to `/api/mcp` by `vercel.json`; Hobby terms are personal, non-commercial |
| Render / Railway / Zeabur / VPS | `Dockerfile` | HTTP + legacy SSE | real process, long connections; Render free tier sleeps |
| Cloudflare Workers | `src/worker.mjs` | Streamable HTTP | 100k requests/day free; `wrangler.toml` included |
| Local | `src/index.mjs` | stdio / HTTP / SSE | all three |

`npm run build` also emits `dist/worker.js` — a self-contained single file you can paste into the Cloudflare dashboard editor if you would rather not install wrangler.

## Development

```bash
npm run check   # verify both committed data files before rebuilding
npm test        # check tool inputs, messages, HTML, Worker, Vercel, stdio and the public entry point
npm run build   # regenerate the data and exercise the bundled Worker with a rabbit request
```

These checks run locally on Node.js 18+ without dependencies or a live deployment. The data check compares decompressed content and supports both single-string and chunked data files.

`src/` layers:

| File | Responsibility |
|---|---|
| `core.mjs` | data derivation, mood routing, the four tools, JSON-RPC dispatch. **Platform agnostic**, Web standard APIs only |
| `data.mjs` | decompresses the inline data (`DecompressionStream`, works in Node and edge runtimes) |
| `animals.mjs` | additional animal data, categories and aliases, also included in the single-file build |
| `worker.mjs` | fetch handler shell for CF Workers and Vercel |
| `worker-public.mjs` | public-instance shell: synchronous data injection at module scope + per-isolate IP rate limit |
| `index.mjs` | Node shell: stdio + HTTP (with legacy SSE) |
| `api/mcp.mjs` | Vercel adapter: Node `(req, res)` → standard `Request`, `Response` → back |

The platform-agnostic layer is the point: `core.mjs` imports nothing from `node:`, so the same file runs on Workers, Vercel, Deno and Node. Adding a platform is a few dozen lines of shell.

`src/data.b64.mjs` is a build artefact that is **committed**, so a fresh clone runs without building. CI verifies it matches `vendor/`; hand edits are rejected.

`src/data.sync.mjs` is the uncompressed twin used by the public instance: Cloudflare forbids async I/O at module scope, so `DecompressionStream` is out and a synchronous `JSON.parse` literal is in. It is **not published to npm** (excluded via `package.json#files`), it only affects repo size.

## 🌸 More kaomoji projects by the author

| Project | What it is |
|---|---|
| [**kawaiiii Kaomoji**](https://kawaiiiikaomoji.pages.dev) | 人类也用多样化的颜文字和小机交流感情吧！ |

## License

Code is MIT. The main kaomoji data comes from [kaomoji-collection](https://www.kaomojiya.org) (MIT, 41,596 entries / 535 categories), mapped into 38 Chinese-labelled emotion categories by `scripts/build-data.mjs`. The raw snapshot lives in `vendor/` and the whole pipeline is reproducible. A further 1,306 animal entries are included; their source and rights note is in [NOTICE](NOTICE).

Full third-party attribution in [NOTICE](NOTICE).

## ⭐ Fork it before you use it

**Step one is always a fork** — copy the repo into your own account. Every deployment path then runs on *your* independent copy, fully decoupled from the upstream repository.

| Use case | How to start |
|---|---|
| Phone / tablet | Vercel → Add New → Project → Import your fork (or use the one-click button, which clones into your account anyway) |
| Desktop | `npx -y kaomoji-picker-mcp` for the published build; clone your fork and run `node src/index.mjs` to use your own code |
| Customising the data | edit `scripts/build-data.mjs` in your fork, then `npm run build` |

Star if you find it helpful, fork to customize your own collection ⛵

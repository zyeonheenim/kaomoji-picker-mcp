# kaomoji-picker-mcp

**中文** · [English](README.en.md)

<p align="center">
  <img src="assets/hero.png" width="820" alt="kaomoji-picker-mcp：按心情挑一条颜文字，23,670 条 · 44 个情绪分类 · 零依赖">
</p>

> 💡 已于 2026.12.07 收录于 [Awesome AI Companion](https://github.com/DasterProkio/awesome-ai-companion) · [Awesome 人机恋开源项目大全](https://github.com/DasterProkio/awesome-ai-companion/blob/main/README.zh-CN.md) <a href="https://github.com/DasterProkio/awesome-ai-companion/blob/main/README.zh-CN.md"><img src="https://raw.githubusercontent.com/DasterProkio/awesome-ai-companion/main/assets/featured-in-awesome-ai-companion-zh-CN.png" alt="已收录于人机恋开源项目大全" height="20"></a>

[![Kaomoji Picker MCP server](https://glama.ai/mcp/servers/zyeonheenim/kaomoji-picker-mcp/badges/score.svg)](https://glama.ai/mcp/servers/zyeonheenim/kaomoji-picker-mcp) [![CI](https://github.com/zyeonheenim/kaomoji-picker-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/zyeonheenim/kaomoji-picker-mcp/actions) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![stars](https://img.shields.io/github/stars/zyeonheenim/kaomoji-picker-mcp?style=flat-square&logo=github&color=ffd700)](https://github.com/zyeonheenim/kaomoji-picker-mcp/stargazers)

**给 AI 一个「按心情挑颜文字」的能力。23,670 条颜文字，44 个情绪分类，零依赖。**

An MCP server that picks kaomoji by mood — 23,670 emoticons across 44 categories, zero dependencies.

<h3 align="center">👇 第一步：Fork 到自己账号（点一下，仓库就归你了）</h3>

<p align="center">
  <a href="https://github.com/zyeonheenim/kaomoji-picker-mcp/fork">
    <img src="https://img.shields.io/badge/%F0%9F%8D%B4%20Fork%20this%20repo-ffd700?style=for-the-badge&logo=github&logoColor=white" height="46" alt="Fork 到自己的 GitHub 账号">
  </a>
</p>

<p align="center">
  <b>先 Fork，再用你自己的副本部署</b><br>
  <sub>代码完全自主掌控，随时按需增删分类或定制规则。桌面端想先试个鲜，也可以直接 <code>npx -y kaomoji-picker-mcp</code>，<a href="#怎么用">查看配置</a>。</sub>
</p>

<h3 align="center">👇 第二步：手机 / 平板用户（Kelivo、Claude App、Cherry Mobile）从这里部署</h3>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fzyeonheenim%2Fkaomoji-picker-mcp&project-name=kaomoji-picker-mcp&repository-name=kaomoji-picker-mcp">
    <img src="https://img.shields.io/badge/%E4%B8%80%E9%94%AE%E9%83%A8%E7%BD%B2-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" height="46" alt="一键部署到 Vercel">
  </a>
  &nbsp;&nbsp;
  <a href="https://render.com/deploy?repo=https://github.com/zyeonheenim/kaomoji-picker-mcp">
    <img src="https://img.shields.io/badge/%E5%A4%87%E9%80%89-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black" height="46" alt="部署到 Render">
  </a>
</p>

<p align="center">
  <b>点 Vercel 按钮会自动把仓库克隆到你自己的 GitHub 账号（等于 fork），再建站</b><br>
  <sub>两分钟拿到 <code>https://你的项目.vercel.app/mcp</code>。不买域名、不付钱，花的是你自己的免费额度。</sub>


[![M8ven Score](https://m8ven.ai/badge/mcp/zyeonheenim/kaomoji-picker-mcp)](https://m8ven.ai/mcp/zyeonheenim/kaomoji-picker-mcp?s=readme) [![MCP Toplist](https://mcptoplist.com/badge/io.github.zyeonheenim%2Fkaomoji-picker.svg)](https://mcptoplist.com/server/io.github.zyeonheenim%2Fkaomoji-picker) [![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/zyeonheenim/kaomoji-picker-mcp)

[![Kaomoji Picker MCP server](https://mcprush.com/badge/kaomoji-picker-mcp/card.svg)](https://mcprush.com/to/kaomoji-picker-mcp?ref=badge)
</p>

> **💡想用自己手动 fork 的那份？** Vercel → Add New → Project → Import 你 fork 的仓库，一样跑。
>
> **✨想零安装先试试？** 有一个免费公共实例，作者自掏腰包、带限流、可能随时下线：
> `https://kaomoji.zyeonheenim.stream/mcp`（国内可直连，不用梯子）。
> 只是给你试个味道——长期用、要稳定，还是 fork 自建或桌面端 `npx`，见下方 [①](#怎么用)。
> 桌面客户端更省事，根本不用部署：`npx -y kaomoji-picker-mcp`。

---

## 它解决什么问题

AI 本来就会读情绪，缺的只是一个仓库——能听懂「被夸了有点不好意思」是什么意思，然后从两万条里捞出三条真正贴的。

把整个库塞进上下文是不现实的。所以这里的做法反过来：**AI 说心情，服务端秒回 3-5 条候选**，AI 挑一条贴到句尾。

## 效果

```
「开心」          → 开心(happy)
                    (_´ω｀_)    (˙˘˙*)    ( ˘ᵕ˘ )    (*ˊᗜˋ*)

「被夸了有点不好意思」 → 害羞(shy)
                    (ゝω・´★)    ლ(╹◡╹ლ)    ლ(>ω<ლ)    ԅ(♡﹏♡ԅ)

「困得要死」        → 困(sleepy)
                    (´･ωゞ)    (｡σω-｡).◦*    zzz( ˘ω˘ )

「我要生气了」       → 生气(angry)
                    ∵ゞ(≧ε≦ｏ)    ヾ(°ω｡ヽ≡ﾉ°ω｡)ノ    (,,`・ω・´,,)！

「猫」             → 猫(cat)
                    ฅ(＾・ω・＾ฅ)    ꒰( ∗•ω•∗ )꒱    (≡･ᴥ･≡)

「i feel tired」   → 累(tired)
                    (；´д｀)    (´･ω･`)    _(:3 」∠)_

「너무 피곤해」      → 累(tired)
                    (´-ω-`)    _(┐「ε:)_
```

## 聊到动物，就给你那只动物

动物不是混在一个「其他动物」里，各有各的分类：

| 你说 | 命中 | 存货 |
|---|---|---|
| 小猫 / 猫咪 / cat | 猫 | 661 |
| 小狗 / 狗狗 / dog | 狗 | 509 |
| 小熊 / bear | 熊 | 388 |
| 兔子 / bunny | 兔 | 147 |
| 小猪 / 猪 / pig | 猪 | 19 |
| 鸭子 / duck | 鸭 | 33 |
| 小鸟 / bird | 鸟 | 38 |
| 鱼 / 海洋生物 / fish | 鱼 | 88 |
| 吉伊卡哇 / 乌萨奇 / 小八 / ちいかわ | 吉伊卡哇 | 159 |

```
「小猪」   → 猪(pig)              (•̀🐽ᵔ●)ง      ˵ ͠° (oo) °͠ ˵
「小熊」   → 熊(bear)             ʕ︲ᴥ︲ʔ         ʚʕᴖ ̫ᴖʔɞ
「乌萨奇」 → 吉伊卡哇(chiikawa)    ( ՞˶ᵕ˶՞ )
```

> 动物这部分数据整理自公开网络上的颜文字合集，颜文字是网络公共文化产物，本项目对其不作权利主张。
> 来源及相关说明见 [NOTICE](NOTICE)。
>
> 主库有 22,364 条、38 个分类。动物数据补充 1,306 条，其中熊、兔、猪、鸭、鸟、鱼是新增分类，猫、狗和吉伊卡哇沿用已有分类。合并后共 **23,670 条、44 个分类**。

`decorate` 更省事，丢一整句进去：
```
decorate("今天被夸了有点飘嘿嘿")
开心(happy) 示例 [heart]：
今天被夸了有点飘嘿嘿 (◦ˉ ˘ ˉ◦)ﾆﾔﾆﾔ♡
另2条：
(σ･∀･)σ
(ノ≧ヮ≦)ノ・*:。
也像：害羞（shy）
```

## 中英日韩都能问

`mood` 写「开心」、`happy`、`嬉しい`、`행복` 都路由到同一个分类。韩语、日语各有一百多个常用情绪词，是手写的映射表，不是拿翻译硬凑的。

颜文字本身按原样返回，不做改写。`(´-ω-`)シンドイ…` 就是 `(´-ω-`)シンドイ…`——符号是国际语言，动了反而出戏。

## 怎么用

| 你的情况 | 走哪条 | 部署成本 |
|---|---|---|
| 桌面客户端（Claude Desktop / Cherry / Cursor） | **① npx**，进程跑在你本机 | 零部署 |
| 手机 / 平板客户端（Kelivo / RikkaHub） | **② 自己一键部署**，拿到一个 HTTPS 地址 | 点一下按钮 |
| 有服务器 / 喜欢掌控 | **③ Docker 或源码** | 你自己的机器 |

### ① 本机 stdio —— 桌面端最省事

[![npm version](https://img.shields.io/npm/v/kaomoji-picker-mcp.svg?style=flat-square&color=cb3837)](https://www.npmjs.com/package/kaomoji-picker-mcp)

```bash
npx -y kaomoji-picker-mcp
```

这条命令运行 npm 发布版，不需要全局安装。启动后它会等待客户端发消息，没有聊天界面是正常的。要跑自己 fork 里的代码，clone 下来后在项目根目录执行 `node src/index.mjs`。

Claude Desktop 的 `claude_desktop_config.json`：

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

Claude Code 一条命令：

```bash
claude mcp add kaomoji -- npx -y kaomoji-picker-mcp
```

这条路不需要任何服务器、任何账号。缺点只有一个：手机客户端启动不了你电脑上的进程，那边得用远程方式。

> 零配置、零依赖，无需下载源码。一行 `npx` 即可让任何支持 MCP 的桌面端（Claude Desktop / Claude Code / Cursor / Cherry Studio 等）直接跑起来。已正式发布到 npm。

### ② 远程 —— 部署一个自己的实例

手机上（Kelivo、RikkaHub、Cherry Studio Mobile）只能连远程地址。点页面顶部的 **一键部署 Vercel** 按钮，用你自己的账号：

```
Vercel 部署完 → https://<你的项目>.vercel.app/mcp
Render 部署完 → https://<你的服务>.onrender.com/mcp
```

然后在客户端里「添加远程 MCP 服务器」：

| 字段 | 填什么 |
|---|---|
| 类型 / 传输 | **Streamable HTTP**（不要选 STDIO / SSE） |
| 地址 / URL | 上面那个 `/mcp` 结尾的地址；设了令牌就写成 `.../mcp?token=<你的令牌>` |
| 认证 | 没设 `MCP_TOKEN` 就留空（谁都能连）；设了就按下一节带令牌 |

**不用买域名。** 平台给的免费子域够用，想绑自己的域名是后话。

#### 带令牌部署（只给自己用）

域名是猜得到的（`项目名.vercel.app`），不加门等于把额度挂在公网上任人刷。四步：

**1. 生成一个随机串**

```bash
openssl rand -hex 16      # 生成 32 位随机十六进制串，别用生日和 123456
```

**2. 在平台加环境变量 `MCP_TOKEN`**

| 平台 | 加在哪 |
|---|---|
| Vercel | Project → Settings → Environment Variables → Key 填 `MCP_TOKEN`，Value 填刚才那串；三个环境（Production / Preview / Development）都勾上 |
| Render | Dashboard → Environment → Add Environment Variable → `MCP_TOKEN` |
| Docker | `docker run -e MCP_TOKEN=<你的令牌> ...` |
| Cloudflare | `wrangler secret put MCP_TOKEN`，或在后台 Settings → Variables and Secrets |

> **Vercel 的坑**：变量只在构建时注入，**加完必须 Redeploy 一次**才生效。Redeploy 时把「Use existing build cache」取消勾选，否则可能拿到旧构建。Key 名必须**一字不差**是 `MCP_TOKEN`——写成别的名字不会报错，只会静默不生效，看起来像"令牌没用"。

**3. 客户端带令牌**（三种服务端都认，任选一种）

| 带法 | 写法 | 适合 |
|---|---|---|
| 拼在地址里 | `https://<你的项目>.vercel.app/mcp?token=<你的令牌>` | **手机 / 平板客户端首选**，这类界面往往只让填一个 URL |
| 标准头 | `Authorization: Bearer <你的令牌>` | 能自定义请求头的客户端 |
| 短头 | `X-MCP-Token: <你的令牌>` | 只给一个"密钥"输入框、不让改 header 名的客户端 |

**4. 确认真的锁上了**

```bash
curl -o /dev/null -w "%{http_code}\n" https://<你的项目>.vercel.app/health
# 期望 401。返回 200 说明令牌没生效，回第 2 步查 Key 名和 Redeploy
```

带令牌打开首页会显示「本实例已启用令牌校验」，可以直接在浏览器里验。

> 令牌会随 `?token=` 落进平台访问日志，自己用无所谓；想干净就用 `Authorization` 头。
> 别把令牌写进仓库或贴进 README / issue —— 写成 `<你的令牌>` 占位符就行。

> Render 免费版 15 分钟没请求会休眠，下次唤醒几秒冷启动。Vercel 只会按请求冷启动（有预热，通常一两百毫秒），不像 Render 那样固定休眠；但 Hobby 条款限「个人非商业」用途。两边都免费，按在意什么挑。

### ③ 自己的机器 —— Docker 或源码

```bash
docker build -t kaomoji-picker-mcp .
docker run -p 8080:8080 kaomoji-picker-mcp
# → http://127.0.0.1:8080/mcp
```

或者不装 Docker：

```bash
git clone https://github.com/zyeonheenim/kaomoji-picker-mcp.git
cd kaomoji-picker-mcp
node src/index.mjs                 # stdio
node src/index.mjs --http          # HTTP，默认 0.0.0.0:8790
node src/index.mjs --http --port 9000 --host 127.0.0.1
```

HTTP 模式同时支持两种传输：`POST /mcp`（Streamable HTTP）和 `GET /sse`（老式 SSE）。手机跟电脑不在同一网络时，可以走 [Tailscale](https://tailscale.com) 的 100.x 地址，不用暴露到公网。

设了 `MCP_TOKEN` 环境变量就会校验凭证，三种带法都认：`Authorization: Bearer <令牌>`、`X-MCP-Token: <令牌>`、`?token=<令牌>`。不带就 401，`/health` 和首页也一起挡住。

其他平台也行：Railway / Zeabur / Fly.io 直接识别 `Dockerfile`；Cloudflare Workers 用 `wrangler deploy`（仓库里有 `wrangler.toml`），或者把 `dist/worker.js` 单文件粘进后台。

## Tools（四个工具）

| 工具 | 干什么 |
|---|---|
| `pick_kaomoji` | 核心。描述心情/场景，取候选。支持指定分类、要几条、避重 |
| `decorate` | 丢一整句话进去，服务端判情绪 + 配好成品 |
| `search_kaomoji` | 按关键词或符号搜（「猫」「♡」「星星」） |
| `list_categories` | 列出 44 个分类的家底 |

```
pick_kaomoji(mood: "被夸了不好意思", count: 3)
pick_kaomoji(mood: "", category: "cat", quality: "any")
pick_kaomoji(mood: "开心", exclude: ["(^m^)"])       // 避开上一轮用过的
decorate(text: "终于考完啦！！")
search_kaomoji(query: "♡")
```

### 参数怎么填

| 工具 | 默认条数 | 可请求范围 | 必填内容 |
|---|---:|---:|---|
| `pick_kaomoji` | 5 | 1–10 | `mood` 写心情；指定 `category` 时可传 `mood: ""` |
| `search_kaomoji` | 8 | 1–20 | `query` 写关键词或符号 |
| `decorate` | 3 | 1–6 | `text` 写要装饰的句子 |

- `count` 建议传整数。服务端兼容数字字符串；小数去掉小数部分，再限制到表内范围。例如 `2.9` 取 2 条，`-1` 取 1 条。省略、传 `0` 或无法解析时用默认值。候选不够时不会用重复项补足。
- 没指定分类时，空白心情会得到填写提示；心情非空但识别不出来时，仍返回通用候选，`matched` 为 `null`。空白或非字符串的 `query`、`text` 会得到错误提示。
- `exclude` 只接受字符串数组，例如 `exclude: ["(^m^)"]`。会清除每项首尾空白、控制字符并去重；如果整个候选池都被排除，返回空数组。
- `quality` 可选 `clean`、`fancy`、`clean+fancy` 或 `any`。省略或传入未知档位时用 `clean`。客户端可能会先按工具声明拒绝不符合格式的输入。

## 怎么选不会显示成方框的颜文字

两万多条里混着大量依赖特殊字体的条目——埃及圣书体、生僻组合符，发到微信里会显示成一排方框。主库的 22,364 条按以下三档计数；另加的 1,306 条动物颜文字标为 `clean`，不计入下表。

| 档位 | 判定 | 条数 |
|---|---|---|
| `clean` | 结构简单，对字体要求较低（默认） | 14,185 |
| `fancy` | 更花哨，依赖字体 | 3,670 |
| `heavy` | 长或组合符多，容易糊 | 4,509 |

默认只选 `clean`。`fancy` 和 `clean+fancy` 都会同时纳入前两档；`any` 才会纳入 `heavy`。每个分类优先从排序靠前的 60% 中挑选；小分类尽量保留至少 20 条，少于 20 条则全部保留。

## 整句话怎么判断心情

`decorate` 和 `pick_kaomoji` 共用中、英、日、韩关键词。识别只用于选分类，不改写原句。比如：

| 输入 | `decorate` 的判断 |
|---|---|
| 我不开心 | 难过；但「我不难过」不会自动判成开心 |
| 今天好累！！ | 累；感叹号不会盖过明确的心情 |
| 我不难过，只是有点累 | 累；只排除被否定的词 |
| `HTTP`、`I wrote a LETTER` | 不自动装饰；单独的 `TT` 仍可表示哭脸 |
| `嬉しい`、`고마워` | 分别是开心、感谢道歉 |
| 🐱、🐶、🐰 | 分别命中猫、狗、兔 |

这些是关键词和常见句式规则，不能可靠理解反讽或复杂的多重否定。只有标点或「加班回家一个人」这类模糊场景时，`decorate` 返回 `mood: null` 和通用候选，不会自动贴到句尾。想指定分类，可以用 `pick_kaomoji` 的 `category` 参数。

## 给 AI 的操作手册：`SKILL.md`

仓库根目录有一份 **[`SKILL.md`](./SKILL.md)**，它不是给人看的介绍，而是**写给 AI 的说明书**：什么时候该贴、怎么贴、什么时候绝对不贴、工具不可用时怎么办。

MCP 的 `initialize` 会返回一段简短的 `instructions`，那是每次连接都必须带的摘要；`SKILL.md` 是它的完整版，供支持 Agent Skills 的客户端加载：

```bash
mkdir -p ~/.claude/skills/kaomoji-picker
cp SKILL.md ~/.claude/skills/kaomoji-picker/SKILL.md
```

Claude Code 会在判断「这句话带情绪」时才把整份手册读进上下文——平时不占 token。也可以直接把文件内容粘进任何客户端的系统提示词里，效果一样。

两份内容由测试守着同步：改了 `instructions` 却忘了改 `SKILL.md`，`npm test` 会红。

> 手册里最硬的一条是「只贴服务端返回的候选，不自己编」——库里 23,670 条，模型凭记忆编出来的那几条往往不在库里，或者会在手机上显示成方框。真值在服务端，表达才归模型。

## 各平台跑法对照

同一个 `core.mjs`，四种外壳。想换平台不用改逻辑，只换入口那几十行。

| 平台 | 入口 | 传输能力 | 备注 |
|---|---|---|---|
| Vercel | `api/mcp.mjs`（Node.js 函数） | Streamable HTTP | 无状态，`/mcp` 由 `vercel.json` 重写到 `/api/mcp`；Hobby 条款限个人非商业 |
| Render / Railway / Zeabur / VPS | `Dockerfile` | HTTP + 老式 SSE | 真进程，长连接可用；Render 免费版会休眠 |
| Cloudflare Workers | `src/worker.mjs` | Streamable HTTP | 免费额度每天 10 万请求；仓库带 `wrangler.toml` |
| 本机 | `src/index.mjs` | stdio / HTTP / SSE | 三种全支持 |

Cloudflare 想省掉装 wrangler 的话：`npm run build` 会生成 `dist/worker.js`——自包含单文件，粘进后台就能跑。

> 想加访问控制就在环境变量里设 `MCP_TOKEN`。三个入口都认，不设就是谁都能连。

## 开发

[![CI](https://github.com/zyeonheenim/kaomoji-picker-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/zyeonheenim/kaomoji-picker-mcp/actions/workflows/ci.yml)

```bash
npm run check   # 先核对仓库里的压缩版、同步版数据，不要先构建覆盖它们
npm test        # 验证核心参数、消息处理、首页、Worker、Vercel、stdio 与公共实例入口
npm run build   # 重建两份内联数据，生成 dist/worker.js 并实际调用它挑选兔子颜文字
```

以上步骤使用 Node.js 18+，无需安装依赖、调用在线服务或提供账号。`npm run check` 兼容旧的单字符串与新的分片格式，比较的是解压后的数据内容。`npm run build` 会在本地调用生成的 Worker，不会部署到线上。

`src/` 分层：

| 文件 | 职责 |
|---|---|
| `core.mjs` | 数据派生、情绪路由、四个工具、JSON-RPC 分发。**平台无关**，只用 Web 标准 API |
| `data.mjs` | 解压加载内联数据（`DecompressionStream`，Node 和边缘运行时通吃） |
| `animals.mjs` | 动物补充数据、分类和别名；单文件版也会打包这份数据 |
| `worker.mjs` | fetch handler 外壳：CF Worker、Vercel 都走这里 |
| `worker-public.mjs` | 公共实例专用外壳：顶层同步注入数据 + isolate 级 IP 限流 |
| `index.mjs` | Node 外壳：stdio + HTTP（含老式 SSE） |
| `api/mcp.mjs` | Vercel 适配层：把 Node 的 (req, res) 转成标准 Request，再把 Response 写回去 |

平台无关那层是关键：`core.mjs` 里没有一行 `node:` 导入，所以同一个文件能在 Worker、Vercel、Deno、Node 上直接跑。这也是为什么加一个平台只需要写个十几行的外壳。

`src/data.b64.mjs` 是构建产物但**入库**了：这样 clone 下来不用 build 就能跑。CI 会验证它和 `vendor/` 一致，手改会被拦。

`src/data.sync.mjs` 同理，是给公共实例用的**未压缩版**：Cloudflare 禁止模块顶层做异步 I/O，所以它不能走 `DecompressionStream`，只能是一段同步的 `JSON.parse` 字面量。它**不发布到 npm**（`package.json` 的 `files` 里排除了），只影响仓库体积。

<details>
<summary>📁 根目录那些配置文件都是干嘛的</summary>

| 文件 | 谁在用 | 能不能挪走 |
|---|---|---|
| `package.json` | npm / Node | ❌ 约定位置 |
| `server.json` | MCP Registry 注册 | ❌ 约定位置 |
| `vercel.json` | Vercel 一键部署 | ❌ 平台读根目录 |
| `render.yaml` | Render 一键部署 | ❌ 平台读根目录 |
| `Dockerfile` | Docker 部署 | ❌ 约定位置 |
| `wrangler.toml` | 自建 CF Worker | ❌ wrangler 默认读根目录 |
| `wrangler.public.toml` | 公共实例部署 | ❌ 同上（用 `-c` 指定） |
| `SKILL.md` | 给 AI 读的操作手册 | 部分客户端会找根目录 |
| `DEPLOY.md` | 人读的部署指南 | ✅ 但 README 已链过来 |

一句话：**根目录看着杂，但大半是平台钉死的位置，挪了就用不了。**
</details>

## 🌸 作者的其他颜文字项目

| 项目 | 说明 |
|---|---|
| [**kawaiiii 颜文字**](https://kawaiiiikaomoji.pages.dev) | 人类也用多样化的颜文字和小机交流感情吧！ |

## 许可

代码 MIT。主体颜文字数据来自 [kaomoji-collection](https://www.kaomojiya.org)（MIT，41,596 条 / 535 个分类），经 `scripts/build-data.mjs` 映射为 38 个中文情绪分类。原始快照在 `vendor/`，完整处理步骤公开，可复现。另有 1,306 条动物补充数据，来源与权利说明见 [NOTICE](NOTICE)。

第三方署名的完整说明见 [NOTICE](NOTICE)。

## ⭐ 用之前，先 Fork

**第一步永远是 Fork**——点上面那个按钮，把仓库复制一份到你自己的账号。后面所有部署都发生在**你自己的**独立副本上，完全与上游解耦。

| 你的用途 | 操作 |
|---|---|
| 手机 / 平板 | Vercel → Add New → Project → Import 你 fork 的仓库（偷懒的话点上面的「一键部署」，Vercel 也会在你账号下自动建副本） |
| 桌面 | `npx -y kaomoji-picker-mcp` 跑发布版；想跑自己 fork 里的代码，clone 后在项目根目录执行 `node src/index.mjs` |
| 想改数据 | 改你 fork 里的 `scripts/build-data.mjs`，重新 `npm run build` |

欢迎 Star 支持，更鼓励 Fork 定制属于你自己的颜文字库 ⛵

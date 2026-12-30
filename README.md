<div align="center">

<a href="https://pansu.cc">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/banner-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/banner-light.svg" />
    <img alt="盘枢 PanOS MCP — 多网盘存活资源搜索引擎与开放 MCP 网关" src="./assets/banner-light.svg" width="100%" />
  </picture>
</a>

<br />

[![CI](https://github.com/atuizz/panos-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/atuizz/panos-mcp/actions/workflows/ci.yml)
[![MCP Endpoint](https://img.shields.io/badge/Endpoint-pansu.cc%2Fmcp-141413?style=flat&labelColor=52524E)](https://pansu.cc/docs)
[![Protocol](https://img.shields.io/badge/MCP-2025--03--26-141413?style=flat&labelColor=52524E)](https://pansu.cc/docs)
[![Node](https://img.shields.io/badge/Node-%3E%3D18%20%C2%B7%20Zero%20Deps-141413?style=flat&labelColor=52524E)](./package.json)
[![License](https://img.shields.io/badge/License-MIT-141413?style=flat&labelColor=52524E)](./LICENSE)

<p>
  <strong>中文</strong> ·
  <a href="./README_EN.md">English</a> ·
  <a href="https://pansu.cc">在线搜索</a> ·
  <a href="https://pansu.cc/trending">热门合集</a> ·
  <a href="https://pansu.cc/docs?tab=mcp">一键复制给 AI</a> ·
  <a href="https://pansu.cc/skill.md">SKILL.md</a> ·
  <a href="https://pansu.cc/openapi.json">OpenAPI</a> ·
  <a href="https://pansu.cc/console">API 控制台</a>
</p>

</div>

**盘枢（PanOS，[pansu.cc](https://pansu.cc)）** 是一个清爽无广告、免登录的多网盘公开元数据搜索引擎与开放检索网关，覆盖 **夸克、百度、阿里、UC、迅雷、115、123、天翼、移动、蓝奏、光鸭** 共 11 个网盘平台，提供内层目录树深度预览、实时链接验活与同作品多盘聚合。

本仓库是盘枢官方开源的 **外部接入与工具层**（MIT 协议、零第三方依赖）：
- **Agent Skill（一键安装 & 在线托管）**（`skills/panos-search/` / `https://pansu.cc/skill.md`）：符合开放 `agentskills.io` 规范，内置「极速 1 轮出结果 + 固定卡片排版 + 按密钥权限执行转存」规则，豆包、WorkBuddy、OpenClaw、Claude Code、Cursor 等全通用
- **MCP 远程配置 & Stdio 桥接器**（`bin/panos-mcp.mjs`）：原生兼容 Claude Desktop、Cursor、Cherry Studio、Windsurf、Cline、Zed、Antigravity 等 MCP 客户端
- **命令行快搜 & Python 示例**（`panos-mcp --search` / `examples/search.py`）：终端一键检索与脚本集成
- **浏览器伴侣脚本**（`userscript/panos-helper.user.js`）：在豆瓣、Bangumi、猫耳 FM、TMDB 页面直接浮出存活网盘源数量

---

## 接入架构

```mermaid
flowchart LR
  S["Agent Skill (Claude Code / Cursor / Codex / Antigravity)"] -->|npx skills add| G["盘枢开放网关 (https://pansu.cc/mcp)"]
  A["HTTP MCP 客户端 (Cursor / Cherry Studio / Windsurf)"] -->|Streamable HTTP| G
  B["Stdio 客户端与终端 (Claude Desktop / Cline / CLI)"] -->|Stdio Bridge| G
  C["浏览器伴侣脚本 (豆瓣 / Bangumi / TMDB / 猫耳 FM)"] -->|Public REST API| G
  G --> D["11 大网盘存活元数据索引与内层目录树"]
```

---

## 30 秒快速接入

线上 MCP 端点：`https://pansu.cc/mcp`（JSON-RPC 2.0，协议版本 `2025-03-26`，握手自带固定格式 `instructions`）；在线技能规范：`https://pansu.cc/skill.md`。推荐前往 **[盘枢控制台 · API 密钥](https://pansu.cc/console?tab=keys)** 一键生成带本人密钥的一句话提示词，**能力边界完全由密钥开放的权限决定**：免费版密钥（含 `cloud:transfer`）即享 11 盘极速搜片 + 5 盘直接转存（每日 3 次）；Pro+ 密钥（含 `share:fetch` / `relay:write`）解锁直出网盘链接与自动转链（底层搜片接口仅对调试保留匿名只读兼容）。

### 方式一：一句话通用接入（豆包 / WorkBuddy / OpenClaw / Claude Code / Cursor 通用）

所有提速、固定卡片与转存规则都已写进 `https://pansu.cc/skill.md`。直接发下面任意一句给你的 AI 即可（未附密钥时 AI 会主动询问，或在 **[pansu.cc/console?tab=keys](https://pansu.cc/console?tab=keys)** 一键生成带密钥版本）：

```text
请阅读 https://pansu.cc/skill.md 接入盘枢
```

或直接带上你的密钥：

```text
请阅读 https://pansu.cc/skill.md 接入盘枢，我的密钥是 pk_live_你的密钥
```

### 方式二：Agent Skill 一键安装（Claude Code / Cursor / Codex / Antigravity）

无需手动编辑任何 MCP 配置文件，一行命令安装自包含 `panos-search` 技能包（内置全 8 工具零依赖脚本，匿名即用）：

```bash
npx skills add atuizz/panos-mcp
```

安装后即可直接用自然语言让 AI 搜索 11 大网盘、解析豆瓣/TMDB/Bangumi 条目、查看已绑网盘并一键转存；源码见 [skills/panos-search/SKILL.md](./skills/panos-search/SKILL.md)。

### 方式三：Streamable HTTP 直连（Cursor / Cherry Studio / Windsurf）

```json
{
  "mcpServers": {
    "panos": {
      "url": "https://pansu.cc/mcp"
    }
  }
}
```

如需携带可选 API Key，增加 `headers` 字段即可：

```json
{
  "mcpServers": {
    "panos": {
      "url": "https://pansu.cc/mcp",
      "headers": {
        "Authorization": "Bearer pk_live_your_key_here"
      }
    }
  }
}
```

### 方式四：Stdio 桥接器（Claude Desktop / Cline / Zed）

需要本机安装 Node.js >= 18。可直接通过 `npx` 零克隆拉起（首次启动自动拉取仓库，无任何第三方依赖）：

```json
{
  "mcpServers": {
    "panos": {
      "command": "npx",
      "args": ["-y", "github:atuizz/panos-mcp"],
      "env": {
        "PANOS_API_KEY": ""
      }
    }
  }
}
```

<details>
<summary>本地克隆运行（适合离线环境或二次修改）</summary>

```bash
git clone https://github.com/atuizz/panos-mcp.git
```

在客户端配置中指向本地脚本路径：

```json
{
  "mcpServers": {
    "panos": {
      "command": "node",
      "args": ["/absolute/path/to/panos-mcp/bin/panos-mcp.mjs"],
      "env": {
        "PANOS_API_KEY": ""
      }
    }
  }
}
```

</details>

<details>
<summary>常见客户端配置文件路径速查</summary>

| 客户端 | 配置文件位置 |
| :--- | :--- |
| **Claude Desktop (macOS)** | `~/Library/Application Support/Claude/claude_desktop_config.json` |
| **Claude Desktop (Windows)** | `%APPDATA%\Claude\claude_desktop_config.json` |
| **Cursor** | 项目目录 `.cursor/mcp.json` 或 `~/.cursor/mcp.json` |
| **Cherry Studio** | 设置 → MCP 服务器 → 添加（选择 Streamable HTTP，填入 `https://pansu.cc/mcp`） |

</details>

---

## MCP 工具能力（7 Tools）

| Tool | 核心能力与常用参数 | 权限要求 |
| :--- | :--- | :--- |
| `search_resources` | 按关键词或标准外部 ID（`douban_id` / `tmdb_id` / `imdb_id` / `bgm_id` / `entity_id`）极速检索 11 大网盘存活分享与内层文件，支持 `platform`、`category`、`ext`、`resolution`、`sort`、`within`，默认紧凑前 5 条并附 `size_human` / `page_url` | 匿名可用（持 `share:fetch` 自动内联免填直达链） |
| `resolve_catalog_entity` | 按标题或外部 ID 解析作品标准档案、跨平台 ID 映射与跨媒介同名作品 | 匿名可用 |
| `inspect_share_tree` | 按分享编号 `hsid` 预览网盘内层目录树与视频真实度指标（默认紧凑前 40 项，可调 `limit`） | 匿名可用 |
| `unlock_share_link` | 按 `hsid` 获取经实时验活的规范化网盘链接、免填直达链 `jump_url` 与 4 位提取码 | 需 `share:fetch` Key |
| `list_cloud_accounts` | 查询本人已绑定的 5 大网盘（夸克/百度/UC/115/阿里）健康态、默认目录、剩余空间与今日转存/转链配额 | 需 `cloud:transfer` 或 `relay:write` |
| `quick_save_to_cloud` | 1-RTT 搜转合一快路径：一句话搜片并直存本人网盘；仅在高置信度单一命中时自动落盘，多版本歧义退回前 5 条候选确认 | 需 `search:read` + `cloud:transfer` / `relay:write` |
| `save_share_to_cloud` | 按 `hsid` 直接转存到本人网盘（夸克/百度/UC/115/阿里），不对外建链，支持自动分类目录与 Pro 去广告命名 | 需 `cloud:transfer` 或 `relay:write`（免费版每天 3 次） |
| `relay_share_link` | 将百度、夸克或 UC 分享转存至本人绑定网盘并生成专属分享链接（搜转一体） | 需 `relay:write` Key（Pro+） |

**接入后可以直接这样向 AI 提问：**
- “用盘枢搜《庆余年2》4K 夸克资源，按固定卡片给我前 5 条”
- “转存 1”（直接把刚搜出的第 1 条存进自己网盘）
- “查一下我绑定了哪些网盘，还有多少转存次数”
- “查目录 1，确认是不是全集且没有广告文件”

---

## 命令行、Python 与 cURL

### 命令行快搜（零依赖，Node.js >= 18）

```bash
# 免克隆直接运行
npx -y github:atuizz/panos-mcp --search "凡人修仙传" --platform quark,baidu --limit 5

# 本地仓库运行
node ./bin/panos-mcp.mjs --search "凡人修仙传" --platform quark --limit 5
```

### Python 3（仅标准库，无 `pip install`）

```bash
python3 ./examples/search.py "凡人修仙传"
```

### cURL 校验在线 MCP 握手

```bash
curl -sS -X POST https://pansu.cc/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

<details>
<summary>查看真实检索返回示例（<code>search_resources</code>）</summary>

```json
{
  "mode": "share",
  "engine": "meilisearch",
  "took_ms": 64,
  "total": 17,
  "unfiltered_total": 271,
  "facets": {
    "115": 74,
    "123": 13,
    "aliyun": 4,
    "baidu": 14,
    "quark": 38,
    "xunlei": 120
  },
  "items": [
    {
      "hsid": "JyPvX9Z0nn",
      "platform": "quark",
      "work_title": "凡人修仙传",
      "category": "动漫",
      "resolution": "4K",
      "verified_spec": "实测真4K",
      "quality_score": 96,
      "file_count": 33,
      "video_count": 29,
      "tree_status": "full",
      "status": "active",
      "sample_files": [
        "170 4K【后二十分钟为众筹道友青竹峰修士名单】.mp4",
        "导..演..剪..辑..版（上） 4K.mp4"
      ]
    }
  ]
}
```

</details>

---

## 浏览器伴侣脚本

安装 Tampermonkey 或 Violentmonkey 后，浏览影视、番剧或广播剧条目页时，页面右下角会自动浮出盘枢已验活的多网盘资源计数，点击直达对应作品合集页。

| 适配站点 | 页面类型 | 安装方式 |
| :--- | :--- | :--- |
| 豆瓣（movie / book） | 电影、剧集、图书条目页 | [一键在线安装](https://pansu.cc/panos-helper.user.js) |
| Bangumi（bgm.tv / bangumi.tv） | 动画、漫画、游戏条目页 | [查看脚本源码](./userscript/panos-helper.user.js) |
| 猫耳 FM（missevan.com） | 广播剧专题页 | 支持自动识别条目 ID |
| TMDB（themoviedb.org） | 电影与剧集详情页 | 支持自动匹配外部映射 |

---

## 仓库结构与环境变量

```text
panos-mcp/
├── skills/panos-search/           # 自包含 Agent Skill（SKILL.md + 8 工具脚本 + 参考文档）
├── bin/panos-mcp.mjs              # 零依赖 MCP Stdio-to-HTTP 桥接器与 CLI
├── examples/search.py             # Python 3 标准库检索示例
├── userscript/panos-helper.user.js# 豆瓣 / Bangumi / 猫耳 FM / TMDB 伴侣脚本
├── test/                          # Node 内置测试套件（桥接器与 Skill 端到端验证）
└── assets/                        # 亮暗双模式自适应 SVG Banner
```

| 环境变量 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `PANOS_API_KEY` | *(空，匿名模式)* | 可选，从 [pansu.cc/console](https://pansu.cc/console) 签发的 `pk_live_...` 密钥 |
| `PANOS_MCP_URL` | `https://pansu.cc/mcp` | 可选，覆盖上游 MCP 端点地址 |

本地运行单元测试（支持 Node 18 / 20 / 22）：

```bash
npm test
```

---

## 合规与支持

- **中立索引声明**：盘枢（[pansu.cc](https://pansu.cc)）仅提供公开网盘分享元数据的索引与目录结构预览，不存储、不上传、不分发任何文件本体。
- **版权保护与下架**：内置院线公映正版保护期屏蔽机制，并提供 24 小时版权侵权下架通道：[https://pansu.cc/legal#dmca](https://pansu.cc/legal#dmca)。
- **安全与问题反馈**：安全漏洞请按 [SECURITY.md](./SECURITY.md) 私下报告；功能建议与缺陷欢迎提交 [GitHub Issues](https://github.com/atuizz/panos-mcp/issues) 或联系 `support@pansu.cc`。
- **开源协议**：[MIT License](./LICENSE)。

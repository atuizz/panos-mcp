# 盘枢 PanOS — MCP Server、CLI 与伴侣脚本

[English Documentation](./README_EN.md) · [在线搜索官网](https://pansu.cc) · [热门合集](https://pansu.cc/trending) · [开放 API 文档](https://pansu.cc/docs) · [OpenAPI 规范](https://pansu.cc/openapi.json)

**盘枢（PanOS，[https://pansu.cc](https://pansu.cc)）** 是一个清爽无广告的多网盘公开元数据搜索引擎与开放检索网关，覆盖 **夸克网盘、百度网盘、阿里云盘、UC网盘、迅雷云盘、115网盘、123云盘、天翼云盘、移动云盘、蓝奏云、光鸭云盘** 共 11 个网盘平台，支持内层目录树深度预览、实时链接验活与同作品多盘聚合。

本仓库提供盘枢官方的周边开放接入工具（MIT 开源，零外部依赖）：
- **MCP 协议直连配置**与**零依赖 Stdio 桥接器**（`bin/panos-mcp.mjs`，兼容 Claude Desktop、Cursor、Cherry Studio、Windsurf、Cline 等客户端）
- **命令行快搜工具**（`panos-mcp --search`）与 **Python 3 零依赖示例**（`examples/search.py`）
- **浏览器伴侣油猴脚本**（`userscript/panos-helper.user.js`，在豆瓣 / Bangumi / 猫耳 FM / TMDB 页面浮出盘枢存活网盘源数量）

---

## 一、支持的工具能力（5 个 MCP Tools）

线上原生 JSON-RPC 2.0 MCP 端点：`https://pansu.cc/mcp`（协议版本 `2025-03-26`）。基础检索与目录预览**无需 API Key 即可匿名体验**；如需更高配额、提取真实链接或自动转链，可在 [盘枢控制台](https://pansu.cc/console) 签发 `pk_live_...` 密钥。

| Tool 名称 | 说明 | 权限要求 |
| :--- | :--- | :--- |
| `search_resources` | 按关键词或作品外部 ID（`douban_id` / `tmdb_id` / `imdb_id` / `bgm_id` / `entity_id`）检索 11 大网盘存活分享与内层文件，支持按网盘、分类、扩展名、画质过滤 | 匿名可用（带 Key 享更高配额） |
| `resolve_catalog_entity` | 按标题或外部 ID 解析作品标准档案、外部条目映射与跨媒介同名作品 | 匿名可用 |
| `inspect_share_tree` | 根据分享编号 `hsid` 预览网盘内层目录树结构与真实度指标 | 匿名可用 |
| `unlock_share_link` | 根据 `hsid` 提取经实时验活的规范化网盘链接与 4 位提取码 | 需 `share:fetch` API Key |
| `relay_share_link` | 将百度、夸克或 UC 分享转存至本人绑定网盘并生成专属分享链接（搜转一体闭环） | 需 `relay:write` API Key |

---

## 二、客户端接入方式

### 方式 A：支持 Streamable HTTP 的客户端（推荐，零安装）

适用于 **Cursor、Cherry Studio、Windsurf、Antigravity** 等支持远程 HTTP MCP 的客户端，直接配置：

```json
{
  "mcpServers": {
    "panos": {
      "url": "https://pansu.cc/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_PANOS_API_KEY_OPTIONAL"
      }
    }
  }
}
```

> 匿名试用可直接省略 `headers` 字段。

### 方式 B：仅支持 Stdio 的客户端（Claude Desktop / Cline / Zed 等）

使用本仓库提供的零依赖 Node.js 桥接器（需要 Node.js >= 18）：

```bash
git clone https://github.com/atuizz/panos-mcp.git
cd panos-mcp
```

在 Claude Desktop (`claude_desktop_config.json`) 中配置：

```json
{
  "mcpServers": {
    "panos": {
      "command": "node",
      "args": ["/path/to/panos-mcp/bin/panos-mcp.mjs"],
      "env": {
        "PANOS_API_KEY": ""
      }
    }
  }
}
```

---

## 三、命令行与 Python 示例

### 命令行快搜（Node.js >= 18，零依赖）

```bash
node ./bin/panos-mcp.mjs --search "凡人修仙传" --platform quark,baidu --limit 5
```

### Python 3（仅标准库）

```bash
python3 ./examples/search.py "凡人修仙传"
```

### cURL 直接测试 MCP 握手

```bash
curl -sS -X POST https://pansu.cc/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'
```

---

## 四、浏览器伴侣脚本（Tampermonkey / Violentmonkey）

访问豆瓣电影/读书、Bangumi、猫耳 FM 广播剧或 TMDB 条目页时，页面右下角自动浮出盘枢已验活的多网盘资源数量，一键跳转至对应作品合集页。

- **在线直装**：[https://pansu.cc/panos-helper.user.js](https://pansu.cc/panos-helper.user.js)
- **本仓库源码**：[userscript/panos-helper.user.js](./userscript/panos-helper.user.js)

---

## 五、本地测试

```bash
npm test
```

---

## 合规与联系

- 盘枢（[https://pansu.cc](https://pansu.cc)）仅提供中立的公开网盘元数据检索与目录索引服务，不存储、不上传、不分发任何文件本体。
- 内置院线公映正版保护期屏蔽机制与 24 小时版权侵权下架通道：[https://pansu.cc/legal#dmca](https://pansu.cc/legal#dmca)
- 问题反馈：[GitHub Issues](https://github.com/atuizz/panos-mcp/issues) · 官方联系：`support@pansu.cc`
- 开源协议：[MIT License](./LICENSE)

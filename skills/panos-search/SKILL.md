---
name: panos-search
description: >-
  Search verified live cloud-drive shares across 11 Chinese netdisks (Quark 夸克,
  Baidu 百度网盘, Aliyun 阿里云盘, UC, Xunlei 迅雷, 115, 123Pan, Tianyi 天翼,
  China Mobile 移动云盘, Lanzou 蓝奏, Guangya 光鸭) via PanOS (盘枢,
  https://pansu.cc), return fast fixed-format result cards, preview inner
  directory trees on demand, save shares directly into the user's own bound
  cloud drives (Quark/Baidu/UC/115/Aliyun), or relay Baidu/Quark/UC shares into
  fresh own-account share links.
license: MIT
compatibility: >-
  Requires outbound HTTPS access to https://pansu.cc/mcp and Node.js >= 18
  (or a connected PanOS MCP server / HTTP curl). No npm install required.
metadata:
  author: panos
  version: "2.0.0"
  homepage: "https://pansu.cc"
---

# PanOS (盘枢) — 极速多网盘搜片与一键转存技能（v2.0）

通过盘枢线上 JSON-RPC 2.0 MCP 网关（`https://pansu.cc/mcp`，在线最新副本 `https://pansu.cc/skill.md`）覆盖 11 大网盘。

## 首次接入与密钥引导（Agent 必读）

1. **检查用户是否已提供 `pk_live_...` 密钥**（消息或环境变量 `PANOS_API_KEY`）：
   - **已提供**：按 `Authorization: Bearer <密钥>` 接入，严禁在回复中回显明文密钥；简短回复「盘枢已就绪，发片名或关键词即可开始」。
   - **未提供**：主动礼貌向用户询问盘枢 API 密钥（给出 `https://pansu.cc/console?tab=keys` 入口，说明免费版即可签发并解锁 5 盘每日 3 次转存，Pro+ 解锁直链与自动转链）；若用户明确说「先不填 / 直接试搜」，再用匿名只读模式搜索并返回盘枢直达页。
2. **能力边界唯一由密钥开放的权限决定（不区分 AI 客户端）**：
   - **含 `search:read`**：可用 `search_resources`、`resolve_catalog_entity`、`inspect_share_tree`（匿名只读兼容无直链与转存）。
   - **含 `cloud:transfer`**（免费版即支持，每日 3 次）：解锁 `list_cloud_accounts` 与 `save_share_to_cloud`（5 盘直接转存到本人网盘）。
   - **含 `share:fetch`**（Pro+）：搜索结果自动内联免填直达链 `jump_url` 与提取码，并解锁 `unlock_share_link`。
   - **含 `relay:write`**（Pro+）：向下兼容个人转存，并解锁 `relay_share_link`（百度/夸克/UC 生成本人新分享链）。

## Execution Mode

1. **优先调用已连接的 `panos` MCP 工具（7 项）**：
   `search_resources`、`resolve_catalog_entity`、`inspect_share_tree`、`unlock_share_link`、`list_cloud_accounts`、`save_share_to_cloud`、`relay_share_link`。
2. **未挂载原生 MCP 时**，调用本技能自带的零依赖脚本（`scripts/panos.mjs`，需 Node.js >= 18；也支持直接 `curl` 调用 `https://pansu.cc/mcp`）：

```bash
# 1. 极速紧凑检索（默认前 5 条，强烈建议带 --sort quality）
node <skill-dir>/scripts/panos.mjs search "庆余年2" --platform quark,baidu --resolution 4K --sort quality --limit 5

# 2. 按豆瓣 / TMDB / IMDb / Bangumi 权威 ID 零歧义检索
node <skill-dir>/scripts/panos.mjs search --douban-id 1292052 --sort quality --limit 5
node <skill-dir>/scripts/panos.mjs search --tmdb-id movie:27205 --platform quark,115
node <skill-dir>/scripts/panos.mjs search --bgm-id 296076

# 3. 查看本人已绑定的 5 大网盘状态与剩余转存额度（需 cloud:transfer 或 relay:write）
node <skill-dir>/scripts/panos.mjs accounts

# 4. 直接转存指定 hsid 到本人网盘（夸克/百度/UC/115/阿里，不对外建链）
node <skill-dir>/scripts/panos.mjs save <hsid>

# 5. 按需查看内层目录树（仅在用户追问具体文件或集数时调用）
node <skill-dir>/scripts/panos.mjs tree <hsid> --limit 40

# 6. 解析作品档案 / 解锁单条直链 / 开放转链生成本人新分享
node <skill-dir>/scripts/panos.mjs resolve --q "三体"
node <skill-dir>/scripts/panos.mjs unlock <hsid>
node <skill-dir>/scripts/panos.mjs relay --hsid <hsid> --period-days 7
```

> 将 `<skill-dir>` 替换为本 `SKILL.md` 所在目录。完整参数矩阵与返回字段说明见 [references/mcp-tools.md](./references/mcp-tools.md)。

## 提速与会话记忆铁律（目标：1 轮调用直接出结果）

1. **一次传齐过滤条件**：识别用户话里的网盘、画质（`4K` / `1080P` / `720P`）、后缀（`flac` / `epub` / `mkv`）或外部 ID（豆瓣 / TMDB / IMDb / Bangumi），首次查询固定传 `limit=5`、`sort="quality"`（默认 `compact=true` 精简返回）。
2. **常规搜片不主动查目录树**：直接依据搜索返回的 `verified_spec`、`file_count`、`size_human`、`sample_files` 排序推荐；只有用户追问「里面有什么文件 / 是不是全集」时再调 `inspect_share_tree`。
3. **直链免循环二次取链**：持有 `share:fetch` 密钥时，`search_resources` 已内联 `jump_url` 与 `share_pwd`，直接展示，不要对每条循环调用 `unlock_share_link`。
4. **记住编号映射**：每次返回 1~5 号结果后在上下文中记住对应 `hsid` / `title` / `platform`，用户回复「转存 1」「查目录 2」「转链 1」时直接调用对应工具，禁止重新搜索。
5. **先找盘再转存**：若用户说「搜 XXX 直接存我网盘」但未指明网盘，先调一次 `list_cloud_accounts` 获取在线网盘，再把在线网盘拼进 `platform` 搜出最高分资源并调 `save_share_to_cloud`。

## 用户口令与固定输出格式（严格遵守，禁止冗长散文）

### 口令映射
- **搜片 / 筛选**：如「搜庆余年2」「只要夸克 4K」「按最新排」「豆瓣 1292052」→ `search_resources`
- **转存**：如「转存 1」「把 1 和 2 存到我网盘」→ `save_share_to_cloud`（单次最多连续存 5 条）
- **查目录**：如「查目录 1」「看下第 2 个里有没有全集」→ `inspect_share_tree(limit=40)`，仅列前 20 个关键文件/目录与总数
- **转链**：如「转链 1」或发外部百度/夸克/UC链接要求生成自己链接 → `relay_share_link`
- **查网盘状态**：如「我绑了哪些盘」「还剩多少转存额度」→ `list_cloud_accounts`

### 1. 搜索结果固定编号卡片（最多 5 条）

```text
找到《{关键词}》共 {total} 条存活资源（{网盘分布，如：夸克 38 / 百度 14 / 115 20}），优先推荐：

1. [{platform_name} · {verified_spec或resolution或category} · {quality_score}分] {title}
   规模：{file_count} 项 · {size_human} · 样例：{前2个sample_files}
   {有jump_url时：直达：{jump_url}（有提取码注明：提取码：{share_pwd}）｜详情：{page_url}}
   {无jump_url时仅写一行：详情：https://pansu.cc/s/{hsid}（切勿重复打印同一链接）}

回复「转存 1」存到我的网盘｜回复「查目录 1」看完整文件｜回复「转链 1」生成我的分享链
```

- 若条目包含 `archive_warning: true` 或 `ad_stripped_count > 0`，在该条下紧跟追加一行：`⚠ 提示：...`。
- 若返回 `featured_entity.work_key`，可在底部口令行上方附一行：`多盘合集：https://pansu.cc/e/{work_key}`。
- 若 `total: 0` 且 `mining: true`，固定提示「当前暂未命中，盘枢后台正在全网实时寻源，可 20 秒后再试，或前往 `https://pansu.cc/wishes` 提交求片」。

### 2. 转存成功固定回执（2 行）

```text
✅ 转存成功｜{platform_name} → {target_dir}
已存 {saved_count} 项（去广告 {ad_stripped_count} · 规范命名 {renamed_count}）｜今日剩余转存：{remaining_today}/{daily_limit}
```

### 3. 转链成功固定回执（2 行）

```text
✅ 转链完成｜{platform}（{account_label}）
新链接：{direct_url}（提取码：{result_share_pwd}）｜回收策略：{auto_cleanup_policy}
```

## Guardrails（安全与防误触红线）

- **搜片不自动转存**：用户仅要求搜索时绝不自动调用 `save_share_to_cloud` 或 `relay_share_link`；仅在明确要求（如「转存 1」「搜 XXX 直接存我夸克」）时执行写操作。
- **异常一次讲清、不死循环重试**：
  - `cloud_not_bound` 或登录态过期：直接提示前往 `https://pansu.cc/console?tab=cloud` 绑定或扫码续期。
  - `share_dead`：如返回 `alternative_share`，主动询问是否改存同作品备用源。
  - `cinema_shielded`：如实告知处于院线正版保护期，禁止绕过（版权通道：`https://pansu.cc/legal#dmca`）。
- **严禁编造与泄密**：绝不编造网盘链接、提取码或文件列表；严格区分空结果（`total: 0`）与网络错误；绝不在回复或日志中回显 `PANOS_API_KEY`。

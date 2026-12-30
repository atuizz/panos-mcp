---
name: panos-search
description: >-
  Search verified live cloud-drive shares across 11 Chinese netdisks (Quark 夸克,
  Baidu 百度网盘, Aliyun 阿里云盘, UC, Xunlei 迅雷, 115, 123Pan, Tianyi 天翼,
  China Mobile 移动云盘, Lanzou 蓝奏, Guangya 光鸭) via PanOS (盘枢,
  https://pansu.cc), return fast 1-turn fixed-format result cards, run 1-RTT
  search-and-save (`quick_save_to_cloud`) with automatic ambiguity fallback,
  save shares directly into the user's own bound cloud drives, or relay
  Baidu/Quark/UC shares into fresh own-account share links.
license: MIT
compatibility: >-
  Requires outbound HTTPS access to https://pansu.cc/mcp and Node.js >= 18
  (or Python 3 via https://pansu.cc/skill/panos.py, or a connected PanOS MCP server).
  No npm/pip install required.
metadata:
  author: panos
  version: "2.1.0"
  homepage: "https://pansu.cc"
---

# PanOS (盘枢) — 极速多网盘搜片与一键转存技能（v2.1）

通过盘枢线上 JSON-RPC 2.0 MCP 网关（`https://pansu.cc/mcp`，在线最新规范 `https://pansu.cc/skill.md`，官方零依赖 Python CLI `https://pansu.cc/skill/panos.py`）覆盖 11 大网盘。

## 首次接入与密钥引导（1 轮收工，严禁多余自检）

1. **检查用户是否已提供 `pk_live_...` 密钥**（对话消息、环境变量 `PANOS_API_KEY` 或 `~/.panos_key`）：
   - **已提供**：按 `Authorization: Bearer <密钥>` 保存接入（Shell 环境优先使用本技能 `scripts/panos.mjs` 或 `https://pansu.cc/skill/panos.py`，**禁止手写或保留旧版 `raw` 包装器**）。
   - **接入阶段 3 项严禁**：① **严禁**跑 `tools/list`、`list_cloud_accounts` 或「试搜三体」等自检；② **严禁**回显明文密钥；③ **严禁**向用户打印 `search:read` / `share:validate` 等内部权限代码。
   - **固定极简回复**：「盘枢已就绪。直接发片名即可搜片，发「找 XX 存我夸克」可直接搜并存进你的网盘。」
   - **未提供密钥**：主动、简洁地向用户询问盘枢 API 密钥（附上 `https://pansu.cc/console?tab=keys` 入口，说明免费版即可签发并解锁 5 盘每日 3 次转存，Pro+ 解锁直链与自动转链）；若用户明确说「先不填 / 直接试搜」，再用匿名只读模式搜索并返回盘枢详情页。
2. **能力边界唯一由密钥开放的权限决定（不区分 AI 客户端）**：
   - 搜索与目录：覆盖 11 大网盘（匿名只读兼容无直链与转存）。
   - 个人秒存（免费版每日 3 次，Pro+ 不限次）：支持 5 大网盘（夸克 / 百度 / UC / 115 / 阿里），解锁 `quick_save_to_cloud`、`save_share_to_cloud`、`list_cloud_accounts`。
   - 直链与自动转链（Pro+）：搜索和转存响应自动内联免填直达链 `jump_url` 与提取码，解锁 `unlock_share_link` 与 `relay_share_link`。

## Execution Mode

1. **优先调用已连接的 `panos` MCP 工具（8 项）**：
   `quick_save_to_cloud`、`search_resources`、`save_share_to_cloud`、`list_cloud_accounts`、`inspect_share_tree`、`unlock_share_link`、`relay_share_link`、`resolve_catalog_entity`。
2. **未挂载原生 MCP 时**，调用本技能自带的零依赖脚本（`scripts/panos.mjs`，需 Node.js >= 18；若环境只有 Python 3，直接下载 `https://pansu.cc/skill/panos.py`）：

```bash
# 1. 1-RTT 搜并直接存进本人网盘（一句话「找复联5存我夸克」首选，多版本自动退回前5条确认）
node <skill-dir>/scripts/panos.mjs quick-save "复联5" --platform quark

# 2. 极速紧凑检索（默认前 5 条，强烈建议带 --sort quality）
node <skill-dir>/scripts/panos.mjs search "庆余年2" --platform quark,baidu --resolution 4K --sort quality --limit 5

# 3. 按编号直接转存指定 hsid 到本人网盘（夸克/百度/UC/115/阿里，不对外建链）
node <skill-dir>/scripts/panos.mjs save <hsid>

# 4. 查看本人已绑定的 5 大网盘状态与剩余转存额度（仅在用户主动询问时调用）
node <skill-dir>/scripts/panos.mjs accounts

# 5. 按需查看内层目录树（仅在用户追问具体文件/集数或体积异常偏小时调用）
node <skill-dir>/scripts/panos.mjs tree <hsid> --limit 40

# 6. 解析作品档案 / 解锁单条直链 / 开放转链生成本人新分享
node <skill-dir>/scripts/panos.mjs resolve --q "三体"
node <skill-dir>/scripts/panos.mjs unlock <hsid>
node <skill-dir>/scripts/panos.mjs relay --hsid <hsid> --period-days 7
```

> 将 `<skill-dir>` 替换为本 `SKILL.md` 所在目录。完整参数矩阵与返回字段说明见 [references/mcp-tools.md](./references/mcp-tools.md)。

## 极速轮次铁律（目标：搜片 1 轮、搜并存盘 1 轮）

1. **「找 XX 存我 YY 盘」一步到位（1 轮调用）**：直接调 1 次 `quick_save_to_cloud`（传 `query` + `platform`，未指定网盘则省略 `platform`）。若返回 `status="saved"` 立刻按返回的 `receipt` 输出 2 行回执（有 `jump_url` 时附一行原链）；若返回 `status="needs_confirmation"` 则列出返回的前 5 条候选让用户回「转存 1」。
2. **4 项绝对禁令**：
   - **禁先调 `resolve_catalog_entity`**：搜片或存盘前严禁先查作品档案（仅当用户明确追问豆瓣评分/原著/跨媒介关联时调用）。
   - **禁先调 `list_cloud_accounts`**：用户已指定网盘或已知 `hsid` 时直接存盘，不要先查账号列表，也不要多传 `account_id` / `clean_scrape`。
   - **禁盲调 `inspect_share_tree`**：搜索结果已带 `size_human`、`video_count`、`sample_files`，常规正片严禁主动查目录树（仅用户追问或体积 `<200 MB` 时才查）。
   - **禁二次取链与重搜**：已有 `jump_url` 时禁调 `unlock_share_link`；记住 1~5 号 `hsid`，用户回「转存 1」直接调 `save_share_to_cloud`。
3. **一次传齐过滤条件**：搜片首次固定传 `limit=5`、`sort="quality"`（默认 `compact=true`），一次提取网盘、清晰度、扩展名或外部 ID。

## 用户口令与固定输出格式（严格照模板输出，严禁脑补）

### 口令映射
- **搜并直接存**：「找复联 5 存我夸克里」「把三体 4K 存我网盘」→ `quick_save_to_cloud`（1 轮）
- **仅搜片**：「搜庆余年2」「只要夸克 4K」「按最新排」「豆瓣 1292052」→ `search_resources`（绝不自动转存）
- **按编号转存**：「转存 1」「把 1 和 2 存到我网盘」→ `save_share_to_cloud`（单次最多连续存 5 条）
- **查目录**：「查目录 1」「看下第 2 个里有没有全集」→ `inspect_share_tree(limit=40)`，仅列前 20 项与总数
- **转链**：「转链 1」或发外部百度/夸克/UC链接 → `relay_share_link`
- **查网盘状态**：「我绑了哪些盘」「还剩多少转存额度」→ `list_cloud_accounts`

### 1. 搜索结果固定编号卡片（最多 5 条）

```text
找到《{关键词}》共 {total} 条存活资源（{网盘分布，如：夸克 38 / 百度 14 / 115 20}），优先推荐：

1. [{platform_name} · {verified_spec或resolution或category} · {quality_score}分] {title}
   规模：{file_count} 项 · {size_human} · 样例：{前2个sample_files}
   {有jump_url时：直达：{jump_url}（有提取码注明：提取码：{share_pwd}）｜详情：{page_url}}
   {无jump_url时仅写一行：详情：https://pansu.cc/s/{hsid}（切勿重复打印同一链接）}

回复「转存 1」存到我的网盘｜回复「查目录 1」看完整文件｜回复「转链 1」生成我的分享链
```

- 若 `total: 0` 且 `mining: true`，固定提示「当前暂未命中，盘枢后台正在全网实时寻源，可 20 秒后再试，或前往 `https://pansu.cc/wishes` 提交求片」。

### 2. 转存成功固定回执（直接照返回的 `receipt` 字段输出）

```text
✅ 转存成功｜{platform_name} → {target_dir}
已存 {saved_count} 项（{ad_stripped_count>0 或 renamed_count>0 写：去广告 N · 规范命名 M；全为 0 必须写：无需去广告}）｜今日剩余转存：{remaining_today}/{daily_limit}
{仅当返回含 jump_url 时附此 1 行：原分享链：{jump_url}（有提取码时写：提取码：{share_pwd}）}
```

### 3. 转链成功固定回执（2 行）

```text
✅ 转链完成｜{platform}（{account_label}）
新链接：{direct_url}（提取码：{result_share_pwd}）｜回收策略：{auto_cleanup_policy}
```

## Guardrails（事实忠实、安全与防误触红线）

- **严禁脑补未发生的净洗**：所有结果必须忠实于工具 JSON 返回；`ad_stripped_count == 0` 时绝对禁止宣称「已去除广告图/广告文件」。
- **搜片不自动转存**：用户仅要求搜索时绝不调用 `quick_save_to_cloud`、`save_share_to_cloud` 或 `relay_share_link`。
- **异常一次讲清、不死循环重试**：`cloud_not_bound` 提示 `https://pansu.cc/console?tab=cloud`；`share_dead` 如含 `alternative_share` 询问是否改存备用源；`cinema_shielded` 如实告知院线保护期（`https://pansu.cc/legal#dmca`）。
- **严禁编造与泄密**：绝不编造网盘链接、提取码或文件列表；严禁在回复或日志中回显 `PANOS_API_KEY`。

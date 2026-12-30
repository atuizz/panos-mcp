#!/usr/bin/env node
/**
 * Self-contained zero-dependency CLI for the panos-search Agent Skill.
 * Calls all 8 live MCP tools on https://pansu.cc/mcp (JSON-RPC 2.0).
 * Requires Node.js >= 18. No external packages needed.
 */

const VERSION = '2.1.0';
const DEFAULT_MCP_URL = 'https://pansu.cc/mcp';
const DEFAULT_TIMEOUT_MS = 60_000;

function getEndpoint() {
  return (process.env.PANOS_MCP_URL || DEFAULT_MCP_URL).trim();
}

function buildHeaders() {
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'User-Agent': `panos-search-skill/${VERSION} (+https://pansu.cc)`,
  };
  const key = (process.env.PANOS_API_KEY || '').trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function callTool(name, args, { raw = false } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(getEndpoint(), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name, arguments: args },
      }),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text);
        if (parsed?.error?.message) msg = `${msg}: ${parsed.error.message}`;
      } catch {
        if (text.trim()) msg = `${msg}: ${text.trim().slice(0, 200)}`;
      }
      throw new Error(msg);
    }
    const resp = JSON.parse(text);
    if (resp?.error) {
      throw new Error(`RPC ${resp.error.code ?? -32000}: ${resp.error.message || 'Unknown error'}`);
    }
    if (raw) {
      process.stdout.write(`${JSON.stringify(resp, null, 2)}\n`);
      return;
    }
    const contentText = resp?.result?.content?.[0]?.text;
    if (typeof contentText === 'string') {
      try {
        process.stdout.write(`${JSON.stringify(JSON.parse(contentText), null, 2)}\n`);
      } catch {
        process.stdout.write(`${contentText}\n`);
      }
    } else {
      process.stdout.write(`${JSON.stringify(resp?.result ?? resp, null, 2)}\n`);
    }
    if (resp?.result?.isError) {
      process.exitCode = 1;
    }
  } finally {
    clearTimeout(timer);
  }
}

function parseFlags(argv) {
  const positional = [];
  const flags = {};
  const boolFlags = new Set(['raw', 'full', 'clean-scrape', 'no-clean-scrape', 'use-credits', 'share-private', 'reuse']);
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok.startsWith('--')) {
      const eq = tok.indexOf('=');
      if (eq !== -1) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      } else {
        const key = tok.slice(2);
        if (boolFlags.has(key)) {
          flags[key] = true;
        } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
          flags[key] = argv[++i];
        } else {
          flags[key] = true;
        }
      }
    } else if (tok === '-p' && argv[i + 1]) {
      flags.platform = argv[++i];
    } else if (tok === '-c' && argv[i + 1]) {
      flags.category = argv[++i];
    } else if (tok === '-n' && argv[i + 1]) {
      flags.limit = argv[++i];
    } else if (tok === '-r' && argv[i + 1]) {
      flags.resolution = argv[++i];
    } else if (tok === '-s' && argv[i + 1]) {
      flags.sort = argv[++i];
    } else {
      positional.push(tok);
    }
  }
  return { positional, flags };
}

function printHelp() {
  process.stdout.write(
    [
      `panos-search skill CLI v${VERSION} — https://pansu.cc/mcp`,
      '',
      'Usage:',
      '  node panos.mjs search [query] [--platform quark,baidu] [--category 动漫]',
      '                 [--resolution 4K|1080P|720P] [--ext flac,epub]',
      '                 [--sort relevance|quality|time|size] [--within 24h|7d|30d|365d]',
      '                 [--scope share|all|file|work] [--limit 5] [--full] [--raw]',
      '                 [--douban-id ID] [--tmdb-id movie:ID] [--imdb-id ttID]',
      '                 [--bgm-id ID] [--entity-id KEY]',
      '  node panos.mjs resolve [--q title] [--douban-id ID] [--tmdb-id ID]',
      '                 [--imdb-id ID] [--bgm-id ID] [--entity-id KEY] [--category CAT]',
      '  node panos.mjs tree <hsid> [--limit 40] [--full] [--raw]',
      '  node panos.mjs unlock <hsid> [--raw]                 (requires share:fetch)',
      '  node panos.mjs accounts [--raw]                      (requires cloud:transfer or relay:write)',
      '  node panos.mjs quick-save [query] [--platform quark] [--resolution 4K]',
      '                 [--category CAT] [--ext EXT] [--douban-id ID] [--tmdb-id ID]',
      '                 [--account-id ID] [--dir-id ID] [--dir-name NAME]',
      '                 [--clean-scrape|--no-clean-scrape] [--use-credits] [--raw]',
      '  node panos.mjs save <hsid> [--account-id ID] [--dir-id ID] [--dir-name NAME]',
      '                 [--clean-scrape|--no-clean-scrape] [--use-credits] [--raw]',
      '  node panos.mjs relay (--hsid ID | --url URL) [--pwd CODE] [--account-id ID]',
      '                 [--period-days 0|1|7|30] [--cleanup none|on_expire|after_hours]',
      '                 [--cleanup-hours N] [--share-private] [--reuse] [--raw]',
      '',
      'Environment:',
      '  PANOS_API_KEY   Optional Bearer key from https://pansu.cc/console',
      `  PANOS_MCP_URL   Optional endpoint override (default: ${DEFAULT_MCP_URL})`,
      '',
    ].join('\n'),
  );
}

function assignIfPresent(target, key, val) {
  if (typeof val === 'string' && val.trim()) {
    target[key] = val.trim();
  }
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
    printHelp();
    return;
  }
  if (cmd === '-v' || cmd === '--version') {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  const { positional, flags } = parseFlags(rest);
  const raw = Boolean(flags.raw);

  if (cmd === 'search') {
    const args = {};
    const query = [flags.query, ...positional].filter((s) => typeof s === 'string' && s.trim()).join(' ').trim();
    if (query) args.query = query;
    assignIfPresent(args, 'platform', flags.platform);
    assignIfPresent(args, 'category', flags.category);
    assignIfPresent(args, 'resolution', flags.resolution);
    assignIfPresent(args, 'ext', flags.ext);
    assignIfPresent(args, 'sort', flags.sort);
    assignIfPresent(args, 'within', flags.within);
    assignIfPresent(args, 'scope', flags.scope);
    assignIfPresent(args, 'douban_id', flags['douban-id'] || flags.douban_id);
    assignIfPresent(args, 'tmdb_id', flags['tmdb-id'] || flags.tmdb_id);
    assignIfPresent(args, 'imdb_id', flags['imdb-id'] || flags.imdb_id);
    assignIfPresent(args, 'bgm_id', flags['bgm-id'] || flags.bgm_id);
    assignIfPresent(args, 'entity_id', flags['entity-id'] || flags.entity_id);
    if (flags.full) args.compact = false;
    if (flags.limit !== undefined) {
      const n = parseInt(String(flags.limit), 10);
      if (Number.isFinite(n)) args.limit = Math.max(1, Math.min(30, n));
    }
    if (!args.query && !args.douban_id && !args.tmdb_id && !args.imdb_id && !args.bgm_id && !args.entity_id) {
      process.stderr.write('Error: provide a search query or at least one canonical ID (--douban-id/--tmdb-id/--imdb-id/--bgm-id/--entity-id).\n');
      process.exit(2);
    }
    await callTool('search_resources', args, { raw });
    return;
  }

  if (cmd === 'resolve') {
    const args = {};
    const q = [flags.q, ...positional].filter((s) => typeof s === 'string' && s.trim()).join(' ').trim();
    if (q) args.q = q;
    assignIfPresent(args, 'category', flags.category);
    assignIfPresent(args, 'douban_id', flags['douban-id'] || flags.douban_id);
    assignIfPresent(args, 'tmdb_id', flags['tmdb-id'] || flags.tmdb_id);
    assignIfPresent(args, 'imdb_id', flags['imdb-id'] || flags.imdb_id);
    assignIfPresent(args, 'bgm_id', flags['bgm-id'] || flags.bgm_id);
    assignIfPresent(args, 'entity_id', flags['entity-id'] || flags.entity_id);
    if (!args.q && !args.douban_id && !args.tmdb_id && !args.imdb_id && !args.bgm_id && !args.entity_id) {
      process.stderr.write('Error: provide --q "<title>" or a canonical ID.\n');
      process.exit(2);
    }
    await callTool('resolve_catalog_entity', args, { raw });
    return;
  }

  if (cmd === 'tree' || cmd === 'inspect') {
    const hsid = (flags.hsid || positional[0] || '').trim();
    if (!hsid) {
      process.stderr.write('Error: missing <hsid>. Usage: node panos.mjs tree <hsid>\n');
      process.exit(2);
    }
    const args = { hsid };
    if (flags.limit !== undefined) {
      const n = parseInt(String(flags.limit), 10);
      if (Number.isFinite(n)) args.limit = Math.max(1, Math.min(200, n));
    }
    if (flags.full) args.compact = false;
    await callTool('inspect_share_tree', args, { raw });
    return;
  }

  if (cmd === 'unlock') {
    const hsid = (flags.hsid || positional[0] || '').trim();
    if (!hsid) {
      process.stderr.write('Error: missing <hsid>. Usage: node panos.mjs unlock <hsid>\n');
      process.exit(2);
    }
    await callTool('unlock_share_link', { hsid }, { raw });
    return;
  }

  if (cmd === 'accounts' || cmd === 'cloud-accounts') {
    await callTool('list_cloud_accounts', {}, { raw });
    return;
  }

  if (cmd === 'quick-save' || cmd === 'quicksave') {
    const args = {};
    const query = [flags.query, ...positional].filter((s) => typeof s === 'string' && s.trim()).join(' ').trim();
    if (query) args.query = query;
    assignIfPresent(args, 'platform', flags.platform);
    assignIfPresent(args, 'category', flags.category);
    assignIfPresent(args, 'resolution', flags.resolution);
    assignIfPresent(args, 'ext', flags.ext);
    assignIfPresent(args, 'douban_id', flags['douban-id'] || flags.douban_id);
    assignIfPresent(args, 'tmdb_id', flags['tmdb-id'] || flags.tmdb_id);
    assignIfPresent(args, 'imdb_id', flags['imdb-id'] || flags.imdb_id);
    assignIfPresent(args, 'bgm_id', flags['bgm-id'] || flags.bgm_id);
    assignIfPresent(args, 'entity_id', flags['entity-id'] || flags.entity_id);
    const accVal = flags['account-id'] ?? flags.account_id;
    if (accVal !== undefined) {
      const id = parseInt(String(accVal), 10);
      if (!Number.isFinite(id) || id <= 0) {
        process.stderr.write('Error: --account-id must be a positive integer.\n');
        process.exit(2);
      }
      args.account_id = id;
    }
    assignIfPresent(args, 'target_dir_id', flags['dir-id'] || flags.target_dir_id);
    assignIfPresent(args, 'target_dir_name', flags['dir-name'] || flags.target_dir_name);
    if (flags['clean-scrape']) args.clean_scrape = true;
    if (flags['no-clean-scrape']) args.clean_scrape = false;
    if (flags['use-credits']) args.use_credits = true;
    if (!args.query && !args.douban_id && !args.tmdb_id && !args.imdb_id && !args.bgm_id && !args.entity_id) {
      process.stderr.write('Error: provide a search query or at least one canonical ID for quick-save.\n');
      process.exit(2);
    }
    await callTool('quick_save_to_cloud', args, { raw });
    return;
  }

  if (cmd === 'save' || cmd === 'transfer') {
    const hsid = (flags.hsid || positional[0] || '').trim();
    if (!hsid) {
      process.stderr.write('Error: missing <hsid>. Usage: node panos.mjs save <hsid>\n');
      process.exit(2);
    }
    const args = { hsid };
    const accVal = flags['account-id'] ?? flags.account_id;
    if (accVal !== undefined) {
      const id = parseInt(String(accVal), 10);
      if (!Number.isFinite(id) || id <= 0) {
        process.stderr.write('Error: --account-id must be a positive integer.\n');
        process.exit(2);
      }
      args.account_id = id;
    }
    assignIfPresent(args, 'target_dir_id', flags['dir-id'] || flags.target_dir_id);
    assignIfPresent(args, 'target_dir_name', flags['dir-name'] || flags.target_dir_name);
    if (flags['clean-scrape']) args.clean_scrape = true;
    if (flags['no-clean-scrape']) args.clean_scrape = false;
    if (flags['use-credits']) args.use_credits = true;
    await callTool('save_share_to_cloud', args, { raw });
    return;
  }

  if (cmd === 'relay') {
    const args = {};
    assignIfPresent(args, 'hsid', flags.hsid);
    assignIfPresent(args, 'url', flags.url || positional[0]);
    assignIfPresent(args, 'pwd', flags.pwd);
    assignIfPresent(args, 'auto_cleanup_policy', flags.cleanup || flags.auto_cleanup_policy);
    const accVal = flags['account-id'] ?? flags.account_id;
    if (accVal !== undefined) {
      const id = parseInt(String(accVal), 10);
      if (Number.isFinite(id) && id > 0) args.account_id = id;
    }
    if (flags['period-days'] !== undefined || flags.period_days !== undefined) {
      const days = parseInt(String(flags['period-days'] ?? flags.period_days), 10);
      if ([0, 1, 7, 30].includes(days)) {
        args.period_days = days;
      } else {
        process.stderr.write('Error: --period-days must be one of 0, 1, 7, 30.\n');
        process.exit(2);
      }
    }
    const hrsVal = flags['cleanup-hours'] ?? flags.auto_cleanup_hours;
    if (hrsVal !== undefined) {
      const hrs = parseInt(String(hrsVal), 10);
      if (Number.isFinite(hrs) && hrs >= 1 && hrs <= 720) args.auto_cleanup_hours = hrs;
    }
    if (flags['share-private']) args.share_private = true;
    if (flags.reuse) args.reuse = true;
    if (!args.hsid && !args.url) {
      process.stderr.write('Error: provide --hsid <hsid> or --url <share-url>.\n');
      process.exit(2);
    }
    await callTool('relay_share_link', args, { raw });
    return;
  }

  process.stderr.write(`Error: unknown command "${cmd}". Run with --help for usage.\n`);
  process.exit(2);
}

main().catch((err) => {
  process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});

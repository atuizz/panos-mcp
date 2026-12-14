#!/usr/bin/env node
/**
 * Self-contained zero-dependency CLI for the panos-search Agent Skill.
 * Calls all 5 live MCP tools on https://pansu.cc/mcp (JSON-RPC 2.0).
 * Requires Node.js >= 18. No external packages needed.
 */

const VERSION = '1.0.0';
const DEFAULT_MCP_URL = 'https://pansu.cc/mcp';
const DEFAULT_TIMEOUT_MS = 20_000;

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
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === '--raw') {
      flags.raw = true;
    } else if (tok.startsWith('--')) {
      const eq = tok.indexOf('=');
      if (eq !== -1) {
        flags[tok.slice(2, eq)] = tok.slice(eq + 1);
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        flags[tok.slice(2)] = argv[++i];
      } else {
        flags[tok.slice(2)] = true;
      }
    } else if (tok === '-p' && argv[i + 1]) {
      flags.platform = argv[++i];
    } else if (tok === '-c' && argv[i + 1]) {
      flags.category = argv[++i];
    } else if (tok === '-n' && argv[i + 1]) {
      flags.limit = argv[++i];
    } else if (tok === '-r' && argv[i + 1]) {
      flags.resolution = argv[++i];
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
      '                 [--scope all|share|file|work] [--limit 10]',
      '                 [--douban-id ID] [--tmdb-id movie:ID] [--imdb-id ttID]',
      '                 [--bgm-id ID] [--entity-id KEY] [--raw]',
      '  node panos.mjs resolve [--q title] [--douban-id ID] [--tmdb-id ID]',
      '                 [--imdb-id ID] [--bgm-id ID] [--entity-id KEY] [--category CAT]',
      '  node panos.mjs tree <hsid> [--raw]',
      '  node panos.mjs unlock <hsid> [--raw]                 (requires PANOS_API_KEY)',
      '  node panos.mjs relay (--hsid ID | --url URL) [--pwd CODE]',
      '                 [--period-days 0|1|7|30] [--cleanup none|on_expire|after_hours]',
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
    assignIfPresent(args, 'scope', flags.scope);
    assignIfPresent(args, 'douban_id', flags['douban-id'] || flags.douban_id);
    assignIfPresent(args, 'tmdb_id', flags['tmdb-id'] || flags.tmdb_id);
    assignIfPresent(args, 'imdb_id', flags['imdb-id'] || flags.imdb_id);
    assignIfPresent(args, 'bgm_id', flags['bgm-id'] || flags.bgm_id);
    assignIfPresent(args, 'entity_id', flags['entity-id'] || flags.entity_id);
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
    await callTool('inspect_share_tree', { hsid }, { raw });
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

  if (cmd === 'relay') {
    const args = {};
    assignIfPresent(args, 'hsid', flags.hsid);
    assignIfPresent(args, 'url', flags.url || positional[0]);
    assignIfPresent(args, 'pwd', flags.pwd);
    assignIfPresent(args, 'auto_cleanup_policy', flags.cleanup || flags.auto_cleanup_policy);
    if (flags['period-days'] !== undefined || flags.period_days !== undefined) {
      const days = parseInt(String(flags['period-days'] ?? flags.period_days), 10);
      if ([0, 1, 7, 30].includes(days)) {
        args.period_days = days;
      } else {
        process.stderr.write('Error: --period-days must be one of 0, 1, 7, 30.\n');
        process.exit(2);
      }
    }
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

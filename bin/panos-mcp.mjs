#!/usr/bin/env node
/**
 * PanOS (盘枢) MCP Stdio-to-HTTP Bridge & Quick CLI
 * Connects stdio-only MCP clients (Claude Desktop, Cline, Zed, etc.) to
 * the live PanOS JSON-RPC 2.0 MCP endpoint at https://pansu.cc/mcp.
 * Zero external dependencies — requires Node.js >= 18.
 */

import readline from 'node:readline';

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
    'User-Agent': `panos-mcp-bridge/${VERSION} (+https://pansu.cc)`,
  };
  const key = (process.env.PANOS_API_KEY || '').trim();
  if (key) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

async function postRPC(payload, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(getEndpoint(), {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (res.status === 202 || res.status === 204) {
      return null;
    }
    const text = await res.text();
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const parsed = JSON.parse(text);
        if (parsed?.error?.message) msg = `${msg}: ${parsed.error.message}`;
      } catch {
        if (text.trim()) msg = `${msg}: ${text.trim().slice(0, 160)}`;
      }
      throw new Error(msg);
    }
    if (!text.trim()) return null;
    return JSON.parse(text);
  } finally {
    clearTimeout(timer);
  }
}

function writeOut(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function runCliSearch(args) {
  const queryParts = [];
  let platform = '';
  let category = '';
  let sort = '';
  let limit = 5;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if ((a === '-p' || a === '--platform') && args[i + 1]) {
      platform = args[++i];
    } else if ((a === '-c' || a === '--category') && args[i + 1]) {
      category = args[++i];
    } else if (a === '--sort' && args[i + 1]) {
      sort = args[++i];
    } else if ((a === '-n' || a === '--limit') && args[i + 1]) {
      limit = Math.max(1, Math.min(30, parseInt(args[++i], 10) || 5));
    } else if (!a.startsWith('-')) {
      queryParts.push(a);
    }
  }
  const query = queryParts.join(' ').trim();
  if (!query) {
    process.stderr.write('Usage: panos-mcp --search "<keyword>" [--platform quark,baidu] [--category 动漫] [--sort quality] [--limit 5]\n');
    process.exit(2);
  }
  const toolArgs = { query, limit };
  if (platform) toolArgs.platform = platform;
  if (category) toolArgs.category = category;
  if (sort) toolArgs.sort = sort;

  const resp = await postRPC({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name: 'search_resources', arguments: toolArgs },
  });
  const text = resp?.result?.content?.[0]?.text;
  if (text) {
    process.stdout.write(`${text}\n`);
  } else {
    process.stdout.write(`${JSON.stringify(resp, null, 2)}\n`);
  }
}

function printHelp() {
  process.stdout.write(
    [
      `panos-mcp v${VERSION} — PanOS (盘枢) MCP Stdio Bridge & CLI`,
      'Homepage: https://pansu.cc  |  Docs: https://pansu.cc/docs',
      '',
      'Usage:',
      '  panos-mcp                         Run as a stdio MCP server (default)',
      '  panos-mcp --search "<keyword>"    Quick search via https://pansu.cc/mcp',
      '  panos-mcp --version               Show version',
      '  panos-mcp --help                  Show this help',
      '',
      'Environment variables:',
      '  PANOS_API_KEY   Optional Bearer API key from https://pansu.cc/console',
      `  PANOS_MCP_URL   Override MCP endpoint (default: ${DEFAULT_MCP_URL})`,
      '',
    ].join('\n'),
  );
}

async function runStdioBridge() {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  // Process sequentially so responses remain cleanly ordered on stdout.
  let chain = Promise.resolve();
  rl.on('line', (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;
    chain = chain.then(async () => {
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        writeOut({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32700, message: 'Parse error: invalid JSON' },
        });
        return;
      }

      const isNotification =
        typeof msg?.method === 'string' &&
        (msg.method.startsWith('notifications/') || msg.id === undefined);

      try {
        const resp = await postRPC(msg);
        if (!isNotification && resp !== null) {
          writeOut(resp);
        }
      } catch (err) {
        if (!isNotification) {
          writeOut({
            jsonrpc: '2.0',
            id: msg?.id ?? null,
            error: {
              code: -32000,
              message: err instanceof Error ? err.message : String(err),
            },
          });
        }
      }
    });
  });

  await new Promise((resolve) => rl.once('close', resolve));
  await chain;
}

const argv = process.argv.slice(2);
if (argv.includes('-h') || argv.includes('--help')) {
  printHelp();
} else if (argv.includes('-v') || argv.includes('--version')) {
  process.stdout.write(`${VERSION}\n`);
} else if (argv[0] === '--search' || argv[0] === '-s') {
  runCliSearch(argv.slice(1)).catch((err) => {
    process.stderr.write(`Error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
} else {
  runStdioBridge().catch((err) => {
    process.stderr.write(`Fatal: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}

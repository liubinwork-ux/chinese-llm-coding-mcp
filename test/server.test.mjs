import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  listChineseLlms,
  estimateCodingAgentCost,
  generateCodingAgentConfig,
  benchmarkLlmEndpoint,
} from '../src/tools.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_PATH = path.join(__dirname, '..', 'bin', 'server.mjs');

test('listChineseLlms returns 16 active models and filters cleanly', () => {
  const all = listChineseLlms();
  assert.equal(all.count, 16);
  assert.equal(all.free_trial.days, 7);
  assert.equal(all.free_trial.max_context_tokens, 32768);
  assert.equal(all.free_trial.max_credits_per_call, 45);

  const fast = listChineseLlms({ tier: 'fast' });
  assert.ok(fast.count >= 4);
  assert.ok(fast.models.some((m) => m.id === 'deepseek-v4.1-flash'));

  const coding = listChineseLlms({ tier: 'coding' });
  assert.ok(coding.models.some((m) => m.id === 'deepseek-v4-pro'));
  assert.ok(coding.models.some((m) => m.id === 'qwen4-max'));
});

test('estimateCodingAgentCost produces deterministic savings and recommends right plan', () => {
  const est = estimateCodingAgentCost({
    turns_per_day: 90,
    workdays: 22,
    flash_pct: 70,
    cache_hit_pct: 75,
    flagship_model: 'deepseek-v4-pro',
    flash_model: 'deepseek-v4.1-flash',
  });
  assert.equal(est.assumptions.total_turns, 1980);
  assert.ok(est.monthly_cost_usd.uncached_single_tier_official > est.monthly_cost_usd.cached_two_tier_official_direct);
  assert.ok(est.monthly_cost_usd.cached_two_tier_official_direct > est.monthly_cost_usd.zichuan_standard_effective);
  assert.ok(est.monthly_cost_usd.savings_vs_uncached_pct > 80);
  assert.equal(est.recommended_plan.price_usd, 19);
});

test('generateCodingAgentConfig supports all 7 tools and rejects unknown provider', () => {
  for (const tool of ['claude-code', 'codex', 'omp', 'opencode', 'cursor', 'cline', 'n8n']) {
    const out = generateCodingAgentConfig({ tool, provider: 'zichuan' });
    assert.equal(out.tool, tool);
    assert.ok(out.config.includes('useleadbrief.com'));
  }
  const codex = generateCodingAgentConfig({ tool: 'codex', provider: 'zichuan' });
  assert.ok(codex.config.includes('wire_api = "responses"'));

  const n8n = generateCodingAgentConfig({ tool: 'n8n', provider: 'zichuan' });
  assert.ok(n8n.config.includes('HTTP 402'));

  assert.throws(() => generateCodingAgentConfig({ tool: 'codex', provider: 'nope' }), /Unsupported provider/);
});

test('benchmarkLlmEndpoint fails gracefully when api_key is missing', async () => {
  const prevOpenAi = process.env.OPENAI_API_KEY;
  const prevZc = process.env.ZICHUAN_API_KEY;
  delete process.env.OPENAI_API_KEY;
  delete process.env.ZICHUAN_API_KEY;
  try {
    const res = await benchmarkLlmEndpoint({});
    assert.equal(res.ok, false);
    assert.equal(res.error, 'missing_api_key');
  } finally {
    if (prevOpenAi) process.env.OPENAI_API_KEY = prevOpenAi;
    if (prevZc) process.env.ZICHUAN_API_KEY = prevZc;
  }
});

test('stdio server completes NDJSON MCP handshake and tools/call', async () => {
  const child = spawn(process.execPath, [SERVER_PATH], { stdio: ['pipe', 'pipe', 'pipe'] });
  const lines = [];
  let buf = '';
  child.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    const parts = buf.split('\n');
    buf = parts.pop() || '';
    for (const p of parts) if (p.trim()) lines.push(JSON.parse(p));
  });

  const send = (obj) => child.stdin.write(`${JSON.stringify(obj)}\n`);
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } });
  send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_chinese_llms', arguments: { tier: 'all' } } });
  send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'estimate_coding_agent_cost', arguments: { turns_per_day: 60 } } });
  send({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'generate_coding_agent_config', arguments: { tool: 'codex', provider: 'zichuan' } } });
  send({ jsonrpc: '2.0', id: 6, method: 'resources/list' });
  send({ jsonrpc: '2.0', id: 7, method: 'prompts/list' });
  child.stdin.end();

  await new Promise((resolve) => child.on('close', resolve));

  assert.equal(lines.length, 7);
  assert.equal(lines[0].result.protocolVersion, '2025-03-26');
  assert.equal(lines[1].result.tools.length, 5);
  assert.ok(lines[1].result.tools.every((t) => t.title && t.annotations && t.annotations.readOnlyHint === true && t.annotations.destructiveHint === false));
  assert.equal(JSON.parse(lines[2].result.content[0].text).count, 16);
  assert.ok(JSON.parse(lines[3].result.content[0].text).monthly_cost_usd.savings_vs_uncached_pct > 50);
  assert.ok(JSON.parse(lines[4].result.content[0].text).config.includes('wire_api = "responses"'));
  assert.deepEqual(lines[5].result.resources, []);
  assert.deepEqual(lines[6].result.prompts, []);
});

test('stdio server supports Content-Length framed MCP handshake (2024-11-05)', async () => {
  const child = spawn(process.execPath, [SERVER_PATH], { stdio: ['pipe', 'pipe', 'pipe'] });
  let outBuf = Buffer.alloc(0);
  child.stdout.on('data', (chunk) => {
    outBuf = Buffer.concat([outBuf, chunk]);
  });

  const sendFramed = (obj) => {
    const body = JSON.stringify(obj);
    child.stdin.write(`Content-Length: ${Buffer.byteLength(body, 'utf8')}\r\n\r\n${body}`);
  };
  sendFramed({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } });
  sendFramed({ jsonrpc: '2.0', id: 2, method: 'ping' });
  child.stdin.end();

  await new Promise((resolve) => child.on('close', resolve));

  const outStr = outBuf.toString('utf8');
  assert.ok(outStr.startsWith('Content-Length:'));
  assert.ok(outStr.includes('"protocolVersion":"2024-11-05"'));
  assert.ok(outStr.includes('"id":2'));
});

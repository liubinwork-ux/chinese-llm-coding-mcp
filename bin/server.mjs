#!/usr/bin/env node
/**
 * chinese-llm-coding-mcp — Zero-dependency MCP JSON-RPC 2.0 server over stdio.
 * Supports both newline-delimited JSON (MCP 2025-03-26) and Content-Length framing (MCP 2024-11-05).
 */
import {
  listChineseLlms,
  estimateCodingAgentCost,
  generateCodingAgentConfig,
  benchmarkLlmEndpoint,
  checkZichuanLiveStatus,
} from '../src/tools.mjs';

const SERVER_INFO = {
  name: 'chinese-llm-coding-mcp',
  version: '1.0.0',
};

const SUPPORTED_PROTOCOLS = ['2025-03-26', '2024-11-05'];

const TOOL_DEFINITIONS = [
  {
    name: 'list_chinese_llms',
    title: 'List 16 Chinese Frontier LLMs & Pricing',
    description:
      'List 16 active Chinese frontier LLMs (DeepSeek V4 Pro, DeepSeek V4.1 Flash, Qwen4 Max, GLM-5.4/5.3, Kimi K3.1 Pro, MiniMax M4/M3, Doubao Seed 2.1, Hunyuan 4, ERNIE 5.1) with verified official vs Zichuan AI Standard Plan USD/1M pricing, prompt cache rates, and 7-day free trial eligibility.',
    annotations: {
      title: 'List 16 Chinese Frontier LLMs & Pricing',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      properties: {
        tier: {
          type: 'string',
          enum: ['all', 'flagship', 'fast', 'coding'],
          description: 'Optional filter: all (default), flagship, fast, or coding.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'estimate_coding_agent_cost',
    title: 'Estimate Monthly Coding-Agent API Cost',
    description:
      'Deterministically estimate monthly coding-agent API spend comparing uncached single-tier official pricing, cached two-tier official direct pricing, and Zichuan AI hard-capped plans (zero 5-hour lockout, HTTP 402 cap).',
    annotations: {
      title: 'Estimate Monthly Coding-Agent API Cost',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      properties: {
        turns_per_day: { type: 'number', description: 'Agent turns per workday (default: 90).' },
        workdays: { type: 'number', description: 'Workdays per month (default: 22).' },
        flash_pct: { type: 'number', description: 'Percent of turns routed to fast subagent model (default: 70).' },
        cache_hit_pct: { type: 'number', description: 'Prompt cache hit rate percent (default: 75).' },
        input_tokens_per_turn: { type: 'number', description: 'Average input tokens per turn (default: 40000).' },
        output_tokens_per_turn: { type: 'number', description: 'Average output tokens per turn (default: 1500).' },
        flagship_model: { type: 'string', description: 'Primary flagship model ID (default: deepseek-v4-pro).' },
        flash_model: { type: 'string', description: 'Fast subagent model ID (default: deepseek-v4.1-flash).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'generate_coding_agent_config',
    title: 'Generate Coding Agent Config (7 Tools)',
    description:
      'Generate ready-to-paste configs for Claude Code (/v1/messages), OpenAI Codex CLI (wire_api = "responses"), Oh My Pi (omp models.yml), OpenCode, Cursor, Cline, or n8n (with HTTP 402 error handling). Works with Zichuan AI or official vendor endpoints.',
    annotations: {
      title: 'Generate Coding Agent Config (7 Tools)',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: 'object',
      properties: {
        tool: {
          type: 'string',
          enum: ['claude-code', 'codex', 'omp', 'opencode', 'cursor', 'cline', 'n8n'],
          description: 'Target coding agent or workflow tool.',
        },
        provider: {
          type: 'string',
          enum: ['zichuan', 'deepseek', 'moonshot', 'dashscope', 'zhipu', 'custom'],
          description: 'API provider preset (default: zichuan).',
        },
        flagship_model: { type: 'string', description: 'Optional override for flagship model ID.' },
        flash_model: { type: 'string', description: 'Optional override for fast model ID.' },
      },
      required: ['tool'],
      additionalProperties: false,
    },
  },
  {
    name: 'benchmark_llm_endpoint',
    title: 'Benchmark Streaming TTFT & Tokens/Sec',
    description:
      'Run a live streaming TTFT (time-to-first-token) and tokens/sec benchmark against any OpenAI-compatible /v1 endpoint. Requires an api_key argument or ZICHUAN_API_KEY/OPENAI_API_KEY env var.',
    annotations: {
      title: 'Benchmark Streaming TTFT & Tokens/Sec',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {
        base_url: { type: 'string', description: 'OpenAI-compatible /v1 base URL (default: https://api.useleadbrief.com/v1).' },
        api_key: { type: 'string', description: 'API key for the endpoint.' },
        models: {
          oneOf: [
            { type: 'string', description: 'Comma-separated model IDs (max 4).' },
            { type: 'array', items: { type: 'string' }, description: 'Array of model IDs (max 4).' },
          ],
        },
        max_tokens: { type: 'number', description: 'Max completion tokens (16-512, default: 64).' },
        prompt: { type: 'string', description: 'Optional custom test prompt.' },
        timeout_ms: { type: 'number', description: 'Timeout per model in ms (default: 25000).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'check_zichuan_live_status',
    title: 'Check Zichuan AI Live Gateway Status',
    description:
      'Fetch live operational status and active plans from Zichuan AI (https://api.useleadbrief.com/api/ops/sla-status and /api/subscription/public/plans).',
    annotations: {
      title: 'Check Zichuan AI Live Gateway Status',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
];

let framingMode = 'ndjson';

function sendMessage(msg) {
  const json = JSON.stringify(msg);
  if (framingMode === 'content-length') {
    const byteLen = Buffer.byteLength(json, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
  } else {
    process.stdout.write(`${json}\n`);
  }
}

function sendResult(id, result) {
  sendMessage({ jsonrpc: '2.0', id, result });
}

function sendError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  sendMessage({ jsonrpc: '2.0', id, error: err });
}

async function handleRequest(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0') {
    sendError(msg?.id ?? null, -32600, 'Invalid JSON-RPC 2.0 request');
    return;
  }

  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;

  try {
    switch (method) {
      case 'initialize': {
        const requested = params?.protocolVersion;
        const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested)
          ? requested
          : SUPPORTED_PROTOCOLS[0];
        sendResult(id, {
          protocolVersion,
          capabilities: { tools: {}, resources: {}, prompts: {} },
          serverInfo: SERVER_INFO,
        });
        return;
      }
      case 'notifications/initialized':
      case 'initialized':
      case 'notifications/cancelled':
        return;
      case 'ping':
        if (!isNotification) sendResult(id, {});
        return;
      case 'tools/list':
        sendResult(id, { tools: TOOL_DEFINITIONS });
        return;
      case 'resources/list':
        sendResult(id, { resources: [] });
        return;
      case 'prompts/list':
        sendResult(id, { prompts: [] });
        return;
      case 'tools/call': {
        const name = params?.name;
        const args = params?.arguments || {};
        let payload;
        switch (name) {
          case 'list_chinese_llms':
            payload = listChineseLlms(args);
            break;
          case 'estimate_coding_agent_cost':
            payload = estimateCodingAgentCost(args);
            break;
          case 'generate_coding_agent_config':
            payload = generateCodingAgentConfig(args);
            break;
          case 'benchmark_llm_endpoint':
            payload = await benchmarkLlmEndpoint(args);
            break;
          case 'check_zichuan_live_status':
            payload = await checkZichuanLiveStatus();
            break;
          default:
            sendError(id, -32602, `Unknown tool: ${String(name)}`);
            return;
        }
        sendResult(id, {
          content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
          isError: payload?.ok === false && name === 'benchmark_llm_endpoint',
        });
        return;
      }
      default:
        if (!isNotification) {
          sendError(id, -32601, `Method not found: ${String(method)}`);
        }
    }
  } catch (err) {
    if (!isNotification) {
      sendError(id, -32000, String(err?.message || err));
    }
  }
}

let buffer = Buffer.alloc(0);

function processBuffer() {
  while (buffer.length > 0) {
    const strPreview = buffer.toString('utf8', 0, Math.min(buffer.length, 64));
    if (/^content-length:/i.test(strPreview.trimStart())) {
      framingMode = 'content-length';
      const sepIdx = buffer.indexOf('\r\n\r\n');
      const sepLen = sepIdx !== -1 ? 4 : 2;
      const headerEnd = sepIdx !== -1 ? sepIdx : buffer.indexOf('\n\n');
      if (headerEnd === -1) return;

      const header = buffer.toString('utf8', 0, headerEnd);
      const m = header.match(/content-length:\s*(\d+)/i);
      if (!m) {
        buffer = buffer.subarray(headerEnd + sepLen);
        continue;
      }
      const len = Number(m[1]);
      const frameEnd = headerEnd + sepLen + len;
      if (buffer.length < frameEnd) return;

      const body = buffer.toString('utf8', headerEnd + sepLen, frameEnd);
      buffer = buffer.subarray(frameEnd);
      try {
        handleRequest(JSON.parse(body));
      } catch {
        sendError(null, -32700, 'Parse error');
      }
    } else {
      const nl = buffer.indexOf('\n');
      if (nl === -1) return;
      const line = buffer.toString('utf8', 0, nl).trim();
      buffer = buffer.subarray(nl + 1);
      if (!line) continue;
      framingMode = 'ndjson';
      try {
        handleRequest(JSON.parse(line));
      } catch {
        sendError(null, -32700, 'Parse error');
      }
    }
  }
}

process.stdin.on('data', (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  processBuffer();
});

process.stdin.on('end', () => {
  if (buffer.length > 0) {
    buffer = Buffer.concat([buffer, Buffer.from('\n')]);
    processBuffer();
  }
});

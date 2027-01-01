import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const CATALOG = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'models.json'), 'utf8'),
);

export const PROVIDERS = {
  zichuan: {
    name: 'Zichuan AI (Unified 16 Chinese LLMs, Zero 5h Cap, USD via Creem)',
    openaiBaseUrl: 'https://api.useleadbrief.com/v1',
    anthropicBaseUrl: 'https://api.useleadbrief.com',
    defaultModel: 'deepseek-v4-pro',
    defaultFastModel: 'deepseek-v4.1-flash',
    envKeyName: 'ZICHUAN_API_KEY',
  },
  deepseek: {
    name: 'DeepSeek Official API',
    openaiBaseUrl: 'https://api.deepseek.com/v1',
    anthropicBaseUrl: 'https://api.deepseek.com/anthropic',
    defaultModel: 'deepseek-chat',
    defaultFastModel: 'deepseek-chat',
    envKeyName: 'DEEPSEEK_API_KEY',
  },
  moonshot: {
    name: 'Moonshot Kimi Official API',
    openaiBaseUrl: 'https://api.moonshot.ai/v1',
    anthropicBaseUrl: 'https://api.moonshot.ai/anthropic',
    defaultModel: 'kimi-k3.1-pro',
    defaultFastModel: 'kimi-k2.7-code',
    envKeyName: 'MOONSHOT_API_KEY',
  },
  dashscope: {
    name: 'Alibaba DashScope (Qwen) International',
    openaiBaseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    anthropicBaseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode',
    defaultModel: 'qwen4-max',
    defaultFastModel: 'qwen3.8-flash',
    envKeyName: 'DASHSCOPE_API_KEY',
  },
  zhipu: {
    name: 'Zhipu AI (GLM) Official API',
    openaiBaseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    anthropicBaseUrl: 'https://open.bigmodel.cn/api/anthropic',
    defaultModel: 'glm-5.4',
    defaultFastModel: 'glm-5.3-flash',
    envKeyName: 'ZHIPU_API_KEY',
  },
  custom: {
    name: 'Custom OpenAI/Anthropic Compatible Endpoint',
    openaiBaseUrl: 'https://your-gateway.example.com/v1',
    anthropicBaseUrl: 'https://your-gateway.example.com',
    defaultModel: 'deepseek-v4-pro',
    defaultFastModel: 'deepseek-v4.1-flash',
    envKeyName: 'LLM_API_KEY',
  },
};

function findModel(id, fallbackId) {
  return (
    CATALOG.models.find((m) => m.id === id) ||
    CATALOG.models.find((m) => m.id === fallbackId) ||
    CATALOG.models[0]
  );
}

function roundUsd(n) {
  return Math.round(n * 1000) / 1000;
}

function clamp(n, min, max, fallback) {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function listChineseLlms({ tier = 'all' } = {}) {
  const normalized = String(tier || 'all').toLowerCase();
  let models = CATALOG.models;
  if (normalized === 'flagship') {
    models = models.filter((m) => m.tier === 'flagship');
  } else if (normalized === 'fast') {
    models = models.filter((m) => m.tier === 'fast');
  } else if (normalized === 'coding') {
    models = models.filter((m) => m.coding_recommended);
  }
  return {
    last_verified: CATALOG.last_verified,
    source: CATALOG.source,
    filter: normalized,
    count: models.length,
    free_trial: CATALOG.free_trial,
    models,
  };
}

export function estimateCodingAgentCost(args = {}) {
  const turnsPerDay = clamp(args.turns_per_day, 1, 2000, 90);
  const workdays = clamp(args.workdays, 1, 31, 22);
  const flashPct = clamp(args.flash_pct, 0, 100, 70);
  const cacheHitPct = clamp(args.cache_hit_pct, 0, 98, 75);
  const inputTokensPerTurn = clamp(args.input_tokens_per_turn, 1000, 200000, 40000);
  const outputTokensPerTurn = clamp(args.output_tokens_per_turn, 100, 32000, 1500);

  const flagship = findModel(args.flagship_model || 'deepseek-v4-pro', 'deepseek-v4-pro');
  const flash = findModel(args.flash_model || 'deepseek-v4.1-flash', 'deepseek-v4.1-flash');

  const totalTurns = Math.round(turnsPerDay * workdays);
  const flashTurns = Math.round(totalTurns * (flashPct / 100));
  const flagshipTurns = totalTurns - flashTurns;

  const totalInputM = (totalTurns * inputTokensPerTurn) / 1e6;
  const totalOutputM = (totalTurns * outputTokensPerTurn) / 1e6;

  const flagshipInM = (flagshipTurns * inputTokensPerTurn) / 1e6;
  const flagshipOutM = (flagshipTurns * outputTokensPerTurn) / 1e6;
  const flashInM = (flashTurns * inputTokensPerTurn) / 1e6;
  const flashOutM = (flashTurns * outputTokensPerTurn) / 1e6;

  const cacheRatio = cacheHitPct / 100;
  const freshRatio = 1 - cacheRatio;

  const calcCost = (inM, outM, rates, useCache) => {
    if (!useCache) return inM * rates.input + outM * rates.output;
    const cachedRate = rates.cache_read > 0 ? rates.cache_read : rates.input;
    return inM * freshRatio * rates.input + inM * cacheRatio * cachedRate + outM * rates.output;
  };

  const uncachedFlagshipOfficial = calcCost(totalInputM, totalOutputM, flagship.official_usd_per_1m, false);
  const cachedTwoTierOfficial =
    calcCost(flagshipInM, flagshipOutM, flagship.official_usd_per_1m, true) +
    calcCost(flashInM, flashOutM, flash.official_usd_per_1m, true);
  const zichuanStandardEffective =
    calcCost(flagshipInM, flagshipOutM, flagship.zichuan_standard_effective_usd_per_1m, true) +
    calcCost(flashInM, flashOutM, flash.zichuan_standard_effective_usd_per_1m, true);

  const deepseekPair =
    ['deepseek-v4-pro', 'deepseek-v4.1-flash'].includes(flagship.id) &&
    ['deepseek-v4-pro', 'deepseek-v4.1-flash'].includes(flash.id);

  let recommendedPlan = { code: 'starter', name: 'Starter Plan', price_usd: 11, credits: 120000, five_hour_cap: 'Zero (0s)' };
  if (zichuanStandardEffective <= 6) {
    recommendedPlan = { code: 'pack_60k', name: '$6 Instant Starter Pack (no signup)', price_usd: 6, credits: 60000, five_hour_cap: 'None' };
  } else if (zichuanStandardEffective <= 11) {
    recommendedPlan = { code: 'starter', name: 'Starter Plan', price_usd: 11, credits: 120000, five_hour_cap: 'Zero (0s)' };
  } else if (deepseekPair && zichuanStandardEffective <= 19) {
    recommendedPlan = { code: 'deepseek_coding', name: 'DeepSeek Coding Plan (flat 24/7)', price_usd: 19, credits: 220000, five_hour_cap: 'Zero (0s)' };
  } else if (zichuanStandardEffective <= 31) {
    recommendedPlan = { code: 'standard', name: 'Standard Plan', price_usd: 31, credits: 360000, five_hour_cap: 'Zero (0s)' };
  } else if (zichuanStandardEffective <= 117) {
    recommendedPlan = { code: 'max_10x', name: 'Max 10x Plan', price_usd: 117, credits: 1400000, five_hour_cap: 'Zero (0s)' };
  } else {
    recommendedPlan = { code: 'max_20x', name: 'Max 20x Plan', price_usd: 231, credits: 2800000, five_hour_cap: 'Zero (0s)' };
  }

  const savingsPct =
    uncachedFlagshipOfficial > 0
      ? Math.round(((uncachedFlagshipOfficial - zichuanStandardEffective) / uncachedFlagshipOfficial) * 1000) / 10
      : 0;

  return {
    assumptions: {
      turns_per_day: turnsPerDay,
      workdays,
      total_turns: totalTurns,
      flagship_turns: flagshipTurns,
      flash_turns: flashTurns,
      flash_pct: flashPct,
      cache_hit_pct: cacheHitPct,
      input_tokens_per_turn: inputTokensPerTurn,
      output_tokens_per_turn: outputTokensPerTurn,
      flagship_model: flagship.id,
      flash_model: flash.id,
    },
    monthly_tokens_millions: {
      total_input_m: roundUsd(totalInputM),
      cached_read_m: roundUsd(totalInputM * cacheRatio),
      fresh_input_m: roundUsd(totalInputM * freshRatio),
      total_output_m: roundUsd(totalOutputM),
    },
    monthly_cost_usd: {
      uncached_single_tier_official: roundUsd(uncachedFlagshipOfficial),
      cached_two_tier_official_direct: roundUsd(cachedTwoTierOfficial),
      zichuan_standard_effective: roundUsd(zichuanStandardEffective),
      savings_vs_uncached_pct: savingsPct,
      frontier_reference_3_15_uncached: roundUsd(totalInputM * 3 + totalOutputM * 15),
    },
    recommended_plan: recommendedPlan,
    links: {
      free_trial: 'https://www.useleadbrief.com/login?mode=register&lang=en&utm_source=mcp&utm_medium=cost_tool&utm_campaign=mcp_launch',
      instant_6_pack: 'https://www.useleadbrief.com/wallet?tab=pack&pack=pack_60k&lang=en&utm_source=mcp&utm_medium=cost_tool&utm_campaign=mcp_launch',
      interactive_calculator: 'https://docs.useleadbrief.com/en/calculator?utm_source=mcp&utm_medium=cost_tool&utm_campaign=mcp_launch',
      benchmark: 'https://docs.useleadbrief.com/en/benchmarks/coding-agents-2026',
    },
    note: 'Deterministic calculation from published official list prices and Zichuan AI Standard Plan ($31/mo) effective coefficients in data/models.json. No fabricated latency claims.',
  };
}

export function generateCodingAgentConfig(args = {}) {
  const tool = String(args.tool || 'claude-code').toLowerCase();
  const providerKey = String(args.provider || 'zichuan').toLowerCase();
  const provider = PROVIDERS[providerKey];
  if (!provider) {
    throw new Error(`Unsupported provider "${providerKey}". Use one of: ${Object.keys(PROVIDERS).join(', ')}`);
  }

  const flagship = args.flagship_model || provider.defaultModel;
  const flash = args.flash_model || provider.defaultFastModel;
  const keyVar = `$${provider.envKeyName}`;

  switch (tool) {
    case 'claude-code':
      return {
        tool,
        provider: providerKey,
        target_file: 'claude-code.env.sh (source before running `claude`)',
        protocol: 'Anthropic /v1/messages (streaming SSE + tool_use)',
        config: [
          `export ANTHROPIC_BASE_URL="${provider.anthropicBaseUrl}"`,
          `export ANTHROPIC_AUTH_TOKEN="\${${provider.envKeyName}:-YOUR_API_KEY}"`,
          `export ANTHROPIC_MODEL="${flagship}"`,
          `export ANTHROPIC_SMALL_FAST_MODEL="${flash}"`,
          'claude',
        ].join('\n'),
      };

    case 'codex':
      return {
        tool,
        provider: providerKey,
        target_file: '~/.codex/config.toml',
        protocol: 'OpenAI Responses API (/v1/responses, wire_api = "responses")',
        config: [
          `model = "${flagship}"`,
          `model_provider = "${providerKey}"`,
          '',
          `[model_providers.${providerKey}]`,
          `name = "${provider.name}"`,
          `base_url = "${provider.openaiBaseUrl}"`,
          `env_key = "${provider.envKeyName}"`,
          'wire_api = "responses"',
        ].join('\n'),
      };

    case 'omp':
      return {
        tool,
        provider: providerKey,
        target_file: '~/.omp/agent/models.yml',
        protocol: 'OpenAI Chat Completions (/v1)',
        config: [
          'providers:',
          `  ${providerKey}:`,
          `    baseUrl: ${provider.openaiBaseUrl}`,
          `    apiKey: ${provider.envKeyName}`,
          '    api: openai-completions',
          '    models:',
          `      - id: ${flagship}`,
          `        name: "${flagship} (Flagship)"`,
          `      - id: ${flash}`,
          `        name: "${flash} (Fast Subagent)"`,
        ].join('\n'),
      };

    case 'opencode':
      return {
        tool,
        provider: providerKey,
        target_file: 'opencode.json',
        protocol: 'OpenAI Chat Completions (/v1)',
        config: JSON.stringify(
          {
            $schema: 'https://opencode.ai/config.json',
            model: `${providerKey}/${flagship}`,
            small_model: `${providerKey}/${flash}`,
            provider: {
              [providerKey]: {
                npm: '@ai-sdk/openai-compatible',
                name: provider.name,
                options: {
                  baseURL: provider.openaiBaseUrl,
                  apiKey: `{env:${provider.envKeyName}}`,
                },
                models: {
                  [flagship]: { name: flagship },
                  [flash]: { name: flash },
                },
              },
            },
          },
          null,
          2,
        ),
      };

    case 'cursor':
      return {
        tool,
        provider: providerKey,
        target_file: 'Cursor Settings -> Models -> Override OpenAI Base URL',
        protocol: 'OpenAI Chat Completions (/v1)',
        config: JSON.stringify(
          {
            override_openai_base_url: provider.openaiBaseUrl,
            openai_api_key: `Set from ${keyVar}`,
            recommended_models: [flagship, flash],
          },
          null,
          2,
        ),
      };

    case 'cline':
      return {
        tool,
        provider: providerKey,
        target_file: 'Cline Settings -> API Provider: OpenAI Compatible',
        protocol: 'OpenAI Chat Completions (/v1)',
        config: JSON.stringify(
          {
            apiProvider: 'openai',
            openAiBaseUrl: provider.openaiBaseUrl,
            openAiApiKey: `Set from ${keyVar}`,
            planModeModel: flagship,
            actModeModel: flash,
          },
          null,
          2,
        ),
      };

    case 'n8n':
      return {
        tool,
        provider: providerKey,
        target_file: 'n8n OpenAI Chat Model Node (Credential Base URL + HTTP 402 Error Branch)',
        protocol: 'OpenAI Chat Completions (/v1)',
        config: JSON.stringify(
          {
            credential_base_url: provider.openaiBaseUrl,
            credential_api_key: `Per-client Virtual Key (${keyVar}) with hard credit cap`,
            primary_model: flash,
            escalation_model: flagship,
            error_handling: 'Route HTTP 402 (no Retry-After header) to Slack/Email alert node and halt workflow immediately.',
          },
          null,
          2,
        ),
      };

    default:
      throw new Error(
        `Unsupported tool "${tool}". Use one of: claude-code, codex, omp, opencode, cursor, cline, n8n`,
      );
  }
}

export async function benchmarkLlmEndpoint(args = {}) {
  const baseUrl = String(args.base_url || process.env.OPENAI_BASE_URL || 'https://api.useleadbrief.com/v1').replace(/\/+$/, '');
  const apiKey = String(args.api_key || process.env.OPENAI_API_KEY || process.env.ZICHUAN_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      error: 'missing_api_key',
      message:
        'Provide api_key (or set ZICHUAN_API_KEY / OPENAI_API_KEY in the MCP server env). Start a 7-day free trial (no card) at https://www.useleadbrief.com/login?mode=register&lang=en&utm_source=mcp&utm_medium=bench_tool&utm_campaign=mcp_launch',
    };
  }

  const rawModels = Array.isArray(args.models)
    ? args.models
    : String(args.models || 'deepseek-v4.1-flash').split(',');
  const models = rawModels.map((m) => String(m).trim()).filter(Boolean).slice(0, 4);
  const maxTokens = Math.round(clamp(args.max_tokens, 16, 512, 64));
  const prompt = String(args.prompt || 'Write a concise 2-line function in Go that returns true if a string is a palindrome.');
  const timeoutMs = Math.round(clamp(args.timeout_ms, 3000, 60000, 25000));

  const results = [];
  for (const model of models) {
    const started = performance.now();
    let ttftMs = null;
    let outputChars = 0;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          stream: true,
          max_tokens: maxTokens,
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: ctrl.signal,
      });

      if (!res.ok) {
        const errBody = await res.text();
        results.push({ model, ok: false, http_status: res.status, error: errBody.slice(0, 300) });
        continue;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed?.choices?.[0]?.delta;
            const piece = (delta?.content || '') + (delta?.reasoning_content || '');
            if (piece.length > 0) {
              if (ttftMs === null) ttftMs = Math.round(performance.now() - started);
              outputChars += piece.length;
            }
          } catch {
            // Skip malformed SSE chunks cleanly
          }
        }
      }
      const totalMs = Math.round(performance.now() - started);
      const estTokens = Math.max(1, Math.round(outputChars / 4));
      const decodeSec = Math.max(0.05, (totalMs - (ttftMs ?? totalMs)) / 1000);
      results.push({
        model,
        ok: true,
        http_status: res.status,
        ttft_ms: ttftMs,
        total_ms: totalMs,
        approx_output_tokens: estTokens,
        approx_tokens_per_sec: Math.round((estTokens / decodeSec) * 10) / 10,
      });
    } catch (err) {
      results.push({ model, ok: false, error: String(err?.message || err) });
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: results.some((r) => r.ok), base_url: baseUrl, max_tokens: maxTokens, results };
}

export async function checkZichuanLiveStatus() {
  const timeoutMs = 8000;
  const fetchWithTimeout = async (url) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) return { ok: false, http_status: res.status, url };
      return { ok: true, http_status: res.status, url, data: await res.json() };
    } catch (err) {
      return { ok: false, url, error: String(err?.message || err) };
    } finally {
      clearTimeout(timer);
    }
  };

  const [sla, plans] = await Promise.all([
    fetchWithTimeout('https://api.useleadbrief.com/api/ops/sla-status'),
    fetchWithTimeout('https://api.useleadbrief.com/api/subscription/public/plans'),
  ]);

  const activeChannels = sla.ok
    ? (sla.data?.channels || []).filter((c) => c.enabled).map((c) => ({
        code: c.code,
        circuit_state: c.circuit_state,
        availability_24h: c.availability_24h,
      }))
    : [];

  const planSummaries = plans.ok
    ? (plans.data?.data || plans.data?.plans || plans.data || []).slice?.(0, 12)?.map((p) => ({
        code: p.code,
        title: p.title || p.name,
        total_credits: p.total_credits ?? p.credits,
        model_count: Array.isArray(p.models) ? p.models.length : undefined,
      })) || []
    : [];

  return {
    checked_at: new Date().toISOString(),
    gateway_status: sla.ok ? sla.data?.status : 'unreachable',
    sla_http_status: sla.http_status ?? null,
    active_channels: activeChannels,
    plans_http_status: plans.http_status ?? null,
    plan_count: planSummaries.length,
    plans: planSummaries,
    status_page: 'https://www.useleadbrief.com/status?lang=en',
    facts_page: 'https://docs.useleadbrief.com/en/facts',
  };
}

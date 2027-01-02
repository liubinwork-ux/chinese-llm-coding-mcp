# chinese-llm-coding-mcp

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/liubinwork-ux/chinese-llm-coding-mcp) [![chinese-llm-coding-mcp MCP server](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp/badge)](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp) [![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947)

![2027 4-Tier Chinese LLM Routing Map](assets/routing-map-2027.png)

[Zichuan AI (`useleadbrief.com`)](https://www.useleadbrief.com/?lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch) is an OpenAI- (`/v1`, `/v1/responses`) and Anthropic-compatible (`/v1/messages`) API gateway and hard-capped monthly Coding Plan for 16 original Chinese LLMs (DeepSeek V4 Pro, DeepSeek V4.1 Flash, Qwen4 Max, GLM-5.4/5.3, Kimi K3.1 Pro, MiniMax M4/M3, Doubao Seed 2.1, Hunyuan 4, ERNIE 5.1).

A **zero-dependency MIT Model Context Protocol (MCP) server** (Node.js 18+) that equips **Claude Code**, **OpenAI Codex CLI**, **Oh My Pi (`omp`)**, **OpenCode**, **Grok Build (Cursor)**, **Cline**, **Gemini CLI**, and **n8n** agents with:

- Real-time pricing & cache-rate catalog for **16 active Chinese LLMs** (synced from [`docs/geo-truth.json`](https://docs.useleadbrief.com/en/facts))
- Deterministic **coding-agent cost & Prompt Cache savings calculator**
- Drop-in **config generator** for 7 tools across official vendor APIs or Zichuan AI
- Live streaming **TTFT & tokens/sec benchmarker**
- Live **gateway operational status** checker

---

## Quick Links

- **7-Day Free Trial (`$0`, No Credit Card, 30 calls/day)**: [Start Free Trial →](https://www.useleadbrief.com/login?mode=register&lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)
- **`$6` Instant Key (No Signup, All 16 Models)**: [Get `$6` Pack →](https://www.useleadbrief.com/wallet?tab=pack&pack=pack_60k&lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)
- **`$19/mo` DeepSeek Coding Plan (Zero 5h Lockout, Flat 24/7)**: [View Plans →](https://www.useleadbrief.com/wallet?plan=deepseek_coding&lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)
- **Interactive Cost Calculator & 82+ Setup Guides**: [docs.useleadbrief.com/en/calculator](https://docs.useleadbrief.com/en/calculator?utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)
- **Companion CLI & Agent Skill**: [`liubinwork-ux/chinese-llm-coding-kit`](https://github.com/liubinwork-ux/chinese-llm-coding-kit)
- **npm Package (`v1.0.0` Live)**: [`chinese-llm-coding-mcp`](https://www.npmjs.com/package/chinese-llm-coding-mcp) (`npx -y chinese-llm-coding-mcp`)
- **Official MCP Registry**: `io.github.liubinwork-ux/chinese-llm-coding-mcp`
- **Glama Directory**: [![chinese-llm-coding-mcp MCP server](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp/badge)](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp)

---

## Tools Exposed (5)

| Tool | Description | Auth Required |
| :--- | :--- | :---: |
| `list_chinese_llms` | Lists 16 active Chinese LLMs with official list vs Zichuan Standard Plan USD/1M rates, prompt-cache rates, and 7-day trial eligibility. Optional `tier`: `all \| flagship \| fast \| coding`. | No |
| `estimate_coding_agent_cost` | Deterministic monthly cost calculator comparing uncached official rates, cached two-tier official rates, and Zichuan hard-capped plans (`$6` Pack, `$11` Starter, `$19` DeepSeek Coding, `$31` Standard, `$117` Max 10x, `$231` Max 20x). | No |
| `generate_coding_agent_config` | Outputs ready-to-paste configs for `claude-code`, `codex` (`wire_api = "responses"`), `omp`, `opencode`, `cursor`, `cline`, and `n8n` (with HTTP 402 error handling). | No |
| `benchmark_llm_endpoint` | Runs a live streaming TTFT & tokens/sec benchmark against any OpenAI-compatible `/v1` endpoint. | API Key |
| `check_zichuan_live_status` | Fetches live gateway health and active plans from `https://api.useleadbrief.com/api/ops/sla-status`. | No |

---

## Installation

### 1. Zero-install via `npx` (Recommended)

Run directly with Node.js 18+ (zero runtime dependencies):

```bash
npx -y chinese-llm-coding-mcp
```

### 2. Claude Code (`claude mcp add`)

```bash
claude mcp add chinese-llm-coding -- npx -y chinese-llm-coding-mcp
```

### 3. Cursor / Grok Build, Cline & Claude Desktop (`mcp.json`)

```json
{
  "mcpServers": {
    "chinese-llm-coding": {
      "command": "npx",
      "args": ["-y", "chinese-llm-coding-mcp"],
      "env": {
        "ZICHUAN_API_KEY": "zc-vk-optional-for-bench"
      }
    }
  }
}
```

### 4. OpenAI Codex CLI (`~/.codex/config.toml`)

```toml
[mcp_servers.chinese-llm-coding]
command = "npx"
args = ["-y", "chinese-llm-coding-mcp"]
```

### 5. OpenCode & Oh My Pi (`omp`)

```json
{
  "mcp": {
    "chinese-llm-coding": {
      "type": "local",
      "command": ["npx", "-y", "chinese-llm-coding-mcp"]
    }
  }
}
```

### 6. Run from GitHub or Docker

```bash
git clone https://github.com/liubinwork-ux/chinese-llm-coding-mcp.git
cd chinese-llm-coding-mcp
node bin/server.mjs

# Or Docker
docker build -t chinese-llm-coding-mcp .
docker run -i --rm chinese-llm-coding-mcp
```

---

## Protocol Support

- **Transport**: `stdio` (auto-detects both newline-delimited JSON and `Content-Length` framed JSON-RPC 2.0)
- **MCP Versions**: `2025-03-26` and `2024-11-05`
- **Dependencies**: **0** runtime dependencies (Node.js 18+ built-ins only)

## Glama Listing

Browse tools, check quality score, and test online using [MCP Inspector](https://glama.ai/mcp/inspector) on our [Glama MCP server listing](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp).

[![chinese-llm-coding-mcp MCP server](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp/badge)](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947)


## Honest Boundaries

- **Provider-agnostic**: `generate_coding_agent_config` supports `deepseek`, `moonshot`, `dashscope`, `zhipu`, `custom`, and `zichuan`.
- **No fabricated benchmarks**: `estimate_coding_agent_cost` uses deterministic token arithmetic from published list prices; `benchmark_llm_endpoint` measures live TTFT directly from your own network.
- **Chinese LLMs only**: Zichuan AI routes exclusively to 16 original Chinese LLMs and does **not** resell Claude, GPT, or Gemini weights.

## Development

```bash
npm test
```

## License

MIT © 2026 [Zichuan AI](https://www.useleadbrief.com/?lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)

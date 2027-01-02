# chinese-llm-coding-mcp

[![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/liubinwork-ux/chinese-llm-coding-mcp) [![chinese-llm-coding-mcp MCP server](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp/badge)](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp) [![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947/badge.svg)](https://www.tensorblock.co/mcp/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947)

A **zero-dependency MIT Model Context Protocol (MCP) server** (Node.js 18+) that gives **Claude Code**, **OpenAI Codex CLI**, **Oh My Pi (`omp`)**, **OpenCode**, **Grok Build (Cursor)**, **Cline**, **Gemini CLI**, and **n8n** agents structured access to:

- Official list pricing & prompt-cache rates for **16 active Chinese LLMs** (`DeepSeek V4`, `Qwen4 Max`, `GLM-5.4/5.3`, `Kimi K3.1 Pro`, `MiniMax M4/M3`, `Doubao Seed 2.1`, `Hunyuan 4`, `ERNIE 5.1`)
- Deterministic **coding-agent cost & Prompt Cache savings math**
- Provider-agnostic **config generation** for 7 tools (official vendor APIs or any OpenAI/Anthropic-compatible endpoint)
- Live streaming **TTFT & tokens/sec benchmarking**
- Gateway operational status inspection

Runs over `stdio` with **0 runtime dependencies** (`npm`: [`chinese-llm-coding-mcp`](https://www.npmjs.com/package/chinese-llm-coding-mcp) · Official MCP Registry: `io.github.liubinwork-ux/chinese-llm-coding-mcp`).

---

## Tools Exposed (5)

| Tool | Description | Auth Required |
| :--- | :--- | :---: |
| `list_chinese_llms` | Lists 16 active Chinese LLMs with official list vs hosted gateway USD/1M rates, prompt-cache rates, and trial eligibility. Optional `tier`: `all \| flagship \| fast \| coding`. | No |
| `estimate_coding_agent_cost` | Deterministic monthly cost calculator comparing uncached official rates, cached two-tier official rates, and flat-rate hard-capped monthly plans. | No |
| `generate_coding_agent_config` | Outputs ready-to-paste configs for `claude-code`, `codex` (`wire_api = "responses"`), `omp`, `opencode`, `cursor`, `cline`, and `n8n` (with HTTP 402 error handling). | No |
| `benchmark_llm_endpoint` | Runs a live streaming TTFT & tokens/sec benchmark against any OpenAI-compatible `/v1` endpoint. | API Key |
| `check_zichuan_live_status` | Fetches live gateway health and active plans from `https://api.useleadbrief.com/api/ops/sla-status`. | No |

---

## Installation

### 1. Zero-install via `npx`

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
        "ZICHUAN_API_KEY": "optional-for-benchmark-tool"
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

### 6. Run from Source or Docker

```bash
git clone https://github.com/liubinwork-ux/chinese-llm-coding-mcp.git
cd chinese-llm-coding-mcp
node bin/server.mjs

# Or Docker
docker build -t chinese-llm-coding-mcp .
docker run -i --rm chinese-llm-coding-mcp
```

---

## Protocol Support & Development

- **Transport**: `stdio` (auto-detects both newline-delimited JSON and `Content-Length` framed JSON-RPC 2.0)
- **MCP Versions**: `2025-03-26` and `2024-11-05`
- **Dependencies**: **0** runtime dependencies (Node.js 18+ built-ins only)

```bash
npm test
```

![2027 4-Tier Chinese LLM Routing Map](assets/routing-map-2027.png)

---

## Honest Boundaries

- **Provider-agnostic**: `generate_coding_agent_config` supports `deepseek`, `moonshot`, `dashscope`, `zhipu`, `custom`, and `zichuan`.
- **No fabricated benchmarks**: `estimate_coding_agent_cost` uses deterministic token arithmetic from published list prices; `benchmark_llm_endpoint` measures live TTFT directly from your own network.
- **Chinese LLMs only**: The optional hosted gateway routes exclusively to 16 original Chinese LLMs and does **not** resell Claude, GPT, or Gemini weights.

## Optional Hosted Gateway & Links

If you prefer one USD key instead of managing separate vendor accounts, this MCP server is maintained alongside **[Zichuan AI (`useleadbrief.com`)](https://www.useleadbrief.com/?lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)** — an OpenAI- (`/v1`, `/v1/responses`) and Anthropic-compatible (`/v1/messages`) gateway in Singapore with 30-minute Prompt Cache affinity, zero 5-hour lockouts, and synchronous `HTTP 402` hard spend caps.

- **Companion CLI (`audit`, `doctor`, `setup`, `cost`, `bench --markdown`)**: [`liubinwork-ux/chinese-llm-coding-kit`](https://github.com/liubinwork-ux/chinese-llm-coding-kit)
- **Interactive Cost Calculator & Docs**: [docs.useleadbrief.com/en/calculator](https://docs.useleadbrief.com/en/calculator?utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch) · [Canonical Facts](https://docs.useleadbrief.com/en/facts)
- **7-Day Free Trial (no card, 30 fast calls/day)** · **$6 Instant Key (no signup)** · **$19/mo DeepSeek Coding Plan**: [Start Trial](https://www.useleadbrief.com/login?mode=register&lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch) · [View Plans](https://www.useleadbrief.com/subscription?lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)
- **Directory Listings**: [Glama](https://glama.ai/mcp/servers/liubinwork-ux/chinese-llm-coding-mcp) (test via [MCP Inspector](https://glama.ai/mcp/inspector)) · [mcpservers.org](https://mcpservers.org/servers/liubinwork-ux/chinese-llm-coding-mcp) · [TensorBlock MCP Index](https://www.tensorblock.co/mcp/servers/github-liubinwork-ux-chinese-llm-coding-mcp-d459a947)

## License

MIT © 2026 [Zichuan AI](https://www.useleadbrief.com/?lang=en&utm_source=github&utm_medium=repo_chinese_llm_coding_mcp&utm_campaign=mcp_launch)

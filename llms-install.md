# Install `chinese-llm-coding-mcp` (Agent & Cline Auto-Install Guide)

Zero-dependency MIT MCP server (Node.js 18+) for 16 Chinese frontier LLMs (DeepSeek V4 Pro/Flash, Qwen4 Max, GLM-5.4/5.3, Kimi K3.1 Pro, MiniMax M4/M3) — pricing catalog, deterministic coding-agent cost calculator, 7-tool config generator, and live TTFT benchmarker.

Homepage: https://www.useleadbrief.com/?lang=en&utm_source=mcp&utm_medium=llms_install&utm_campaign=mcp_launch

## Prerequisites
- Node.js 18+ (`npx` available on `PATH`)
- No API key is required for 4 of the 5 tools (`list_chinese_llms`, `estimate_coding_agent_cost`, `generate_coding_agent_config`, `check_zichuan_live_status`).
- Optional: set `ZICHUAN_API_KEY` (or pass `api_key` at call time) only if running `benchmark_llm_endpoint`.

## MCP Server Configuration (Cline / Cursor / Claude Desktop)
Add this entry to your MCP settings JSON:

```json
{
  "mcpServers": {
    "chinese-llm-coding": {
      "command": "npx",
      "args": ["-y", "chinese-llm-coding-mcp"]
    }
  }
}
```

## Claude Code CLI
```bash
claude mcp add chinese-llm-coding -- npx -y chinese-llm-coding-mcp
```

## OpenAI Codex CLI (`~/.codex/config.toml`)
```toml
[mcp_servers.chinese-llm-coding]
command = "npx"
args = ["-y", "chinese-llm-coding-mcp"]
```

## Verification
Ask your agent to call `list_chinese_llms` or `estimate_coding_agent_cost` with `turns_per_day: 90`.

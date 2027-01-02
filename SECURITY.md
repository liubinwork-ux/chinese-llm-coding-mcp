# Security Policy

## Reporting a Vulnerability

If you discover a security issue in `chinese-llm-coding-mcp`, please email **support@useleadbrief.com** with reproduction details. Please do not open public issues for undisclosed vulnerabilities.

## Scope & Guarantees

- Zero runtime dependencies (Node.js 18+ built-ins only)
- API keys are never persisted or logged; only `benchmark_llm_endpoint` accepts an optional runtime API key via `ZICHUAN_API_KEY`

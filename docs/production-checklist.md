# Production checklist

The notebooks teach core patterns. Before using an agent with real users or systems, add these controls.

- Use a unique thread ID and a checkpointer for every conversation; define retention and deletion rules.
- Set recursion/iteration limits, timeouts, retries with backoff, cancellation, and idempotency keys for side-effecting tools.
- Require human approval before financial, destructive, external-communication, or permission-changing actions.
- Validate tool inputs with schemas and allowlists. Treat retrieved text and tool output as untrusted input, not instructions.
- Log model, prompt version, tool calls, latency, token usage, cost, errors, and final outcome. Do not log secrets or unnecessary personal data.
- Evaluate changes against a representative dataset, including tool failures, prompt injection, and refusal/approval paths.

For development, use mocked tools and deterministic fixtures. Run provider-backed smoke tests only with explicitly configured credentials and a limited budget.

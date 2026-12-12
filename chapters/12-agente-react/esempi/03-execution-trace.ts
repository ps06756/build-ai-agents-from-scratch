/**
 * Read the agent's execution trace from the final state.
 *
 * The state keeps every message of the conversation, so after invoke() you
 * can walk the list and rebuild each step: the status the model wrote, the
 * tool it called with which arguments, and the result it observed.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/12-agente-react/esempi/03-execution-trace.ts
 */
import { HumanMessage } from "@langchain/core/messages";
import { reactAgent } from "./react-agent.ts";
import { printMessage } from "./trace.ts";

const question = "Calculate 15 * 23, then add 100 to the result";

const result = await reactAgent.invoke({ messages: [new HumanMessage(question)] });

console.log("Execution trace:\n");
for (const [index, message] of result.messages.entries()) {
  console.log(`[${index + 1}] ${message.type}`);
  printMessage(message);
  console.log();
}

/**
 * Run the ReAct agent on three questions of growing difficulty:
 *
 * 1. one tool: the weather in Paris
 * 2. two tools in sequence: a search, then a calculation on its result
 * 3. two searches and a calculation that combines them
 *
 * For each question it prints the tools the agent used and the final answer.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/12-agente-react/esempi/02-run-react-agent.ts
 */
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { reactAgent } from "./react-agent.ts";

const questions = [
  "What's the weather like in Paris?",
  "What's the population of Paris, and if each person had 2 pets, how many pets would there be in total?",
  "How tall is the Eiffel Tower, and how long would it take light to travel that distance?",
];

for (const [index, question] of questions.entries()) {
  console.log("=".repeat(60));
  console.log(`Example ${index + 1}: ${question}`);
  console.log("=".repeat(60));

  const result = await reactAgent.invoke({ messages: [new HumanMessage(question)] });

  // Collect the tool calls of every AIMessage, in order.
  const toolCalls = result.messages.flatMap((message) =>
    AIMessage.isInstance(message) ? (message.tool_calls ?? []) : [],
  );

  console.log(`Tools used: ${toolCalls.map((call) => call.name).join(" → ") || "none"}`);
  console.log(`\nFinal answer:\n${result.messages.at(-1)?.text}\n`);
}

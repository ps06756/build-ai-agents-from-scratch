/**
 * Follow the ReAct loop while it runs, one node at a time.
 *
 * With streamMode "updates", stream() yields the update of each node as soon
 * as the node finishes: { reasoning: { messages: [...] } } or
 * { tools: { messages: [...] } }. Printing them shows every step live.
 *
 * recursionLimit caps the number of steps, so an agent that keeps calling
 * tools cannot loop forever.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/12-agente-react/esempi/04-stream-react-loop.ts
 */
import { HumanMessage } from "@langchain/core/messages";
import { GraphRecursionError } from "@langchain/langgraph";
import { reactAgent } from "./react-agent.ts";
import { printMessage } from "./trace.ts";

const question =
  "What's France's GDP, and how many Eiffel Towers could you build with that money " +
  "if each costs 10 million dollars?";

console.log(`Question: ${question}\n`);

try {
  const stream = await reactAgent.stream(
    { messages: [new HumanMessage(question)] },
    // Every node run is one step: 10 steps allow 4 reasoning → tools rounds
    // plus the final answer. The default limit is 25.
    { streamMode: "updates", recursionLimit: 10 },
  );

  for await (const chunk of stream) {
    for (const [nodeName, update] of Object.entries(chunk)) {
      console.log(`--- ${nodeName} ---`);
      for (const message of update.messages ?? []) {
        printMessage(message);
      }
      console.log();
    }
  }
} catch (error) {
  if (error instanceof GraphRecursionError) {
    console.log(`Stopped: the agent did not finish within the step limit.\n${error.message}`);
  } else {
    throw error;
  }
}

/**
 * Stream the agent's execution to see each step as it happens.
 *
 * With streamMode "updates", graph.stream() yields one chunk per node run:
 * { nodeName: updateReturnedByTheNode }.
 *
 * Run with:
 *   npx tsx --env-file=.env chapters/06-tool-calling-automatico/esempi/03-stream-agent.ts
 */
import { BaseMessage } from "@langchain/core/messages";
import { describeMessage, graph } from "./calculator-agent.ts";

const question = "Calculate 100 divided by 4, then add 10 to the result";
console.log(`User: ${question}\n`);

const stream = await graph.stream(
  { messages: [{ role: "user", content: question }] },
  { streamMode: "updates" },
);

let step = 0;
for await (const chunk of stream) {
  // Each chunk has one key: the name of the node that just ran.
  for (const [nodeName, update] of Object.entries(chunk)) {
    step += 1;
    console.log(`Step ${step}: ${nodeName}`);

    // Both nodes return a list of messages. The update type is wider
    // (it also allows a single message or plain objects), so we keep
    // only the real message objects.
    const messages = Array.isArray(update.messages) ? update.messages.filter((message) => BaseMessage.isInstance(message)) : [];

    for (const message of messages) {
      console.log(`  ${describeMessage(message)}`);
    }
    console.log();
  }
}

console.log("The graph looped between chatbot and tools until the model had its answer.");

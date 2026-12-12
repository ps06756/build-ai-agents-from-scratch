/**
 * Single-turn conversation: the user sends one message, the AI replies,
 * and the conversation ends.
 *
 * No history is kept between runs: every run starts from scratch.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/01-introduzione-alla-gen-ai/esempi/01-single-turn-conversation.ts
 */
import { graph } from "./chatbot-graph.ts";

// Print the graph as a Mermaid diagram.
// Paste the output into https://mermaid.live to see it.
console.log("Graph structure:");
console.log((await graph.getGraphAsync()).drawMermaid());

const userMessage = "Hello! Can you introduce yourself?";
console.log(`User: ${userMessage}`);

// The initial state contains a single message from the user.
// A plain { role, content } object is enough: the reducer converts it
// into a HumanMessage.
const result = await graph.invoke({
  messages: [{ role: "user", content: userMessage }],
});

// The final state holds the user message and the AI reply, in this order.
// `.text` returns the text content of a message as a string.
const aiResponse = result.messages[1];
console.log(`\nAssistant: ${aiResponse?.text}`);

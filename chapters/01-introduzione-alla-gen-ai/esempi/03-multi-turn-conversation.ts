/**
 * Multi-turn conversation: the user sends several messages,
 * and the AI can refer to earlier parts of the conversation.
 *
 * The graph keeps no memory between runs. To give the AI short-term memory,
 * this example keeps the history itself and sends all of it at every turn.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/01-introduzione-alla-gen-ai/esempi/03-multi-turn-conversation.ts
 */
import { AIMessage, type BaseMessage, HumanMessage } from "@langchain/core/messages";
import { graph } from "./chatbot-graph.ts";

const turns = [
  "My name is Alice. What's the capital of France?",
  // Does the AI remember the name?
  "What's my name?",
  // Does the AI remember the capital?
  "What capital did you tell me about earlier?",
];

// The conversation history, kept between turns.
let messages: BaseMessage[] = [];

for (const [index, userMessage] of turns.entries()) {
  console.log(`TURN ${index + 1}`);
  console.log(`User: ${userMessage}`);

  // Send the whole history plus the new user message.
  // The final state contains the history, the new message and the AI reply:
  // it becomes the history for the next turn.
  const result = await graph.invoke({
    messages: [...messages, new HumanMessage(userMessage)],
  });
  messages = result.messages;

  console.log(`Assistant: ${messages.at(-1)?.text}\n`);
}

console.log("Conversation summary:");
console.log(`  Total messages: ${messages.length}`);
console.log(`  User messages:  ${messages.filter((m) => HumanMessage.isInstance(m)).length}`);
console.log(`  AI messages:    ${messages.filter((m) => AIMessage.isInstance(m)).length}`);

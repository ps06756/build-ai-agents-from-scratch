/**
 * Streaming: read the output of the graph while it runs,
 * instead of waiting for the final state.
 *
 * 1. streamMode "updates" (the default): one event per node,
 *    with the state update that node returned.
 * 2. streamMode "messages": the LLM reply token by token,
 *    as soon as the model generates it.
 *
 * Needs an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/01-introduzione-alla-gen-ai/esempi/02-stream-response.ts
 */
import { BaseMessage } from "@langchain/core/messages";
import { graph } from "./chatbot-graph.ts";

// ---------------------------------------------------------------------------
// 1. Stream the node updates
// ---------------------------------------------------------------------------

console.log('streamMode "updates": one event per node\n');

// Each event maps a node name to the update it returned,
// for example { chatbot: { messages: [AIMessage] } }.
for await (const event of await graph.stream({
  messages: [{ role: "user", content: "Tell me a short joke!" }],
})) {
  for (const [node, update] of Object.entries(event)) {
    // The update type also allows a single message or an Overwrite value,
    // so check that we have an array of messages before reading it.
    const lastMessage = Array.isArray(update.messages) ? update.messages.at(-1) : undefined;
    if (BaseMessage.isInstance(lastMessage)) {
      console.log(`[${node}] Assistant: ${lastMessage.text}`);
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Stream the LLM tokens
// ---------------------------------------------------------------------------

console.log('\nstreamMode "messages": token by token\n');

// Each event is a [messageChunk, metadata] pair.
// metadata.langgraph_node tells which node produced the chunk.
process.stdout.write("Assistant: ");
for await (const [chunk, metadata] of await graph.stream(
  { messages: [{ role: "user", content: "Tell me another short joke!" }] },
  { streamMode: "messages" },
)) {
  if (metadata.langgraph_node === "chatbot") {
    process.stdout.write(chunk.text);
  }
}
process.stdout.write("\n");

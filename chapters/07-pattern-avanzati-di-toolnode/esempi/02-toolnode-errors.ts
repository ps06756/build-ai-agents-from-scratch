/**
 * How the prebuilt ToolNode handles tool errors.
 *
 * ToolNode catches errors by default (`handleToolErrors: true`) and turns
 * each one into a ToolMessage with `status: "error"`. With
 * `handleToolErrors: false` the error propagates and stops the graph.
 *
 * No model is involved: the AIMessage with the tool calls is built by hand.
 *
 * Run with:
 *   npx tsx chapters/07-pattern-avanzati-di-toolnode/esempi/02-toolnode-errors.ts
 */
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { errorProneTools } from "./error-prone-tools.ts";

// Four tool calls: one succeeds, three fail in different ways.
const aiMessage = new AIMessage({
  content: "",
  tool_calls: [
    // Succeeds
    { name: "divide_numbers", args: { a: 10, b: 4 }, id: "call_1", type: "tool_call" },
    // The tool throws an error
    { name: "divide_numbers", args: { a: 10, b: 0 }, id: "call_2", type: "tool_call" },
    // The arguments don't match the Zod schema
    { name: "divide_numbers", args: { a: "ten", b: 2 }, id: "call_3", type: "tool_call" },
    // The tool doesn't exist
    { name: "send_email", args: { to: "team@example.com" }, id: "call_4", type: "tool_call" },
  ],
});

// ---------------------------------------------------------------------------
// Default behavior: errors become ToolMessages
// ---------------------------------------------------------------------------

console.log("=".repeat(60));
console.log("ToolNode with handleToolErrors: true (the default)");
console.log("=".repeat(60));

const toolNode = new ToolNode(errorProneTools);
const result: { messages: ToolMessage[] } = await toolNode.invoke({ messages: [aiMessage] });

for (const message of result.messages) {
  console.log(`\n[${message.tool_call_id}] ${message.name} → status: ${message.status}`);
  console.log(message.content);
}

// ---------------------------------------------------------------------------
// handleToolErrors: false → the error stops the node
// ---------------------------------------------------------------------------

console.log("\n" + "=".repeat(60));
console.log("ToolNode with handleToolErrors: false");
console.log("=".repeat(60));

const strictToolNode = new ToolNode(errorProneTools, { handleToolErrors: false });
const failingCall = new AIMessage({
  content: "",
  tool_calls: [{ name: "fetch_data", args: { source: "unavailable" }, id: "call_5", type: "tool_call" }],
});

try {
  await strictToolNode.invoke({ messages: [failingCall] });
} catch (error) {
  if (error instanceof Error) {
    console.log(`\nThe node threw ${error.name}: ${error.message}`);
  }
}

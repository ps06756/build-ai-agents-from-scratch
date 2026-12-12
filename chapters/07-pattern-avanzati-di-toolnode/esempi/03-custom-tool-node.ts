/**
 * A custom tool-execution node inside a graph.
 *
 *   START → tools → END
 *
 * The graph has a single node: the safe tool node from safe-tool-node.ts.
 * The input already contains an AIMessage with tool calls, built by hand,
 * so the example runs without a model.
 *
 * Run with:
 *   npx tsx chapters/07-pattern-avanzati-di-toolnode/esempi/03-custom-tool-node.ts
 */
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { errorProneTools } from "./error-prone-tools.ts";
import { createSafeToolNode } from "./safe-tool-node.ts";

const graph = new StateGraph(MessagesAnnotation)
  .addNode("tools", createSafeToolNode(errorProneTools))
  .addEdge(START, "tools")
  .addEdge("tools", END)
  .compile();

// The AIMessage a model could return for this request.
const aiMessage = new AIMessage({
  content: "",
  tool_calls: [
    { name: "fetch_data", args: { source: "sales_db" }, id: "call_1", type: "tool_call" },
    { name: "fetch_data", args: { source: "unavailable" }, id: "call_2", type: "tool_call" },
    { name: "divide_numbers", args: { a: 10, b: 0 }, id: "call_3", type: "tool_call" },
    { name: "multiply_numbers", args: { a: 10, b: 2 }, id: "call_4", type: "tool_call" },
  ],
});

const result = await graph.invoke({
  messages: [new HumanMessage("Fetch sales_db and unavailable, then divide 10 by 0 and multiply 10 by 2."), aiMessage],
});

console.log("\nMessages in the final state:");
for (const message of result.messages) {
  console.log(`  ${message.type}: ${message.content || "(tool calls only)"}`);
}

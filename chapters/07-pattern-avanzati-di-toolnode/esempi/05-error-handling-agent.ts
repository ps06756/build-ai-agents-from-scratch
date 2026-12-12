/**
 * Pattern 2: an agent with a custom, error-safe tool node.
 *
 *   START → chatbot → [CONDITIONAL]
 *                       ├─→ tools → chatbot (loop)
 *                       └─→ END
 *
 * The "tools" node is the safe tool node from safe-tool-node.ts. When a tool
 * fails, the model receives the error as a ToolMessage and explains it.
 *
 * Requires an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/07-pattern-avanzati-di-toolnode/esempi/05-error-handling-agent.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage } from "@langchain/core/messages";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { toolsCondition } from "@langchain/langgraph/prebuilt";
import { errorProneTools } from "./error-prone-tools.ts";
import { createSafeToolNode } from "./safe-tool-node.ts";

type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
const llmWithTools = llm.bindTools(errorProneTools);

async function chatbot(state: State): Promise<Update> {
  return { messages: [await llmWithTools.invoke(state.messages)] };
}

const errorGraph = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  .addNode("tools", createSafeToolNode(errorProneTools))
  .addEdge(START, "chatbot")
  // toolsCondition returns "tools" if the last message has tool calls, END otherwise.
  .addConditionalEdges("chatbot", toolsCondition, ["tools", END])
  .addEdge("tools", "chatbot")
  .compile();

const result = await errorGraph.invoke({
  messages: [new HumanMessage("Divide 10 by 0, then tell me what happened.")],
});

console.log("\nFinal response:");
console.log(result.messages.at(-1)?.text);

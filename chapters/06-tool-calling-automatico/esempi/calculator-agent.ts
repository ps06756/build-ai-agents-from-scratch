/**
 * The calculator agent: a graph that calls the tools by itself.
 *
 *   START → chatbot → [CONDITIONAL: toolsCondition]
 *                        ├─→ tools → chatbot   (the agent loop)
 *                        └─→ END
 *
 * This module exports the compiled graph and a helper to print messages.
 * It creates the model when it is imported, so it needs an API key.
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { AIMessage, type BaseMessage, ToolMessage } from "@langchain/core/messages";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { tools } from "./calculator-tools.ts";

type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;

// ---------------------------------------------------------------------------
// Step 1: The model, with the tools bound to it
// ---------------------------------------------------------------------------

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// bindTools sends the tool schemas to the model with every request.
// The model can then answer with text, with tool calls, or with both.
const llmWithTools = llm.bindTools(tools);

// ---------------------------------------------------------------------------
// Step 2: The chatbot node
// ---------------------------------------------------------------------------

/**
 * Call the model with the whole conversation.
 *
 * The model either answers directly (no tool calls)
 * or asks for one or more tools (the AIMessage has tool_calls).
 */
async function chatbot(state: State): Promise<Update> {
  const response = await llmWithTools.invoke(state.messages);
  return { messages: [response] };
}

// ---------------------------------------------------------------------------
// Step 3: The graph
// ---------------------------------------------------------------------------

export const graph = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  // ToolNode runs every tool call in the last AIMessage
  // and adds one ToolMessage per call to the state.
  .addNode("tools", new ToolNode(tools))
  .addEdge(START, "chatbot")
  // toolsCondition returns "tools" if the last message has tool calls,
  // END otherwise. That is why the tool node must be called "tools".
  .addConditionalEdges("chatbot", toolsCondition, ["tools", END])
  // After the tools, go back to the model: this edge closes the loop.
  .addEdge("tools", "chatbot")
  .compile();

// ---------------------------------------------------------------------------
// Helper: describe a message on one line
// ---------------------------------------------------------------------------

/** Return a short, readable description of a message. */
export function describeMessage(message: BaseMessage): string {
  if (AIMessage.isInstance(message) && message.tool_calls?.length) {
    const calls = message.tool_calls.map((call) => `${call.name}(${JSON.stringify(call.args)})`);
    return `[ai] calls ${calls.join(", ")}`;
  }
  if (ToolMessage.isInstance(message)) {
    return `[tool] ${message.name} → ${message.text}`;
  }
  return `[${message.type}] ${message.text}`;
}

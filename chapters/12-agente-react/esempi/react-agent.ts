/**
 * The ReAct agent: a reasoning node and a tool node in a loop.
 *
 *   START → reasoning → [CONDITIONAL]
 *               ↑          ├─→ tools ─┐  (the model asked for tools)
 *               │          └─→ END       (the model gave the final answer)
 *               └─────────────────────┘
 *
 * This module only builds and exports the graph; it runs nothing when imported.
 * Creating the model needs ANTHROPIC_API_KEY, so import it from the examples
 * started with --env-file=.env.
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { AIMessage, SystemMessage } from "@langchain/core/messages";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { tools } from "./tools.ts";

// ---------------------------------------------------------------------------
// State: the conversation is the agent's whole memory
// ---------------------------------------------------------------------------

// MessagesAnnotation has a single field, messages, whose reducer appends
// every new message to the list. The list holds:
// - HumanMessage: the user's question
// - AIMessage: the model's text and tool calls
// - ToolMessage: the tool results (the observations)
type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;

// ---------------------------------------------------------------------------
// Reasoning node: the model decides the next step
// ---------------------------------------------------------------------------

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// bindTools sends the tools' names, descriptions and schemas with every call.
const llmWithTools = llm.bindTools(tools);

const SYSTEM_PROMPT = `You are a helpful research assistant that solves problems step by step with tools.

For each user question:
1. Decide what information you still need.
2. If a tool can provide it, call the tool. Before each tool call, write one short sentence for the user saying what you are about to check.
3. Read the tool result and decide whether you need another step.
4. When you have everything you need, give the final answer.

Use the calculator for every calculation. If a tool returns an error, fix the input and try again.
Don't make unnecessary tool calls.`;

/**
 * Call the model with the whole conversation so far.
 *
 * The response is either an AIMessage with tool calls (the agent wants to act)
 * or an AIMessage with only text (the final answer). The system message is
 * added on every call and never saved in the state.
 */
async function reasoning(state: State): Promise<Update> {
  const response = await llmWithTools.invoke([new SystemMessage(SYSTEM_PROMPT), ...state.messages]);
  return { messages: [response] };
}

// ---------------------------------------------------------------------------
// Tool node: runs the tool calls of the last AIMessage
// ---------------------------------------------------------------------------

// ToolNode runs every tool call in the last AIMessage and returns one
// ToolMessage per call. If a tool throws, it turns the error into a
// ToolMessage too, so the model sees it.
const toolNode = new ToolNode(tools);

// ---------------------------------------------------------------------------
// Routing: keep looping while the model asks for tools
// ---------------------------------------------------------------------------

function shouldContinue(state: State): "tools" | typeof END {
  const lastMessage = state.messages.at(-1);
  if (lastMessage !== undefined && AIMessage.isInstance(lastMessage) && (lastMessage.tool_calls?.length ?? 0) > 0) {
    return "tools";
  }
  return END;
}

// ---------------------------------------------------------------------------
// The graph
// ---------------------------------------------------------------------------

export const reactAgent = new StateGraph(MessagesAnnotation)
  .addNode("reasoning", reasoning)
  .addNode("tools", toolNode)
  .addEdge(START, "reasoning")
  .addConditionalEdges("reasoning", shouldContinue, ["tools", END])
  // After the tools, always go back to reasoning: this edge closes the loop
  // Reason → Act → Observe → Reason → ...
  .addEdge("tools", "reasoning")
  .compile();

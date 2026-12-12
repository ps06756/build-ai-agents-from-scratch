/**
 * Pattern 1: multiple ToolNodes, one per tool category.
 *
 * A research assistant with search tools and analysis tools. Each category
 * has its own ToolNode, and a routing function picks the right one based on
 * the tools the model called.
 *
 *   START → chatbot → [CONDITIONAL]
 *                       ├─→ search_tools   → chatbot (loop)
 *                       ├─→ analysis_tools → chatbot (loop)
 *                       └─→ END
 *
 * Requires an Anthropic API key. Run with:
 *   npx tsx --env-file=.env chapters/07-pattern-avanzati-di-toolnode/esempi/04-multiple-toolnodes.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { END, MessagesAnnotation, START, StateGraph } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { z } from "zod";

type State = typeof MessagesAnnotation.State;
type Update = typeof MessagesAnnotation.Update;

// ---------------------------------------------------------------------------
// Search tools (mock implementations)
// ---------------------------------------------------------------------------

const webSearch = tool(
  ({ query }) => {
    console.log(`[web_search] Searching for: ${query}`);
    return `Found 3 results about '${query}': Result 1, Result 2, Result 3`;
  },
  {
    name: "web_search",
    description: "Search the web for information.",
    schema: z.object({ query: z.string().describe("Search query string") }),
  },
);

const getArticle = tool(
  ({ url }) => {
    console.log(`[get_article] Fetching: ${url}`);
    return `Article content from ${url}: This is a detailed article about the topic...`;
  },
  {
    name: "get_article",
    description: "Fetch and return article content from a URL.",
    schema: z.object({ url: z.string().describe("Article URL") }),
  },
);

// ---------------------------------------------------------------------------
// Analysis tools (mock implementations)
// ---------------------------------------------------------------------------

const summarizeText = tool(
  ({ text }) => {
    console.log(`[summarize_text] Summarizing ${text.length} characters`);
    return "Summary: The text discusses important topics including key points 1, 2 and 3.";
  },
  {
    name: "summarize_text",
    description: "Summarize a long text into key points.",
    schema: z.object({ text: z.string().describe("Text to summarize") }),
  },
);

const extractFacts = tool(
  ({ text }) => {
    console.log(`[extract_facts] Extracting facts from ${text.length} characters`);
    return "Extracted facts: Fact 1, Fact 2, Fact 3";
  },
  {
    name: "extract_facts",
    description: "Extract key facts from a text.",
    schema: z.object({ text: z.string().describe("Text to analyze") }),
  },
);

const searchTools = [webSearch, getArticle];
const analysisTools = [summarizeText, extractFacts];

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
// The model sees all the tools: the split into categories only matters to the graph.
const llmWithTools = llm.bindTools([...searchTools, ...analysisTools]);

async function chatbot(state: State): Promise<Update> {
  return { messages: [await llmWithTools.invoke(state.messages)] };
}

// ---------------------------------------------------------------------------
// Routing: pick the ToolNode based on the tools that were called
// ---------------------------------------------------------------------------

const searchToolNames = new Set<string>(searchTools.map((t) => t.name));
const analysisToolNames = new Set<string>(analysisTools.map((t) => t.name));

function routeTools(state: State): "search_tools" | "analysis_tools" | typeof END {
  const lastMessage = state.messages.at(-1);

  // No tool calls: the model has given its final answer
  if (!lastMessage || !AIMessage.isInstance(lastMessage) || !lastMessage.tool_calls?.length) {
    return END;
  }

  const toolNames = lastMessage.tool_calls.map((toolCall) => toolCall.name);
  console.log(`[route_tools] Tools called: ${toolNames.join(", ")}`);

  // Search tools win. If the model mixes categories in one turn, search_tools
  // answers the analysis calls with a "not found" error, and the model can call them again.
  if (toolNames.some((name) => searchToolNames.has(name))) {
    console.log("[route_tools] Routing to search_tools");
    return "search_tools";
  }
  if (toolNames.some((name) => analysisToolNames.has(name))) {
    console.log("[route_tools] Routing to analysis_tools");
    return "analysis_tools";
  }
  return END;
}

// ---------------------------------------------------------------------------
// Graph: two ToolNodes, both looping back to the chatbot
// ---------------------------------------------------------------------------

const researchGraph = new StateGraph(MessagesAnnotation)
  .addNode("chatbot", chatbot)
  .addNode("search_tools", new ToolNode(searchTools))
  .addNode("analysis_tools", new ToolNode(analysisTools))
  .addEdge(START, "chatbot")
  .addConditionalEdges("chatbot", routeTools, ["search_tools", "analysis_tools", END])
  .addEdge("search_tools", "chatbot")
  .addEdge("analysis_tools", "chatbot")
  .compile();

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

const result = await researchGraph.invoke({
  messages: [new HumanMessage("Search for information about quantum computing, then summarize what you find.")],
});

console.log("\nFinal response:");
console.log(result.messages.at(-1)?.text);
console.log(`\nTotal messages exchanged: ${result.messages.length}`);

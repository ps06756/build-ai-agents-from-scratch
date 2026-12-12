/**
 * What ToolNode does under the hood.
 *
 * The example runs the same tool calls twice: once with a hand-written
 * tool-execution function (the Chapter 5 way) and once with the prebuilt
 * ToolNode (the Chapter 6 way). No model is involved: the AIMessage with
 * the tool calls is built by hand, exactly as a model would return it.
 *
 * Run with:
 *   npx tsx chapters/07-pattern-avanzati-di-toolnode/esempi/01-toolnode-internals.ts
 */
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import { tool, type StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { z } from "zod";

type State = typeof MessagesAnnotation.State;

const getWeather = tool(({ city }) => `Weather in ${city}: Sunny, 22°C`, {
  name: "get_weather",
  description: "Get the current weather for a city.",
  schema: z.object({
    city: z.string().describe("Name of the city"),
  }),
});

// ---------------------------------------------------------------------------
// Manual execution: what ToolNode does for you
// ---------------------------------------------------------------------------

async function manualToolExecution(state: State): Promise<{ messages: ToolMessage[] }> {
  // 1. Look at the last message
  const lastMessage = state.messages.at(-1);

  // 2. No tool calls: nothing to do
  if (!lastMessage || !AIMessage.isInstance(lastMessage) || !lastMessage.tool_calls?.length) {
    return { messages: [] };
  }

  // 3. Map tool names to tools
  const toolsByName = new Map<string, StructuredToolInterface>([[getWeather.name, getWeather]]);

  // 4. Execute each tool call and wrap the result in a ToolMessage
  const toolMessages: ToolMessage[] = [];
  for (const toolCall of lastMessage.tool_calls) {
    const selectedTool = toolsByName.get(toolCall.name);
    if (!selectedTool) {
      throw new Error(`Unknown tool: ${toolCall.name}`);
    }
    const result = await selectedTool.invoke(toolCall.args);
    toolMessages.push(
      new ToolMessage({
        content: typeof result === "string" ? result : JSON.stringify(result),
        name: toolCall.name,
        tool_call_id: toolCall.id ?? "",
      }),
    );
  }

  // 5. Return the state update
  return { messages: toolMessages };
}

// ---------------------------------------------------------------------------
// ToolNode: the same thing in one line
// ---------------------------------------------------------------------------

const toolNode = new ToolNode([getWeather]);

// ---------------------------------------------------------------------------
// Run both on the same input
// ---------------------------------------------------------------------------

// This is what a model returns when it decides to call tools:
// an AIMessage with a `tool_calls` list. Here we build it by hand.
const aiMessage = new AIMessage({
  content: "",
  tool_calls: [
    { name: "get_weather", args: { city: "Rome" }, id: "call_1", type: "tool_call" },
    { name: "get_weather", args: { city: "Milan" }, id: "call_2", type: "tool_call" },
  ],
});

function printToolMessages(title: string, messages: ToolMessage[]): void {
  console.log(title);
  for (const message of messages) {
    console.log(`  [${message.tool_call_id}] ${message.name}: ${message.content}`);
  }
}

const manualResult = await manualToolExecution({ messages: [aiMessage] });
printToolMessages("Manual execution:", manualResult.messages);

// ToolNode returns { messages: ToolMessage[] } when it receives a state object.
const toolNodeResult: { messages: ToolMessage[] } = await toolNode.invoke({ messages: [aiMessage] });
printToolMessages("ToolNode:", toolNodeResult.messages);

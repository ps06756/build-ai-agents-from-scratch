/**
 * The two building blocks of the agent loop, without a model:
 *
 *   1. ToolNode runs the tool calls found in the last AIMessage.
 *   2. The routing function reads the last message and chooses
 *      between "tools" and END.
 *
 * Here we write the AIMessages by hand, playing the part of the model.
 * That is why this example does not need an API key.
 *
 * Run with:
 *   npx tsx chapters/06-tool-calling-automatico/esempi/01-tool-node.ts
 */
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { END, MessagesAnnotation } from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { tools } from "./calculator-tools.ts";

type State = typeof MessagesAnnotation.State;

// ---------------------------------------------------------------------------
// Step 1: The available tools
// ---------------------------------------------------------------------------

console.log("Available tools:");
for (const t of tools) {
  console.log(`  - ${t.name}: ${t.description}`);
}

// ---------------------------------------------------------------------------
// Step 2: ToolNode executes the tool calls
// ---------------------------------------------------------------------------

// An AIMessage like the one the model returns when it wants to use tools.
// Each tool call has a name, the arguments and an id.
const aiMessage = new AIMessage({
  content: "",
  tool_calls: [
    { id: "call_1", name: "multiply", args: { a: 25, b: 4 }, type: "tool_call" },
    { id: "call_2", name: "add", args: { a: 10, b: 5 }, type: "tool_call" },
    { id: "call_3", name: "divide", args: { a: 1, b: 0 }, type: "tool_call" },
  ],
});

// The type parameter tells TypeScript what the node receives and returns:
// here, a state with a list of messages.
const toolNode = new ToolNode<State>(tools);
const toolOutput = await toolNode.invoke({
  messages: [new HumanMessage("Some math, please"), aiMessage],
});

console.log("\nToolNode output: one ToolMessage per tool call");
for (const message of toolOutput.messages) {
  if (ToolMessage.isInstance(message)) {
    console.log(`  ${message.tool_call_id} | ${message.name} → ${message.text}`);
  }
}

// ---------------------------------------------------------------------------
// Step 3: The routing function
// ---------------------------------------------------------------------------

/**
 * Decide what happens after the chatbot node.
 *
 * If the last message is an AIMessage with tool calls, go to "tools".
 * Otherwise the model has given its final answer: end the graph.
 */
function routeTools(state: State): "tools" | typeof END {
  const lastMessage = state.messages.at(-1);

  if (lastMessage && AIMessage.isInstance(lastMessage) && lastMessage.tool_calls?.length) {
    return "tools";
  }
  return END;
}

const states: { title: string; state: State }[] = [
  {
    title: "Last message asks for tools",
    state: { messages: [new HumanMessage("What is 25 times 4?"), aiMessage] },
  },
  {
    title: "Last message is a final answer",
    state: {
      messages: [
        new HumanMessage("What is the capital of France?"),
        new AIMessage("The capital of France is Paris."),
      ],
    },
  },
];

console.log("\nRouting decisions:");
for (const { title, state } of states) {
  // toolsCondition, from @langchain/langgraph/prebuilt, does the same check.
  console.log(`  ${title}`);
  console.log(`    routeTools:     ${routeTools(state)}`);
  console.log(`    toolsCondition: ${toolsCondition(state)}`);
}

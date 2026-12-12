/**
 * The complete tool calling loop, run by hand:
 *
 *   1. the user asks a question
 *   2. the model answers with one or more tool calls
 *   3. we run each tool and wrap its result in a ToolMessage
 *   4. we send the whole conversation back to the model
 *   5. the model writes the final answer
 *
 * Requires an Anthropic API key in .env. Run with:
 *   npx tsx --env-file=.env chapters/05-tool-calling-di-base/esempi/06-manual-tool-execution.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { type BaseMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { tools } from "./tools.ts";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });
const llmWithTools = llm.bindTools(tools);

// Look up tools by the name the model uses in its tool calls.
// StructuredToolInterface is the type that all the tools share.
const toolsByName = new Map<string, StructuredToolInterface>(tools.map((t) => [t.name, t]));

// ---------------------------------------------------------------------------
// Step 1: the user asks a question
// ---------------------------------------------------------------------------

const messages: BaseMessage[] = [
  new HumanMessage(
    "I'm planning a trip. The flight costs $450 and the hotel is $120 per night " +
      "for 5 nights. What's my total cost?",
  ),
];
console.log(`User: ${messages[0].text}\n`);

// ---------------------------------------------------------------------------
// Step 2: the model decides whether to use a tool
// ---------------------------------------------------------------------------

const response = await llmWithTools.invoke(messages);
// The AIMessage with the tool calls must stay in the conversation:
// each ToolMessage refers to one of its tool calls.
messages.push(response);

const toolCalls = response.tool_calls ?? [];

if (toolCalls.length === 0) {
  // No tool needed: the first answer is already the final one.
  console.log(`Final answer: ${response.text}`);
} else {
  // -------------------------------------------------------------------------
  // Step 3: run each tool and add its result to the conversation
  // -------------------------------------------------------------------------

  for (const toolCall of toolCalls) {
    console.log(`Calling tool: ${toolCall.name}`);
    console.log(`Arguments: ${JSON.stringify(toolCall.args)}`);

    const selectedTool = toolsByName.get(toolCall.name);
    if (!selectedTool) {
      throw new Error(`Unknown tool: ${toolCall.name}`);
    }

    const result = await selectedTool.invoke(toolCall.args);
    console.log(`Tool result: ${result}\n`);

    messages.push(
      new ToolMessage({
        content: String(result),
        // Links the result to the tool call it answers.
        // Anthropic always sends an ID; the type allows undefined.
        tool_call_id: toolCall.id ?? "",
      }),
    );
  }

  // -------------------------------------------------------------------------
  // Steps 4 and 5: send everything back and get the final answer
  // -------------------------------------------------------------------------

  const finalResponse = await llmWithTools.invoke(messages);
  console.log(`Final answer: ${finalResponse.text}`);
}

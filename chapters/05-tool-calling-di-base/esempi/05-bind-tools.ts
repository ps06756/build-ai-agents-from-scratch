/**
 * Bind the tools to a model and see which tool it decides to call.
 *
 * bindTools() sends the tool definitions with every request.
 * The model does not run any tool: it answers with an AIMessage
 * whose tool_calls field says which tool to call, and with which
 * arguments. Running the tool is up to us (see the next example).
 *
 * Requires an Anthropic API key in .env. Run with:
 *   npx tsx --env-file=.env chapters/05-tool-calling-di-base/esempi/05-bind-tools.ts
 */
import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage } from "@langchain/core/messages";
import { tools } from "./tools.ts";

const llm = new ChatAnthropic({ model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5-5" });

// bindTools() returns a new model object; llm itself is unchanged.
const llmWithTools = llm.bindTools(tools);

console.log("The model can use these tools:");
for (const t of tools) {
  console.log(`  - ${t.name}: ${t.description}`);
}

const question = "What is 15 plus 27?";
const response = await llmWithTools.invoke([new HumanMessage(question)]);

console.log(`\nUser: ${question}`);
console.log("AI content:", JSON.stringify(response.content));

console.log("\nTool calls:");
if (response.tool_calls?.length) {
  for (const toolCall of response.tool_calls) {
    console.log(`  - Tool: ${toolCall.name}`);
    console.log(`    Arguments: ${JSON.stringify(toolCall.args)}`);
    console.log(`    Call ID: ${toolCall.id}`);
  }
} else {
  console.log("  No tool calls made");
}

/**
 * Print a message of the conversation as one step of the ReAct trace.
 *
 *   Status:       the short text the model writes before a tool call
 *   Action:       a tool call, with its arguments
 *   Observation:  a tool result
 *   Final answer: the last AIMessage, without tool calls
 *
 * This module only exports the helper; it runs nothing when imported.
 */
import { AIMessage, type BaseMessage, ToolMessage } from "@langchain/core/messages";

export function printMessage(message: BaseMessage): void {
  // .text joins the text parts of the content. With Claude, an AIMessage that
  // calls a tool has a list of content blocks (text and tool_use), not a string.
  const text = message.text.trim();

  if (AIMessage.isInstance(message)) {
    const toolCalls = message.tool_calls ?? [];
    if (toolCalls.length === 0) {
      console.log(`Final answer: ${text}`);
      return;
    }
    if (text !== "") {
      console.log(`Status: ${text}`);
    }
    for (const call of toolCalls) {
      console.log(`Action: ${call.name}(${JSON.stringify(call.args)})`);
    }
  } else if (ToolMessage.isInstance(message)) {
    console.log(`Observation: ${text}`);
  } else {
    console.log(`Question: ${text}`);
  }
}

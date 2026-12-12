/**
 * A custom tool-execution node, written by hand instead of using ToolNode.
 *
 * It does the same job as ToolNode (read the tool calls, run the tools,
 * return ToolMessages) and adds two things:
 * - it logs every call and every result
 * - it formats errors its own way, keeping the error class name
 *
 * This module only exports the node factory: it runs nothing when imported.
 */
import { AIMessage, ToolMessage } from "@langchain/core/messages";
import type { StructuredToolInterface } from "@langchain/core/tools";
import { MessagesAnnotation } from "@langchain/langgraph";

type State = typeof MessagesAnnotation.State;

/** Build a node that runs the given tools and never throws on a tool error. */
export function createSafeToolNode(tools: StructuredToolInterface[]) {
  const toolsByName = new Map(tools.map((t) => [t.name, t]));

  return async function safeToolNode(state: State): Promise<{ messages: ToolMessage[] }> {
    const lastMessage = state.messages.at(-1);
    if (!lastMessage || !AIMessage.isInstance(lastMessage) || !lastMessage.tool_calls?.length) {
      return { messages: [] };
    }

    const toolMessages: ToolMessage[] = [];

    for (const toolCall of lastMessage.tool_calls) {
      console.log(`[safe_tool_node] Executing ${toolCall.name} with args: ${JSON.stringify(toolCall.args)}`);

      try {
        const selectedTool = toolsByName.get(toolCall.name);
        if (!selectedTool) {
          throw new Error(`Unknown tool "${toolCall.name}". Available tools: ${[...toolsByName.keys()].join(", ")}`);
        }

        const result = await selectedTool.invoke(toolCall.args);
        const content = typeof result === "string" ? result : JSON.stringify(result);
        console.log(`[safe_tool_node] ✅ Success: ${content}`);

        toolMessages.push(new ToolMessage({ content, name: toolCall.name, tool_call_id: toolCall.id ?? "" }));
      } catch (error) {
        // Turn the error into a ToolMessage: the LLM reads it and can try another approach.
        const reason = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
        const content = `Error executing ${toolCall.name}: ${reason}`;
        console.log(`[safe_tool_node] ❌ ${content}`);

        toolMessages.push(
          new ToolMessage({ content, name: toolCall.name, tool_call_id: toolCall.id ?? "", status: "error" }),
        );
      }
    }

    return { messages: toolMessages };
  };
}

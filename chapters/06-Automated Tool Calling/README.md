# Chapter 6: Automated Tool Calling

## What You'll Learn

Chapter 5 taught you how to create tools and manually execute them. But manually checking for tool calls, executing them, and sending results back is tedious and error-prone. This chapter shows you how to automate the entire tool execution process by integrating tools directly into LangGraph workflows.

By the end of this chapter, you'll be able to:
- Understand the agent loop pattern (Think → Act → Think)
- Use the pre-built `ToolNode` for automatic tool execution
- Create conditional edges that route based on tool calls
- Build autonomous agents that use tools without manual intervention
- Implement the classic agent pattern in LangGraph
- Debug and stream agent execution step-by-step

## Key Concepts

### 1. **ToolNode**
A pre-built LangGraph node that automatically:
- Extracts tool calls from the last message
- Executes each tool with provided arguments
- Creates ToolMessage objects with results
- Adds results to the state

```python
tool_node = ToolNode(tools=tools)
```

### 2. **Agent Loop Pattern**
The fundamental pattern for autonomous agents:
```
while not done:
    1. Think: LLM decides what to do
    2. Act: If tools needed, execute them
    3. Loop back to Think with results
    4. Done: LLM has final answer
```

### 3. **Conditional Tool Routing**
Using a routing function to detect if the LLM wants to call tools:
```python
def route_tools(state):
    if last_message.tool_calls:
        return "tools"  # Execute tools
    else:
        return "__end__"  # Done
```

### 4. **Graph Structure for Agents**
```
START → chatbot → [conditional edge]
                      ↓
                 ┌────┴────┐
                 │         │
           tools called   no tools
                 │         │
                 ↓         ↓
               tools      END
                 │
                 └──→ chatbot (loop)
```

The loop between `chatbot` and `tools` enables multi-step reasoning.

### 5. **Automatic vs Manual Tool Calling**

**Manual (Chapter 5):**
```python
response = llm_with_tools.invoke(messages)
if response.tool_calls:
    # Execute tools manually
    # Send results back
    # Call LLM again
```

**Automated (Chapter 6):**
```python
result = graph.invoke({"messages": user_message})
# Everything happens automatically!
```

### 6. **Streaming Agent Execution**
Using `graph.stream()` to observe each step as the agent executes, useful for debugging and understanding the agent's decision-making process.

## Example Workflow

The chapter builds a calculator agent that can:
- Receive math questions from users
- Decide which tools to call (add, multiply, divide)
- Execute tools automatically
- Use results to formulate answers
- Handle multi-step calculations

**Graph Structure:**
```
START → chatbot → [Does LLM want tools?]
                      ├─→ Yes: tools → chatbot (loop)
                      └─→ No: END
```

## Key Innovation

The breakthrough is eliminating manual tool execution:

**Before:**
- Check if LLM called tools
- Find the right tool
- Execute with arguments
- Format results
- Send back to LLM
- Repeat if needed

**After:**
- Just call `graph.invoke()`
- Graph handles everything automatically

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[automated_tool_calling.ipynb](./automated_tool_calling.ipynb)** notebook in this directory.

The notebook includes:
- Step-by-step graph construction with ToolNode
- Conditional routing implementation
- Multiple test examples (simple, multi-step, no tools needed)
- Streaming execution example
- Comparison with manual approach
- Detailed explanation of the agent loop

---

**Previous Chapter**: [Chapter 5 - Simple Tool Calling](../05-Simple%20Tool%20Calling/)
**Next Chapter**: [Chapter 7 - Advanced ToolNode Patterns](../07-Advanced%20ToolNode%20Patterns/) - Master advanced patterns for production-ready agents!

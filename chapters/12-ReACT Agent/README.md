# Chapter 12: ReACT Agent

## What You'll Learn

The **ReACT** (Reasoning + Acting) pattern is one of the most powerful and transparent agentic patterns. It combines the ability to reason about problems with the ability to take actions using tools, creating an iterative loop that can solve complex, multi-step tasks.

By the end of this chapter, you'll be able to:
- Understand how ReACT agents work internally
- Implement a ReACT agent using LangGraph
- Use tools within the ReACT loop
- Make the agent's reasoning visible and debuggable
- Build transparent, explainable AI agents
- Handle multi-step tasks that require reasoning between actions

## What is ReACT?

**ReACT = Reasoning + Acting**

Traditional agents either:
- **Just reason**: Think about the problem but can't take actions
- **Just act**: Execute tools but don't explain their thinking

ReACT combines both by alternating between:
1. **Planning**: LLM determines the next action internally
2. **Acting (Action)**: LLM uses a tool to gather information or perform an action
3. **Observing (Observation)**: LLM receives the result of the action
4. Repeat until the task is complete

## Why ReACT?

### Observable execution
Log a compact, safe execution trace rather than exposing private reasoning:
```
Status: "Retrieving Apple’s current and previous prices"
Action: get_stock_price("AAPL")
Observation: "$178.50"
Action: get_historical_price("AAPL", "yesterday")
Observation: "$175.20"
Final Answer: "Apple stock is up $3.30 (+1.88%) from yesterday"
```

### Explainability
- Tool calls and results form an auditable trace
- Developers can debug the graph without relying on hidden reasoning
- Users can receive a concise rationale when it is useful

### Adaptability
- Agent can adjust based on observations
- Not locked into a fixed plan
- Can handle unexpected results

## The ReACT Loop

```
START
  ↓
THOUGHT: LLM reasons about what to do
  ↓
Need tools?
  ├─→ YES: ACTION (execute tool)
  │         ↓
  │    OBSERVATION (get result)
  │         ↓
  │    Back to THOUGHT (with new info)
  │
  └─→ NO: FINAL ANSWER (task complete)
        ↓
       END
```

## Key Concepts

### 1. **Action Planning**
The LLM determines what information is needed and whether a tool is required.

### 2. **Action Selection**
Based on the current state and available tool descriptions, the LLM chooses:
- Which tool to use
- What parameters to pass
- When to stop and provide final answer

### 3. **Observation Integration**
Tool results are incorporated:
- Added to the conversation context
- Used in the next reasoning step
- Influences subsequent actions

### 4. **Iteration Control**
The loop continues until:
- Agent has enough information
- Task is complete
- Maximum iterations reached

## ReACT vs Other Patterns

| Aspect | ReACT | Basic Tool Agent | Plan-and-Execute |
|--------|-------|------------------|------------------|
| **Planning** | Step-by-step | No planning | Upfront planning |
| **Transparency** | Very high | Low | Medium |
| **Flexibility** | Adapts per step | Adapts | Fixed plan |
| **Reasoning** | Explicit | Implicit | At planning stage |
| **Debuggability** | Easy | Hard | Medium |

## Implementation in LangGraph

### State Structure
```python
class ReACTState(TypedDict):
    messages: Annotated[list, add_messages]
    # Messages contain:
    # - HumanMessage: user query
    # - AIMessage: responses and tool calls
    # - ToolMessage: tool results
```

### Graph Structure
```
START → reasoning_node → [conditional]
                           ↓
                     Has tool calls?
                       ├─→ YES: tool_node → reasoning_node (loop)
                       └─→ NO: END
```

### Nodes

**1. Agent Node:**
- LLM decides the next action
- Either calls tools or provides final answer
- Record tool calls, results, and a concise status in traces

**2. Tool Node:**
- Executes tools based on LLM's decision
- Returns observations as ToolMessages
- These feed back into reasoning node

## Prompting for ReACT

The system message structures the ReACT behavior:

```
You are a helpful assistant that can use tools.

For each step:
1. Decide whether a tool is needed
2. Use a tool if needed, or provide the final answer
3. After using a tool, analyze the result
4. Repeat until you can answer the question

Provide a short user-facing status only when it helps; do not expose private reasoning.
```

## Example Workflow

**Task:** "What's the weather in the capital of France?"

```
[Iteration 1]
Status: "Checking the weather for Paris."
Action: get_weather("Paris")
Observation: "Paris: 18°C, partly cloudy"

[Iteration 2]
Final Answer: "The weather in Paris (the capital of France) is 18°C
               and partly cloudy."
```

## Benefits

✅ **Observable execution**: Inspect tool calls, results, and statuses
✅ **Debuggable**: Easy to identify where things go wrong
✅ **Adaptive**: Adjusts based on tool results
✅ **Explainable to Users**: Can show concise rationales and source results
✅ **Educational**: Learn from the graph and its tool trace
✅ **Reliable**: Explicit reasoning reduces errors

## Challenges

⚠️ **Token Usage**: Multi-step tool loops use additional tokens
⚠️ **Slower**: Extra reasoning steps take time
⚠️ **May Over-Think**: Sometimes just needs to act
⚠️ **Prompt Engineering**: Needs clear tool descriptions and stopping rules

## Best Practices

1. **Clear System Prompts**: Define tool-use and completion criteria
2. **Structured Traces**: Record node, tool, arguments, outcome, and latency
3. **Observation Handling**: Validate tool results before using them
4. **Iteration Limits**: Prevent infinite loops
5. **Logging**: Save action traces for debugging and analysis
6. **User Visibility**: Show concise statuses or summaries when helpful

## When to Use ReACT

### Perfect For:
✅ Research and investigation tasks
✅ Multi-step problem solving
✅ When explainability matters
✅ Complex decision-making
✅ Debugging and troubleshooting
✅ Educational applications

### Not Ideal For:
❌ Simple, one-step tasks
❌ When speed is critical
❌ Highly structured workflows (use Plan-and-Execute)
❌ When reasoning is unnecessary overhead

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[react_agent.ipynb](./react_agent.ipynb)** notebook in this directory.

The notebook includes:
- Complete ReACT agent implementation
- Multiple tools (calculator, web search, weather)
- Observable tool and execution tracing
- Multi-step reasoning examples
- Error handling and iteration limits
- Real-world use cases

---

**Previous Chapter**: [Chapter 11 - Agentic Patterns](../11-Agentic%20Patterns/)
**Next Chapter**: [Chapter 13 - Plan-and-Execute Agent](../13-Plan-and-Execute%20Agent/)

**Note**: ReACT is valuable for adaptable tool use. Robust traces and well-defined tool boundaries make agents debuggable and explainable.

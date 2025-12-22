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
1. **Reasoning (Thought)**: LLM thinks about what to do next and explains why
2. **Acting (Action)**: LLM uses a tool to gather information or perform an action
3. **Observing (Observation)**: LLM receives the result of the action
4. Repeat until the task is complete

## Why ReACT?

### Transparency
You can see exactly what the agent is thinking:
```
Thought: "I need to find the current stock price of Apple"
Action: get_stock_price("AAPL")
Observation: "$178.50"
Thought: "Now I need to compare with yesterday's price"
Action: get_historical_price("AAPL", "yesterday")
Observation: "$175.20"
Thought: "I have both prices, I can calculate the change"
Final Answer: "Apple stock is up $3.30 (+1.88%) from yesterday"
```

### Explainability
- Every action has a reason
- You can debug by reading the thoughts
- Users can understand the agent's decision-making process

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

### 1. **Thought Generation**
The LLM explicitly states its reasoning:
- What information is needed?
- What should be done next?
- Why this action over others?

### 2. **Action Selection**
Based on the thought, the LLM chooses:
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
    # - AIMessage: thoughts and tool calls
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

**1. Reasoning Node:**
- LLM generates thought + decides action
- Either calls tools or provides final answer
- Thought is visible in the response

**2. Tool Node:**
- Executes tools based on LLM's decision
- Returns observations as ToolMessages
- These feed back into reasoning node

## Prompting for ReACT

The system message structures the ReACT behavior:

```
You are a helpful assistant that can use tools.

For each step:
1. Think about what you need to do (explain your reasoning)
2. Use a tool if needed, or provide the final answer
3. After using a tool, analyze the result
4. Repeat until you can answer the question

Be explicit about your thinking process.
```

## Example Workflow

**Task:** "What's the weather in the capital of France?"

```
[Iteration 1]
Thought: "To answer this, I first need to know the capital of France,
          which is Paris. Then I need to get the weather for Paris."
Action: get_weather("Paris")
Observation: "Paris: 18°C, partly cloudy"

[Iteration 2]
Thought: "I now have the weather information for Paris. I can provide
          the complete answer."
Final Answer: "The weather in Paris (the capital of France) is 18°C
               and partly cloudy."
```

## Benefits

✅ **Transparent Decision-Making**: See every thought
✅ **Debuggable**: Easy to identify where things go wrong
✅ **Adaptive**: Adjusts based on tool results
✅ **Explainable to Users**: Can show reasoning process
✅ **Educational**: Learn from the agent's thinking
✅ **Reliable**: Explicit reasoning reduces errors

## Challenges

⚠️ **Token Usage**: Thoughts use additional tokens
⚠️ **Slower**: Extra reasoning steps take time
⚠️ **May Over-Think**: Sometimes just needs to act
⚠️ **Prompt Engineering**: Needs good prompts for quality thoughts

## Best Practices

1. **Clear System Prompts**: Explicitly instruct the agent to think out loud
2. **Structured Thoughts**: Encourage organized reasoning
3. **Observation Reflection**: Ask agent to analyze tool results
4. **Iteration Limits**: Prevent infinite loops
5. **Logging**: Save all thoughts for debugging and analysis
6. **User Visibility**: Show thoughts to users when helpful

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
- Detailed thought tracking
- Multi-step reasoning examples
- Error handling and iteration limits
- Real-world use cases

---

**Previous Chapter**: [Chapter 11 - Agentic Patterns](../11-Agentic%20Patterns/)
**Next Chapter**: [Chapter 13 - Plan-and-Execute Agent](../13-Plan-and-Execute%20Agent/)

**Note**: ReACT is one of the most important patterns for building transparent, trustworthy AI agents. The explicit reasoning makes your agents debuggable and explainable!

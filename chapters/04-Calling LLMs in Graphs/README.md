# Chapter 4: Calling LLMs in Graphs

## What You'll Learn

This chapter bridges the gap between graph mechanics and AI by showing how to integrate Large Language Models (LLMs) into your workflows. You'll learn how to make your graphs intelligent by calling LLMs within nodes.

By the end of this chapter, you'll be able to:
- Initialize and configure LLM instances
- Call LLMs from within node functions
- Chain multiple LLM calls through state
- Use LLM outputs to drive conditional routing decisions
- Structure prompts using SystemMessage and HumanMessage
- Handle and validate LLM responses
- Build multi-step AI workflows

## Key Concepts

### 1. **LLM Initialization**
Creating a ChatAnthropic instance that can be reused across multiple nodes:
```python
import os

llm = ChatAnthropic(model=os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-6"))
```

### 2. **Message Structure**
Using `SystemMessage` for instructions and `HumanMessage` for user requests to create clear, structured prompts for the LLM.

### 3. **LLM Invocation in Nodes**
The basic pattern for calling an LLM within a node:
1. Read input from state
2. Create prompt messages
3. Call `llm.invoke(messages)`
4. Extract response content
5. Return state update

### 4. **Chaining LLM Calls**
Each node can call the LLM independently, with outputs from previous LLM calls available in state for subsequent nodes.

### 5. **LLM-Driven Routing**
Using LLM outputs as decision points for conditional edges - the LLM classifies or analyzes data, and the routing function uses that classification to determine the workflow path.

### 6. **Response Validation**
Implementing defensive programming to handle unexpected LLM outputs with fallback logic.

## Example Workflows

### Example 1: Sequential LLM Calls
A blog generation workflow where each step uses the LLM:

```
START → generate_title → generate_content → review_content → END
```

Each node calls the LLM for a different purpose, with outputs flowing through state.

### Example 2: LLM-Driven Conditional Routing
A support ticket classifier that uses the LLM to categorize tickets and route them:

```
START → analyze_ticket → [CONDITIONAL ROUTING]
                           ├─→ handle_technical → END
                           ├─→ handle_billing → END
                           └─→ handle_general → END
```

The LLM classifies the ticket, and conditional edges route to specialized handlers based on that classification.

## Best Practices

1. **Reuse LLM instances** - Create once, use everywhere
2. **Structure prompts clearly** - Use SystemMessage and HumanMessage
3. **Validate LLM responses** - Check outputs and have fallback logic
4. **Log LLM calls** - Add print statements for debugging
5. **Design state schema** - Track both LLM inputs and outputs

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[llm_in_graphs.ipynb](./llm_in_graphs.ipynb)** notebook in this directory.

The notebook includes:
- API key setup instructions
- Two complete working examples
- Detailed explanations of LLM call patterns
- Best practices section with code examples
- Test cases demonstrating different scenarios

---

**Previous Chapter**: [Chapter 3 - Conditional Edges](../03-Conditional%20Edges/)
**Next Chapter**: [Chapter 5 - Simple Tool Calling](../05-Simple%20Tool%20Calling/) - Learn how to create tools that extend LLM capabilities.

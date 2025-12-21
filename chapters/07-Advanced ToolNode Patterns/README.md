# Chapter 7: Advanced ToolNode Patterns

## What You'll Learn

Building on Chapter 6's introduction to automated tool calling, this chapter dives deep into advanced patterns and techniques for building sophisticated, production-ready AI agents with ToolNode.

By the end of this chapter, you'll be able to:
- Understand how ToolNode works internally
- Use multiple ToolNodes for different tool categories
- Implement robust error handling for tool execution
- Build custom ToolNode implementations with logging and monitoring
- Create complex multi-step agents that chain tool calls
- Apply production-ready patterns for real-world applications

## Key Concepts

### 1. **ToolNode Internals**
Understanding what ToolNode does under the hood:
- Extracts tool calls from the last message
- Finds matching tools by name
- Invokes each tool with provided arguments
- Creates ToolMessages with results
- Returns state updates

### 2. **Multiple ToolNodes Pattern**
Organizing tools into categories with separate ToolNodes:
```python
search_node = ToolNode(tools=search_tools)
analysis_node = ToolNode(tools=analysis_tools)
```

Routes to different nodes based on which tools were called.

**Use cases:**
- Separating read vs write operations
- Grouping expensive vs cheap operations
- Organizing by domain (data, communication, etc.)

### 3. **Error Handling**
Custom ToolNode implementation that catches errors gracefully:
- Try-except blocks around tool invocation
- Return error messages as ToolMessages
- LLM sees errors and can try alternative approaches
- Prevents agent crashes from tool failures

### 4. **Custom ToolNode Implementation**
Writing your own tool execution node instead of using pre-built ToolNode:
- Add logging and monitoring
- Implement rate limiting
- Add access control
- Modify tool results before returning
- Custom error handling logic

### 5. **Complex Multi-Step Agents**
Agents that require multiple sequential tool calls where:
- Output of one tool feeds into another
- LLM reasons between tool calls
- Sophisticated task decomposition happens automatically

## Advanced Patterns

### Pattern 1: Categorized Tools with Multiple ToolNodes

**Example**: Research assistant with:
- **Search tools**: web_search, get_article
- **Analysis tools**: summarize_text, extract_facts

Each category has its own ToolNode, and routing logic decides which node to use based on which tools were called.

**Graph Structure:**
```
START → chatbot → [conditional]
                    ├─→ search_tools → chatbot (loop)
                    ├─→ analysis_tools → chatbot (loop)
                    └─→ END
```

### Pattern 2: Robust Error Handling

**Example**: Safe tool execution that:
- Wraps tool calls in try-except blocks
- Captures errors and returns them as ToolMessages
- Allows LLM to see errors and adapt
- Prevents crashes from tool failures

**Implementation**: Custom node function instead of ToolNode.

### Pattern 3: Data Analysis Agent

**Example**: Complete data analysis workflow with tools for:
- Loading data (load_csv_data)
- Statistical analysis (calculate_statistics)
- Grouping and aggregation (group_by_category)
- Visualization (create_visualization)

Demonstrates multi-step tool chains in a practical scenario.

## Comparison: ToolNode vs Manual

**Manual Execution (Chapter 5):**
- ~20 lines of code per tool category
- Manual error handling
- Repetitive boilerplate

**ToolNode (Chapter 6):**
- 1 line: `ToolNode(tools=tools)`
- Automatic execution
- No error handling

**Custom ToolNode (Chapter 7):**
- Full control with custom logic
- Error handling built in
- Logging and monitoring
- Production-ready

## Best Practices

1. **Organize tools logically** - Group related tools together
2. **Handle errors gracefully** - Use try-except in custom implementations
3. **Log tool execution** - Add print statements for debugging
4. **Validate inputs** - Use Pydantic for complex tool inputs
5. **Test independently** - Verify tools work before adding to graph
6. **Clear descriptions** - Help LLM choose correct tools
7. **Monitor usage** - Track which tools are called and how often

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[advanced_toolnode.ipynb](./advanced_toolnode.ipynb)** notebook in this directory.

The notebook includes:
- ToolNode internal mechanics explanation
- Research assistant with categorized tools
- Error handling implementation with custom ToolNode
- Complete data analysis agent example
- Best practices and production patterns

---

**Previous Chapter**: [Chapter 6 - Automated Tool Calling](../06-Automated%20Tool%20Calling/)
**Next Chapter**: [Chapter 8 - Command Pattern for Routing](../08-Command%20Pattern%20for%20Routing/) - Learn an alternative routing approach!

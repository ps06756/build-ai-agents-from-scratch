# Chapter 5: Simple Tool Calling

## What You'll Learn

While LLMs are powerful for text generation and reasoning, they can't directly access real-time information, perform calculations, or interact with external systems. This chapter teaches you how to create tools that extend LLM capabilities beyond text generation.

By the end of this chapter, you'll be able to:
- Understand what tools are and why they're essential for AI agents
- Create tools using four different methods
- Choose the appropriate tool creation method for your use case
- Define tool schemas with proper type hints and descriptions
- Test tools independently before integrating with LLMs
- Bind tools to LLMs and execute tool calls manually

## Key Concepts

### 1. **Tools**
Functions or capabilities that an LLM can call to interact with the external world. Tools bridge the gap between LLM reasoning and real-world actions.

### 2. **Tool Creation Methods**

#### Method 1: `@tool` Decorator
The simplest approach for basic functions:
```python
@tool
def add_numbers(a: int, b: int) -> int:
    """Add two numbers together."""
    return a + b
```

#### Method 2: `StructuredTool.from_function()`
Provides more control over metadata:
```python
tool = StructuredTool.from_function(
    func=my_function,
    name="custom_name",
    description="Detailed description"
)
```

#### Method 3: Custom `BaseTool` Class
For complex tools with state or advanced validation:
```python
class MyTool(BaseTool):
    name: str = "my_tool"
    description: str = "What this tool does"

    def _run(self, param: str) -> str:
        # Implementation
        pass
```

#### Method 4: `@tool` with Pydantic Models
For complex input validation:
```python
class ToolInput(BaseModel):
    field: str = Field(description="Description")

@tool(args_schema=ToolInput)
def my_tool(field: str) -> str:
    pass
```

### 3. **Tool Schema**
The structure that defines a tool's name, description, and parameters. The LLM uses this schema to understand when and how to call the tool.

### 4. **Tool Invocation**
Tools can be called directly using `.invoke()` method with a dictionary of parameters.

### 5. **Binding Tools to LLMs**
Attaching tools to an LLM instance using `llm.bind_tools(tools)` so the LLM knows which tools are available.

### 6. **Manual Tool Execution**
The process of:
1. LLM decides to use a tool (returns tool_calls)
2. You execute the tool manually
3. You send results back to the LLM
4. LLM formulates final response

## Comparison Table

| Method | Best For | Pros | Cons |
|--------|----------|------|------|
| **@tool decorator** | Simple functions | Minimal code | Limited customization |
| **StructuredTool** | Wrapping existing functions | Control over metadata | Slightly verbose |
| **BaseTool class** | Complex, stateful tools | Full control | Most code required |
| **@tool + Pydantic** | Complex validation | Strong type checking | Requires Pydantic knowledge |

## Example Tools

The chapter demonstrates creating various tools:
- **Calculator tools**: add, multiply, divide
- **Weather tool**: Mock weather data retrieval
- **Trip calculator**: Complex multi-parameter calculations
- **Search tool**: Stateful tool with custom class
- **Booking tool**: Complex input validation with Pydantic

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[creating_tools.ipynb](./creating_tools.ipynb)** notebook in this directory.

The notebook includes:
- Four different tool creation methods with examples
- Testing each tool independently
- Binding tools to LLMs
- Complete tool execution flow example
- Comparison table and decision guide
- Best practices and key takeaways

---

**Previous Chapter**: [Chapter 4 - Calling LLMs in Graphs](../04-Calling%20LLMs%20in%20Graphs/)
**Next Chapter**: [Chapter 6 - Automated Tool Calling](../06-Automated%20Tool%20Calling/) - Learn how to automate tool execution within graphs.

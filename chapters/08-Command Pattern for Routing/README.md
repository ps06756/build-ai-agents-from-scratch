# Chapter 8: Command Pattern for Routing

## What You'll Learn

In Chapter 3, you learned to route between nodes using conditional edges with separate routing functions. This chapter introduces an alternative approach: the **Command pattern**, where nodes explicitly specify which node to execute next.

By the end of this chapter, you'll be able to:
- Understand the Command pattern and when to use it
- Use `Command` objects to route between nodes
- Build self-routing nodes that make their own navigation decisions
- Combine Command with LLM decisions for intelligent routing
- Implement early termination using `Command(goto=END)`
- Choose between Command and conditional edges for your use cases

## Key Concepts

### 1. **Command Object**
A special return type that specifies both state updates AND which node to execute next:

```python
Command(
    goto="node_name",  # or END
    update={"field": "value"}  # State updates
)
```

### 2. **Self-Routing Nodes**
Nodes that make routing decisions as part of their logic:

```python
def my_node(state):
    if condition:
        return Command(goto="node_a", update={...})
    else:
        return Command(goto="node_b", update={...})
```

No separate routing function needed!

### 3. **Command vs Conditional Edges**

**Conditional Edges (Chapter 3):**
- Routing logic in separate function
- Node returns state updates
- Routing function examines state and returns next node
- Good for complex, reusable routing logic

**Command Pattern (Chapter 8):**
- Routing logic in the node itself
- Node returns Command with next node
- No separate routing function
- Good for self-contained decisions

### 4. **Early Termination**
Use `Command(goto=END)` to skip remaining workflow:

```python
def validate(state):
    if invalid:
        return Command(goto=END, update={"error": "..."})
    return Command(goto="process", update={...})
```

### 5. **LLM-Driven Command Routing**
Combine LLM intelligence with Command routing:
- LLM makes classification/decision
- Node uses decision to return appropriate Command
- Routing happens based on LLM's output

## Comparison: Command vs Conditional Edges

| Aspect | Command | Conditional Edges |
|--------|---------|-------------------|
| **Location** | Inside node | Separate function |
| **Complexity** | Simpler | More complex |
| **Clarity** | Explicit | Can be separated |
| **Early Exit** | Easy (`goto=END`) | Requires routing |
| **Reusability** | Per-node | Function reusable |
| **Best For** | Self-contained logic | Complex shared routing |

## When to Use Command

✅ Node logic naturally determines routing
✅ You want explicit, clear control flow
✅ Routing is tightly coupled with node logic
✅ Need early termination patterns
✅ Simpler code structure preferred

## When to Use Conditional Edges

✅ Routing logic is complex and reusable
✅ Separation of concerns desired
✅ Multiple nodes share routing logic
✅ Dynamic routing based on multiple state fields

## Example Patterns

### Pattern 1: Simple Content Moderation
Routes content based on safety checks:
- Check content → Route to approve/review/reject
- All routing logic in the check node
- Clear, self-documenting flow

### Pattern 2: LLM-Driven Support Routing
Uses LLM to classify tickets and route:
- LLM classifies ticket category
- Command routes based on classification
- Combines AI intelligence with explicit routing

### Pattern 3: Validation with Early Exit
Validates input and skips processing if invalid:
- Validation node checks input
- If invalid: `Command(goto=END)`
- If valid: `Command(goto="process")`
- Avoids unnecessary processing

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[command_routing.ipynb](./command_routing.ipynb)** notebook in this directory.

The notebook includes:
- Detailed comparison with conditional edges
- Content moderation with Command
- LLM-driven support ticket routing
- Validation workflow with early termination
- When to use Command vs conditional edges
- Mixing both patterns in one graph

---

**Previous Chapter**: [Chapter 7 - Advanced ToolNode Patterns](../07-Advanced%20ToolNode%20Patterns/)
**Next Chapter**: [Chapter 9 - Prompting Techniques](../09-Prompting%20Techniques/)

**Note**: Command and conditional edges are alternative approaches - choose what fits your use case, or mix both in the same graph!

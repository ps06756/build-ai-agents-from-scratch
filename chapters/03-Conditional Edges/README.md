# Chapter 3: Conditional Edges

## What You'll Learn

Building on Chapter 2's linear workflows, this chapter introduces conditional edges - the key to creating workflows that make decisions and take different paths based on state.

By the end of this chapter, you'll be able to:
- Understand the difference between normal and conditional edges
- Create routing functions that examine state and decide which path to take
- Use `add_conditional_edges()` to implement branching logic
- Build workflows with 2, 3, or more conditional paths
- Design decision-driven workflows without hardcoded logic

## Key Concepts

### 1. **Conditional Edges**
Unlike normal edges that always go from A to B, conditional edges call a routing function to decide which node to execute next. This enables dynamic, state-dependent branching.

### 2. **Routing Functions**
Functions that receive the current state, examine it, and return a string indicating which path to take. The return value must match a key in the path mapping.

**Signature:**
```python
def routing_function(state: StateType) -> Literal["path1", "path2", ...]:
    # Examine state
    if some_condition(state):
        return "path1"
    else:
        return "path2"
```

### 3. **Path Mapping**
A dictionary that maps routing function return values to target nodes:
```python
{
    "urgent": "handle_urgent",
    "normal": "handle_normal"
}
```

### 4. **Literal Type Hints**
Using Python's `Literal` type hint to specify valid return values for routing functions, providing type safety and IDE support.

### 5. **Multi-Way Branching**
Conditional edges can route to 2, 3, or more different nodes based on state, enabling complex decision trees.

## Example Workflows

### Example 1: Binary Routing (2 paths)
A customer support request router that classifies tickets as "urgent" or "normal" and routes to different handlers.

```
START → classify_request → [CONDITIONAL]
                              ├─→ handle_urgent → END
                              └─→ handle_normal → END
```

### Example 2: Multi-Way Routing (3 paths)
A content moderation system that routes posts to "approve", "flag for review", or "reject" based on content analysis.

```
START → check_content → [CONDITIONAL]
                           ├─→ approve_content → END
                           ├─→ flag_for_review → END
                           └─→ reject_content → END
```

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[conditional_edges.ipynb](./conditional_edges.ipynb)** notebook in this directory.

The notebook includes:
- Detailed explanation of conditional edge mechanics
- Two complete working examples with different routing patterns
- Test cases for each conditional path
- Step-by-step flow visualization
- Common patterns and best practices

---

**Previous Chapter**: [Chapter 2 - Building Simple Workflow Graphs](../02-Building%20Simple%20Workflow%20Graphs/)
**Next Chapter**: [Chapter 4 - Calling LLMs in Graphs](../04-Calling%20LLMs%20in%20Graphs/) - Learn how to integrate AI into your workflows.

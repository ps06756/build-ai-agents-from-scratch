# Chapter 13: Plan-and-Execute Agent

## What You'll Learn

The **Plan-and-Execute** pattern is a structured approach to building AI agents that separates planning from execution. The agent first creates a complete plan for the entire task, then systematically executes each step.

By the end of this chapter, you'll be able to:
- Understand the Plan-and-Execute pattern and when to use it
- Implement a planning agent using LangGraph
- Create structured, step-by-step plans
- Execute plans systematically with tools
- Track progress through multi-step workflows
- Handle plan failures and replanning

## What is Plan-and-Execute?

**Plan-and-Execute** separates the agent workflow into two distinct phases:

### Phase 1: PLANNING
- Analyze the task
- Break it down into concrete steps
- Create a structured plan
- Determine what information/tools are needed

### Phase 2: EXECUTION
- Execute each step in order
- Use tools to accomplish each step
- Track progress
- Move to next step when current step completes

## Why Plan-and-Execute?

### Structure
Unlike ReACT which thinks at each step, Plan-and-Execute creates the full roadmap upfront:
```
ReACT:
  Think → Act → Think → Act → Think → Act

Plan-and-Execute:
  Plan ALL steps → Execute step 1 → Execute step 2 → Execute step 3
```

### Predictability
- You can see the full plan before execution
- Clear understanding of what will happen
- Easier to estimate time/cost
- Better for workflows with known structure

### Efficiency
- No redundant planning between steps
- Optimized sequence of operations
- Can parallelize independent steps (advanced)
- Avoids unnecessary actions

## The Plan-and-Execute Workflow

```
USER QUERY
    ↓
PLANNER NODE
  ├─ Analyze task
  ├─ Identify steps
  └─ Create structured plan
    ↓
EXECUTOR NODE (Loop through steps)
  ├─ Execute step 1 (with tools)
  ├─ Execute step 2 (with tools)
  ├─ Execute step 3 (with tools)
  └─ ...
    ↓
FINAL ANSWER
```

## Key Components

### 1. **Planner**
- Breaks down complex tasks
- Creates ordered list of steps
- Identifies required tools/information
- Outputs structured plan

### 2. **Plan Schema**
Structured format for plans:
```python
class Plan(BaseModel):
    steps: List[str]  # Ordered list of steps
    tools_needed: List[str]  # Tools required
    expected_outcome: str  # What success looks like
```

### 3. **Executor**
- Executes steps sequentially
- Tracks current step
- Uses tools as needed
- Moves to next step when complete

### 4. **Progress Tracker**
- Knows which steps are done
- Which step is current
- Which steps remain

## Plan-and-Execute vs ReACT

| Aspect | Plan-and-Execute | ReACT |
|--------|------------------|-------|
| **Planning** | Upfront, complete | Step-by-step |
| **Flexibility** | Lower (fixed plan) | Higher (adapts) |
| **Predictability** | High | Medium |
| **Visibility** | See full plan early | See thoughts per step |
| **Efficiency** | More efficient | May explore |
| **Best For** | Structured workflows | Uncertain exploration |
| **Replanning** | Requires restart | Natural adaptation |

## When to Use Plan-and-Execute

### Perfect For:
✅ Well-defined tasks with clear steps
✅ Workflows with known structure
✅ When you want to see the plan before execution
✅ Tasks where planning saves time
✅ Multi-step data processing
✅ Report generation
✅ Batch operations

### Not Ideal For:
❌ Highly uncertain tasks
❌ Exploratory research
❌ Tasks requiring frequent adaptation
❌ Simple one-step operations
❌ When situation changes rapidly

## Implementation Patterns

### Pattern 1: Simple Sequential
```
Plan → Execute all steps → Done
```

### Pattern 2: Plan-Execute-Replan
```
Plan → Execute step 1 → [Success?]
                         ├─→ Yes: Continue
                         └─→ No: Replan remaining steps
```

### Pattern 3: Hierarchical Planning
```
High-level plan → For each high-level step:
                    Create detailed sub-plan → Execute sub-plan
```

## Example Plans

### Task: "Create a quarterly sales report"

**Generated Plan:**
```
Step 1: Retrieve sales data for Q1-Q4
Step 2: Calculate total revenue per quarter
Step 3: Calculate growth rates quarter-over-quarter
Step 4: Identify top 5 products by revenue
Step 5: Create summary statistics
Step 6: Generate executive summary
```

### Task: "Research competitors and compare pricing"

**Generated Plan:**
```
Step 1: Identify main competitors (search web)
Step 2: For each competitor, find pricing information
Step 3: Organize pricing data in structured format
Step 4: Calculate average competitor price
Step 5: Compare with our pricing
Step 6: Generate pricing comparison report
```

## Structured Plan Format

Using Pydantic for type-safe plans:

```python
class Step(BaseModel):
    step_number: int
    description: str
    tools_needed: List[str]
    expected_output: str

class ExecutionPlan(BaseModel):
    task: str
    steps: List[Step]
    estimated_steps: int
```

This ensures:
- Plans have consistent structure
- Easy to track progress
- Type-safe execution
- Clear tool requirements

## Benefits

✅ **Clear Structure**: Know the full workflow upfront
✅ **Predictable**: Fewer surprises during execution
✅ **Efficient**: Optimized step sequence
✅ **Trackable**: Easy progress monitoring
✅ **Debuggable**: Know exactly which step failed
✅ **Estimable**: Can estimate time and cost

## Challenges

⚠️ **Rigidity**: Hard to adapt if situation changes
⚠️ **Upfront Cost**: Planning takes time before any action
⚠️ **Over-Planning**: Might plan for unnecessary scenarios
⚠️ **Plan Quality**: Bad plan = bad execution

## Best Practices

1. **Clear Task Description**: Better task description = better plan
2. **Structured Output**: Use Pydantic for plan schema
3. **Reasonable Steps**: Not too granular, not too high-level
4. **Tool Awareness**: Plan should know available tools
5. **Error Handling**: What if a step fails?
6. **Progress Logging**: Track which step is executing
7. **Plan Validation**: Check plan quality before execution

## Advanced Patterns

### Replanning
If a step fails, replan the remaining steps:
```python
def execute_with_replanning(plan):
    for step in plan.steps:
        try:
            execute(step)
        except:
            # Replan from this point
            new_plan = create_plan(remaining_steps)
            execute_with_replanning(new_plan)
```

### Parallel Execution
Execute independent steps in parallel:
```python
Step 1: Fetch data source A
Step 2: Fetch data source B  # Can run parallel with step 1
Step 3: Combine A and B      # Depends on 1 and 2
```

### Conditional Plans
Plans with branching logic:
```python
Step 1: Check data quality
Step 2a: If quality > 90%, proceed with analysis
Step 2b: If quality < 90%, clean data first
Step 3: Continue with rest of plan
```

## Code Samples

For complete, runnable code examples with detailed explanations, see the **[plan_and_execute_agent.ipynb](./plan_and_execute_agent.ipynb)** notebook in this directory.

The notebook includes:
- Complete Plan-and-Execute agent implementation
- Structured plan generation with Pydantic
- Step-by-step execution with tools
- Progress tracking
- Real-world examples (data analysis, research tasks)
- Error handling

---

**Previous Chapter**: [Chapter 12 - ReACT Agent](../12-ReACT%20Agent/)
**Next Chapter**: [Chapter 14 - Reflection Agent](../14-Reflection%20Agent/)

**Note**: Plan-and-Execute is perfect for structured workflows where you want predictability and efficiency. Use it when you know the general structure of the task upfront!

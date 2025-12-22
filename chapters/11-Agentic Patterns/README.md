# Chapter 11: Agentic Patterns

## Introduction

Throughout this tutorial, you've learned the building blocks of AI agents: graphs, nodes, tools, routing, and structured output. Now it's time to understand the **architectural patterns** that combine these pieces into intelligent, autonomous systems.

This chapter explains the most important agentic patterns used in production AI systems. Each pattern represents a different approach to agent architecture, with specific strengths and use cases.

**Note**: This chapter focuses on conceptual understanding. You already have all the technical skills from previous chapters to implement any of these patterns.

## What You'll Learn

- **ReACT Pattern** - Reasoning and Acting in iterative cycles
- **Plan-and-Execute Pattern** - Planning before execution
- **Reflection Pattern** - Self-critique and improvement
- **Multi-Agent Systems** - Multiple agents working together
- **Tool-Use Patterns** - Different approaches to tool integration
- **Memory-Augmented Agents** - Agents with short and long-term memory
- **Hierarchical Agents** - Manager-worker agent structures
- **Router Pattern** - Specialized routing and delegation

---

## 1. ReACT Pattern (Reasoning + Acting)

### What It Is

ReACT stands for **Reasoning and Acting**. The agent alternates between thinking about what to do and actually doing it, in an iterative loop.

### How It Works

```
Loop:
  1. THOUGHT: "I need to find the weather in Paris"
  2. ACTION: Call weather_tool("Paris")
  3. OBSERVATION: "Paris: 18°C, sunny"
  4. THOUGHT: "Now I have the weather, I can answer"
  5. FINAL ANSWER: "It's 18°C and sunny in Paris"
```

The key insight: The agent **explains its reasoning** before each action, making its decision-making process transparent and debuggable.

### Core Components

1. **Thought Generation**: LLM decides what to do next and explains why
2. **Action Selection**: Choose which tool to use based on thought
3. **Observation Processing**: Incorporate tool results into reasoning
4. **Iteration**: Repeat until task is complete

### When to Use

✅ Tasks requiring multi-step reasoning
✅ When you need explainability (see why agent made decisions)
✅ Complex problem-solving with uncertainty
✅ Debugging agent behavior is important
✅ Tasks that benefit from intermediate thinking

### Strengths

- **Transparent**: You can see the agent's reasoning process
- **Flexible**: Can adapt based on observations
- **Debuggable**: Easy to understand where things went wrong
- **Effective**: Works well for complex, multi-step tasks

### Weaknesses

- **Slower**: Extra LLM calls for reasoning steps
- **Token-heavy**: Reasoning text uses more tokens
- **Can over-think**: Might reason when action is obvious

### Example Scenarios

**Research Task:**
```
Thought: "I need to find the latest GDP data for France"
Action: search_web("France GDP 2024")
Observation: "France GDP is €2.8 trillion in 2024"
Thought: "Now I need to compare with Germany"
Action: search_web("Germany GDP 2024")
Observation: "Germany GDP is €4.1 trillion in 2024"
Thought: "I have both numbers, I can now create a comparison"
Answer: "Germany's GDP (€4.1T) is larger than France's (€2.8T) by about 46%"
```

**Debugging Code:**
```
Thought: "The error mentions 'undefined variable x'. I should check where x is used"
Action: search_code("variable x")
Observation: "x is used in line 45 but declared in line 50"
Thought: "x is used before it's declared. I should move the declaration earlier"
Action: suggest_fix("Move line 50 to line 44")
Answer: "The issue is that variable x is used before declaration. Move the declaration from line 50 to before line 45"
```

---

## 2. Plan-and-Execute Pattern

### What It Is

The agent first creates a **complete plan** for the entire task, then executes each step of the plan sequentially.

### How It Works

```
Phase 1 - PLANNING:
  Create detailed plan:
    1. Search for company revenue data
    2. Search for expense data
    3. Calculate profit margin
    4. Generate summary report

Phase 2 - EXECUTION:
  Execute step 1 → Execute step 2 → Execute step 3 → Execute step 4

Phase 3 - COMPLETION:
  Return final result
```

### Core Components

1. **Planner**: Creates structured plan with steps
2. **Executor**: Executes each step in order
3. **Progress Tracker**: Monitors which steps are complete
4. **Replanner** (optional): Updates plan if something fails

### When to Use

✅ Well-defined tasks with clear steps
✅ Tasks where upfront planning saves time
✅ When execution order matters
✅ Complex multi-step workflows
✅ Tasks that benefit from seeing the full plan first

### Strengths

- **Organized**: Clear structure from start to finish
- **Efficient**: Avoids redundant steps through planning
- **Predictable**: You know what will happen before execution
- **Trackable**: Easy to monitor progress through steps

### Weaknesses

- **Rigid**: Hard to adapt if situation changes mid-execution
- **Upfront cost**: Planning takes time before any action
- **Over-planning**: Might plan for scenarios that don't occur
- **Single point of failure**: Bad plan means bad execution

### Example Scenarios

**Data Analysis Task:**
```
PLAN:
  1. Load sales data from Q1-Q4
  2. Calculate revenue per quarter
  3. Identify top-selling products
  4. Compare with previous year
  5. Generate insights report

EXECUTE:
  [Step 1] Loading data... ✓
  [Step 2] Calculating revenue... ✓
  [Step 3] Finding top products... ✓
  [Step 4] Year-over-year comparison... ✓
  [Step 5] Generating report... ✓
```

**Trip Planning:**
```
PLAN:
  1. Find flights from NYC to London
  2. Book hotel near city center
  3. Research top attractions
  4. Create day-by-day itinerary
  5. Book restaurant reservations

EXECUTE:
  [Each step executed in order]
```

### Variants

**Adaptive Plan-and-Execute:**
- Re-plans after each step if needed
- Combines planning structure with ReACT flexibility

**Hierarchical Planning:**
- Create high-level plan, then detailed plans for each step
- Plans within plans

---

## 3. Reflection Pattern (Self-Critique)

### What It Is

The agent **critiques its own output** and iteratively improves it through self-reflection.

### How It Works

```
1. GENERATE: Create initial response
2. REFLECT: Critique the response
   - What's good?
   - What's missing?
   - What could be better?
3. IMPROVE: Create improved version based on reflection
4. Repeat steps 2-3 until satisfied or max iterations
```

### Core Components

1. **Generator**: Creates initial or improved output
2. **Reflector**: Analyzes output for quality, completeness, accuracy
3. **Improvement Loop**: Uses reflection to create better version
4. **Stopping Criteria**: Decides when output is good enough

### When to Use

✅ High-quality output is critical
✅ Creative tasks (writing, design, etc.)
✅ Tasks with subjective quality metrics
✅ When you can afford multiple iterations
✅ Code generation and review

### Strengths

- **Quality**: Multiple iterations improve output quality
- **Self-correcting**: Catches its own mistakes
- **Nuanced**: Can refine based on subtle criteria
- **No human needed**: Improves autonomously

### Weaknesses

- **Expensive**: Multiple LLM calls per task
- **Slow**: Iterations take time
- **May plateau**: Reflection doesn't always improve output
- **Can over-refine**: Might change things that were already good

### Example Scenarios

**Code Writing:**
```
ITERATION 1:
  Generate: [Basic function]
  Reflect: "This works but lacks error handling and type hints"

ITERATION 2:
  Generate: [Function with error handling and types]
  Reflect: "Good, but missing docstring and edge case for empty input"

ITERATION 3:
  Generate: [Complete function with docs and edge cases]
  Reflect: "This looks complete and production-ready"
  Done!
```

**Essay Writing:**
```
ITERATION 1:
  Generate: [First draft]
  Reflect: "Argument is clear but needs more evidence. Intro is weak."

ITERATION 2:
  Generate: [Draft with evidence and better intro]
  Reflect: "Much better. Conclusion could be stronger and tie back to intro."

ITERATION 3:
  Generate: [Polished version]
  Reflect: "Well-structured, evidence-backed, strong conclusion. Done!"
```

---

## 4. Multi-Agent Systems

### What It Is

Multiple specialized agents work together, each with different roles, expertise, or tools.

### How It Works

```
User Query
    ↓
Coordinator Agent
    ↓
Delegates to specialized agents:
    ├─→ Research Agent (has search tools)
    ├─→ Analysis Agent (has data tools)
    ├─→ Writing Agent (has formatting tools)
    └─→ Review Agent (checks quality)
    ↓
Aggregates results
    ↓
Final Response
```

### Core Components

1. **Coordinator/Manager**: Delegates tasks to specialist agents
2. **Specialist Agents**: Each expert in specific domain
3. **Communication Protocol**: How agents share information
4. **Aggregator**: Combines results from multiple agents

### When to Use

✅ Tasks requiring diverse expertise
✅ Complex workflows with distinct phases
✅ When different tools are needed for different subtasks
✅ Scalability is important (parallel processing)
✅ Clear separation of concerns is beneficial

### Strengths

- **Specialization**: Each agent is expert in its domain
- **Scalability**: Can run agents in parallel
- **Modularity**: Easy to add/remove/update specialist agents
- **Separation**: Different prompts/tools per agent

### Weaknesses

- **Complexity**: More moving parts to manage
- **Coordination overhead**: Agents need to communicate
- **Debugging**: Harder to trace issues across agents
- **Cost**: Multiple agents = more LLM calls

### Common Architectures

**1. Hub-and-Spoke (Manager-Worker):**
```
Manager Agent (center)
    ├─→ Worker 1
    ├─→ Worker 2
    └─→ Worker 3
```
Manager delegates, workers report back.

**2. Sequential Pipeline:**
```
Agent 1 → Agent 2 → Agent 3 → Final Output
```
Each agent processes and passes to next.

**3. Debate/Consensus:**
```
Multiple agents discuss → Reach consensus → Final answer
```
Agents debate different perspectives.

**4. Hierarchical:**
```
Executive Agent
    ├─→ Manager 1
    │   ├─→ Worker 1A
    │   └─→ Worker 1B
    └─→ Manager 2
        ├─→ Worker 2A
        └─→ Worker 2B
```

### Example Scenarios

**Software Development Team:**
```
- Product Manager Agent: Defines requirements
- Backend Developer Agent: Writes API code
- Frontend Developer Agent: Creates UI
- QA Agent: Tests and finds bugs
- DevOps Agent: Handles deployment
```

**Research and Report:**
```
- Data Collection Agent: Gathers information
- Analysis Agent: Processes data
- Visualization Agent: Creates charts
- Writing Agent: Drafts report
- Editor Agent: Reviews and refines
```

---

## 5. Tool-Use Patterns

### Pattern A: Direct Tool Calling

**What it is:** Agent directly calls tools as needed.

**How it works:**
```
User: "What's the weather?"
Agent: [Calls weather_tool("current_location")]
Agent: "It's 72°F and sunny"
```

**When to use:** Simple, straightforward tool needs

---

### Pattern B: Tool Selection with Routing

**What it is:** Agent first decides which category of tools to use, then routes to specialized tool nodes.

**How it works:**
```
Query → Classification → Route to Tool Group
                        ├─→ Search Tools
                        ├─→ Data Tools
                        └─→ Communication Tools
```

**When to use:** Many tools, benefiting from categorization

---

### Pattern C: Tool Chaining

**What it is:** Output of one tool becomes input to another, automatically.

**How it works:**
```
search_web() → extract_data() → analyze_data() → visualize()
```

**When to use:** Common sequences of tool operations

---

### Pattern D: Parallel Tool Execution

**What it is:** Multiple tools called simultaneously for efficiency.

**How it works:**
```
User wants weather in 5 cities
→ Call weather_tool for all 5 cities in parallel
→ Aggregate results
```

**When to use:** Independent tool calls that can run concurrently

---

### Pattern E: Conditional Tool Access

**What it is:** Tools are available only in certain contexts or for certain users.

**How it works:**
```
If user.role == "admin":
    Available tools: [admin_tools + user_tools]
Else:
    Available tools: [user_tools only]
```

**When to use:** Security, permissions, context-dependent capabilities

---

## 6. Memory-Augmented Agents

### What It Is

Agents that maintain and utilize memory across interactions.

### Types of Memory

**1. Short-Term Memory (Session Memory):**
- Conversation history within current session
- Immediate context
- Cleared when session ends

**2. Long-Term Memory (Persistent Memory):**
- Information stored across sessions
- User preferences, facts, history
- Persists in database

**3. Working Memory:**
- Temporary storage during task execution
- Intermediate results
- Cleared after task completion

**4. Episodic Memory:**
- Remembers specific past interactions
- "Last time you asked about Python..."

**5. Semantic Memory:**
- General knowledge about the user
- "User prefers formal language"
- "User is a Python developer"

### How It Works

```
User Query
    ↓
Retrieve Relevant Memories
    ↓
Combine: Query + Memories + Instructions
    ↓
LLM Processing
    ↓
Generate Response
    ↓
Store New Memories
```

### When to Use

✅ Personalized experiences
✅ Multi-turn conversations
✅ Learning user preferences
✅ Tasks requiring context from past interactions
✅ Continuity across sessions

### Example Scenarios

**Personal Assistant:**
```
Session 1:
  User: "I prefer coffee over tea"
  Agent: [Stores: preference_drink = "coffee"]

Session 2:
  User: "Suggest a breakfast place"
  Agent: [Retrieves: user prefers coffee]
  Agent: "Try Java House - excellent coffee and breakfast menu"
```

**Code Helper:**
```
Remembers:
  - User's programming language preference
  - Common coding patterns they use
  - Previous bugs and solutions
  - Project structure

Uses this to provide better assistance
```

---

## 7. Hierarchical Agents

### What It Is

A **manager agent** coordinates multiple **worker agents**, each handling specific subtasks.

### How It Works

```
User Task
    ↓
Manager Agent (Plans and delegates)
    ↓
    ├─→ Worker 1: Subtask A
    ├─→ Worker 2: Subtask B
    └─→ Worker 3: Subtask C
    ↓
Manager Agent (Aggregates results)
    ↓
Final Response
```

### Levels of Hierarchy

**Two-Level:**
```
Manager
  ├─→ Worker 1
  ├─→ Worker 2
  └─→ Worker 3
```

**Multi-Level:**
```
Executive Manager
    ├─→ Department Manager 1
    │       ├─→ Team Lead 1A
    │       │     ├─→ Worker 1A-1
    │       │     └─→ Worker 1A-2
    │       └─→ Team Lead 1B
    └─→ Department Manager 2
```

### When to Use

✅ Complex tasks divisible into independent subtasks
✅ Need for coordination and aggregation
✅ Different subtasks require different expertise
✅ Parallel execution is beneficial
✅ Clear task decomposition is possible

### Responsibilities

**Manager Agent:**
- Task decomposition
- Subtask delegation
- Progress monitoring
- Result aggregation
- Quality control

**Worker Agents:**
- Execute assigned subtask
- Report results to manager
- Request help if needed
- Stay focused on specific domain

### Example Scenarios

**Business Report Generation:**
```
Manager: "Create Q4 business report"
    ├─→ Financial Worker: Gather revenue/expense data
    ├─→ Sales Worker: Analyze sales performance
    ├─→ Marketing Worker: Report on campaigns
    └─→ HR Worker: Provide headcount and hiring data

Manager: Combines all sections into final report
```

**Website Development:**
```
Project Manager Agent
    ├─→ Backend Team Lead
    │       ├─→ Database Worker
    │       └─→ API Worker
    ├─→ Frontend Team Lead
    │       ├─→ UI Worker
    │       └─→ UX Worker
    └─→ Testing Team Lead
            ├─→ Unit Test Worker
            └─→ Integration Test Worker
```

---

## 8. Router Pattern

### What It Is

A specialized agent that **routes requests** to the most appropriate handler based on classification.

### How It Works

```
User Query
    ↓
Router Agent (Classifies query)
    ↓
Routes to appropriate specialist:
    ├─→ Technical Support Agent
    ├─→ Billing Agent
    ├─→ General Inquiry Agent
    └─→ Escalation Agent
```

### Types of Routing

**1. Intent-Based Routing:**
```
Query intent: "technical" → Technical Agent
Query intent: "payment" → Billing Agent
```

**2. Complexity-Based Routing:**
```
Simple query → Basic Agent (fast, cheap)
Complex query → Advanced Agent (powerful, expensive)
```

**3. Capability-Based Routing:**
```
Needs tool X → Agent with tool X
Needs domain knowledge Y → Agent expert in Y
```

**4. Load-Based Routing:**
```
Route to least busy agent
Balance workload across agents
```

### When to Use

✅ Diverse query types requiring different handling
✅ Multiple specialized agents available
✅ Optimization (cost, speed, accuracy) is important
✅ Clear routing criteria exist
✅ Scale across many handlers

### Strengths

- **Efficiency**: Right agent for each task
- **Specialization**: Each handler can be optimized
- **Scalability**: Easy to add new handlers
- **Cost optimization**: Use expensive agents only when needed

### Example Scenarios

**Customer Support:**
```
Router classifies ticket:
  - "Password reset" → Automated Agent
  - "Billing dispute" → Billing Specialist
  - "Technical bug" → Engineering Support
  - "Sales question" → Sales Agent
```

**Content Moderation:**
```
Router checks content:
  - Clearly safe → Approve instantly
  - Clearly harmful → Reject instantly
  - Ambiguous → Human review queue
```

---

## Comparison: When to Use Which Pattern

| Pattern | Best For | Complexity | Cost | Speed |
|---------|----------|------------|------|-------|
| **ReACT** | Multi-step reasoning, explainability | Medium | Medium | Slow |
| **Plan-and-Execute** | Structured workflows, predictable tasks | Medium | Medium | Medium |
| **Reflection** | High-quality output, creative tasks | Low | High | Slow |
| **Multi-Agent** | Diverse expertise, parallel work | High | High | Fast (if parallel) |
| **Tool-Use** | Extending capabilities, actions | Low | Low | Fast |
| **Memory-Augmented** | Personalization, continuity | Medium | Medium | Medium |
| **Hierarchical** | Complex decomposable tasks | High | Medium | Medium |
| **Router** | Classification, delegation | Low | Low | Fast |

---

## Combining Patterns

Real-world agents often **combine multiple patterns**:

### Example 1: ReACT + Memory
```
Agent uses ReACT reasoning but also:
  - Retrieves relevant past interactions from memory
  - Stores new learnings for future use
```

### Example 2: Plan-and-Execute + Reflection
```
1. Create plan
2. Execute each step
3. Reflect on results
4. Replan if needed
5. Continue execution
```

### Example 3: Multi-Agent + Hierarchical + Router
```
Router Agent
    ↓
Manager Agent (coordinates)
    ↓
Specialist Worker Agents (execute)
    ↓
Each worker uses ReACT for their subtask
```

### Example 4: Tool-Use + Memory + Reflection
```
Agent:
  1. Retrieves relevant memories
  2. Uses tools to gather new information
  3. Reflects on quality of gathered information
  4. Stores new knowledge in memory
  5. Generates response
```

---

## Choosing the Right Pattern

### Questions to Ask:

1. **Task Complexity:**
   - Simple, direct task → Basic tool-use
   - Multi-step, reasoning needed → ReACT
   - Complex, decomposable → Plan-and-Execute or Hierarchical

2. **Quality Requirements:**
   - Best quality needed → Reflection
   - Good enough → Direct execution

3. **Expertise Needed:**
   - Single domain → Single agent
   - Multiple domains → Multi-Agent or Hierarchical

4. **Personalization:**
   - Generic responses ok → No memory
   - Personalized needed → Memory-Augmented

5. **Transparency:**
   - Black box ok → Direct execution
   - Need to understand reasoning → ReACT

6. **Budget:**
   - Limited tokens → Efficient patterns
   - Quality over cost → Reflection, Multi-Agent

7. **Speed:**
   - Real-time needed → Fast patterns, Router
   - Can wait → Reflection, Complex Multi-Agent

---

## Best Practices

1. **Start Simple**: Begin with basic pattern, add complexity only if needed

2. **Measure Performance**: Track metrics for your pattern
   - Success rate
   - Response time
   - Token usage
   - User satisfaction

3. **Iterate**: Patterns evolve based on real usage

4. **Document Decisions**: Why you chose this pattern over others

5. **Monitor and Debug**: Add logging to understand agent behavior

6. **User Feedback**: Incorporate user input to improve pattern effectiveness

7. **Test Edge Cases**: Ensure pattern handles unusual situations

8. **Consider Costs**: Balance quality vs. token usage

---

## Summary

You now understand the major agentic patterns used in production AI systems:

- **ReACT**: Transparent reasoning + action cycles
- **Plan-and-Execute**: Structured planning then execution
- **Reflection**: Self-improvement through critique
- **Multi-Agent**: Multiple specialists working together
- **Tool-Use**: Various patterns for tool integration
- **Memory-Augmented**: Persistent context and personalization
- **Hierarchical**: Manager-worker structures
- **Router**: Intelligent delegation and routing

Each pattern has specific strengths and use cases. The best AI agents often combine multiple patterns to leverage the strengths of each.

With the technical skills from previous chapters and the architectural knowledge from this chapter, you're ready to build sophisticated AI agents for any use case!

---

**Previous Chapter**: [Chapter 10 - Structured Output](../10-Structured%20Output/)
**Next Chapter**: [Chapter 12 - ReACT Agent](../12-ReACT%20Agent/)

**Next Steps**: Choose a pattern that fits your use case and implement it! Chapters 12-14 show you how to implement ReACT, Plan-and-Execute, and Reflection patterns.
